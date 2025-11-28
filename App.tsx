import React, { useState, useRef, useEffect } from 'react';
import { CallStatus, CallLog, TranscriptionSegment, SupportedLanguage, WallpaperPreset } from './types';
import IncomingCallModal from './components/IncomingCallModal';
import ActiveCallInterface from './components/ActiveCallInterface';
import HistoryList from './components/HistoryList';
import Keypad from './components/Keypad';
import Settings from './components/Settings';
import { GeminiService } from './services/geminiService';
import { SoundSynthesizer } from './services/audioUtils';

// Default contacts if localStorage is empty
const DEFAULT_CONTACTS: Record<string, string> = {
  "+1 (555) 012-3456": "Alice Pharmacy",
  "+1 (555) 987-6543": "Mom",
  "+1 (555) 555-0199": "Pizza Delivery",
  "+1 (800) 123-4567": "Suspected Spam",
  "+1 (415) 555-1234": "Tech Support",
};

const App: React.FC = () => {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'history' | 'keypad' | 'settings'>('keypad');
  
  // Call Logic State
  const [status, setStatus] = useState<CallStatus>(CallStatus.IDLE);
  const [callDuration, setCallDuration] = useState(0);
  const [transcripts, setTranscripts] = useState<TranscriptionSegment[]>([]);
  const [history, setHistory] = useState<CallLog[]>([]);
  const [isAiTalking, setIsAiTalking] = useState(false);
  const [callerName, setCallerName] = useState("Unknown Caller");
  const [callerNumber, setCallerNumber] = useState("");
  
  // Audio Device State
  const [audioOutputDevices, setAudioOutputDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedOutputDeviceId, setSelectedOutputDeviceId] = useState<string>('');
  const [aiVolume, setAiVolume] = useState<number>(1.0);
  
  // Settings State
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [wallpaper, setWallpaper] = useState<WallpaperPreset>('onyx');
  const [customGreeting, setCustomGreeting] = useState('');
  const [silenceUnknown, setSilenceUnknown] = useState(false);
  
  // Contacts State (with Persistence)
  const [contacts, setContacts] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('nexus_contacts');
      return saved ? JSON.parse(saved) : DEFAULT_CONTACTS;
    } catch (e) {
      return DEFAULT_CONTACTS;
    }
  });

  // Services & Refs
  const geminiRef = useRef<GeminiService>(new GeminiService());
  const soundSynthRef = useRef<SoundSynthesizer | null>(null);
  const timerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const aiGainNodeRef = useRef<GainNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const monitoringTimerRef = useRef<number | null>(null);

  // Derived State
  const isSpam = callerName.toLowerCase().includes('spam');

  // Initialize Sound Synthesizer
  useEffect(() => {
    soundSynthRef.current = new SoundSynthesizer();
  }, []);

  // Persist Contacts
  useEffect(() => {
    localStorage.setItem('nexus_contacts', JSON.stringify(contacts));
  }, [contacts]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (monitoringTimerRef.current) clearTimeout(monitoringTimerRef.current);
      // eslint-disable-next-line react-hooks/exhaustive-deps
      geminiRef.current.stopLiveSession();
    };
  }, []);

  // Fetch Audio Devices
  const fetchAudioDevices = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const outputs = devices.filter(d => d.kind === 'audiooutput');
      setAudioOutputDevices(outputs);
      
      // If no device selected yet, or selected one is gone, pick default
      if (outputs.length > 0) {
         const currentExists = outputs.some(d => d.deviceId === selectedOutputDeviceId);
         if (!selectedOutputDeviceId || !currentExists) {
             const defaultDevice = outputs.find(d => d.deviceId === 'default');
             setSelectedOutputDeviceId(defaultDevice ? defaultDevice.deviceId : outputs[0].deviceId);
         }
      }
    } catch (e) {
      console.warn("Error enumerating devices:", e);
    }
  };

  useEffect(() => {
    fetchAudioDevices();
    navigator.mediaDevices.addEventListener('devicechange', fetchAudioDevices);
    return () => navigator.mediaDevices.removeEventListener('devicechange', fetchAudioDevices);
  }, []); // Run once on mount

  // Apply Audio Device Change
  const handleAudioDeviceChange = async (deviceId: string) => {
    setSelectedOutputDeviceId(deviceId);
    soundSynthRef.current?.playClick();
    if (audioContextRef.current && 'setSinkId' in audioContextRef.current) {
      try {
        await (audioContextRef.current as any).setSinkId(deviceId);
      } catch (e) {
        console.error("Failed to set sink ID:", e);
      }
    }
  };

  const handleVolumeChange = (volume: number) => {
    setAiVolume(volume);
    if (aiGainNodeRef.current) {
      aiGainNodeRef.current.gain.value = volume;
    }
  };

  // Helper: Caller ID Lookup
  const identifyCaller = (number: string): string => {
    return contacts[number] || "Unknown Caller";
  };

  // Contacts Management Handlers
  const handleSaveContact = (number: string, name: string) => {
    setContacts(prev => ({ ...prev, [number]: name }));
  };

  const handleDeleteContact = (number: string) => {
    setContacts(prev => {
      const newState = { ...prev };
      delete newState[number];
      return newState;
    });
  };

  // Monitoring Logic: Automatically "detect" calls when enabled
  useEffect(() => {
    if (isMonitoring && status === CallStatus.IDLE) {
      const randomDelay = Math.random() * 10000 + 5000; // 5-15 seconds
      monitoringTimerRef.current = window.setTimeout(() => {
        simulateIncomingCall();
      }, randomDelay);
    } else {
      if (monitoringTimerRef.current) clearTimeout(monitoringTimerRef.current);
    }
    return () => {
      if (monitoringTimerRef.current) clearTimeout(monitoringTimerRef.current);
    };
  }, [isMonitoring, status]);

  const simulateIncomingCall = (specificNumber?: string) => {
    // Generate a number if not provided
    let number = specificNumber;
    if (!number) {
        const knownNumbers = Object.keys(contacts);
        const unknownNumbers = ["+1 (202) 555-0101", "+1 (415) 555-0099", "+1 (646) 555-0044"];
        const pool = [...knownNumbers, ...unknownNumbers];
        number = pool[Math.floor(Math.random() * pool.length)];
    }
    
    setCallerNumber(number);
    
    // Perform Lookup
    const name = identifyCaller(number);
    setCallerName(name);

    // Auto-Silence Unknown Callers Check
    if (silenceUnknown && name === "Unknown Caller") {
        console.log("Silenced unknown caller:", number);
        // We just don't trigger the status change, effectively ignoring it, 
        // or we could auto-decline. Let's auto-decline to be clear.
        const newLog: CallLog = {
            id: Date.now().toString(),
            caller: number,
            timestamp: new Date(),
            duration: 0,
            transcripts: [],
            summary: 'Auto-Silenced (Unknown Caller)'
        };
        setHistory(prev => [newLog, ...prev]);
        return; 
    }

    // START PROMPTING
    setStatus(CallStatus.PROMPTING);
    if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
  };

  const handleOutboundCall = (number: string) => {
    soundSynthRef.current?.playClick();
    setCallerNumber(number);
    const name = identifyCaller(number);
    setCallerName(name === "Unknown Caller" ? "Calling..." : name);
    handleAccept(); 
  };

  const handleReject = () => {
    soundSynthRef.current?.playClick();
    setStatus(CallStatus.IDLE);
  };

  const handleBlock = () => {
    soundSynthRef.current?.playClick();
    const newLog: CallLog = {
      id: Date.now().toString(),
      caller: callerName,
      timestamp: new Date(),
      duration: 0,
      transcripts: [],
      summary: 'Blocked & Rejected (Spam)'
    };
    setHistory(prev => [newLog, ...prev]);
    setStatus(CallStatus.IDLE);
    if (navigator.vibrate) navigator.vibrate(50);
  };

  const handleShowDialer = () => {
    soundSynthRef.current?.playClick();
    setStatus(CallStatus.INCOMING);
  };

  const handleManualAnswer = () => {
    soundSynthRef.current?.playClick();
    alert("Call Connected on Device (Simulated Manual Answer)");
    setStatus(CallStatus.IDLE);
    const newLog: CallLog = {
      id: Date.now().toString(),
      caller: callerName !== "Unknown Caller" ? callerName : callerNumber,
      timestamp: new Date(),
      duration: 0,
      transcripts: [{ source: 'user', text: 'Call answered manually on device.', timestamp: Date.now() }],
      summary: 'Manually Answered'
    };
    setHistory(prev => [newLog, ...prev]);
  };

  const handleAccept = async () => {
    soundSynthRef.current?.playScreeningStart();
    setStatus(CallStatus.SCREENING);
    setCallDuration(0);
    setTranscripts([]);
    
    timerRef.current = window.setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);

    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
    aiGainNodeRef.current = audioContextRef.current.createGain();
    aiGainNodeRef.current.gain.value = aiVolume;
    aiGainNodeRef.current.connect(audioContextRef.current.destination);

    if (selectedOutputDeviceId && 'setSinkId' in audioContextRef.current) {
        try {
            await (audioContextRef.current as any).setSinkId(selectedOutputDeviceId);
        } catch (e) {
            console.warn("Initial setSinkId failed", e);
        }
    }

    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    nextStartTimeRef.current = audioContextRef.current.currentTime;

    await geminiRef.current.startLiveSession({
      onOpen: () => {
        console.log("Session connected");
        fetchAudioDevices();
      },
      onAudioData: (audioBuffer) => {
        playAudioBuffer(audioBuffer);
      },
      onTranscription: (segment) => {
        setTranscripts(prev => [...prev, segment]);
      },
      onClose: () => {
        console.log("Session closed");
      },
      onError: (err) => {
        console.error("Session error", err);
        endCall();
      }
    }, { language, customGreeting });
  };

  const playAudioBuffer = (audioBuffer: AudioBuffer) => {
    if (!audioContextRef.current) return;
    const currentTime = audioContextRef.current.currentTime;
    if (nextStartTimeRef.current < currentTime) {
      nextStartTimeRef.current = currentTime;
    }

    if (sourcesRef.current.size === 0) {
      soundSynthRef.current?.playAiSpeaking();
    }

    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    
    if (aiGainNodeRef.current) {
        source.connect(aiGainNodeRef.current);
    } else {
        source.connect(audioContextRef.current.destination);
    }
    
    source.start(nextStartTimeRef.current);
    nextStartTimeRef.current += audioBuffer.duration;
    
    sourcesRef.current.add(source);
    setIsAiTalking(true);

    source.onended = () => {
      sourcesRef.current.delete(source);
      if (sourcesRef.current.size === 0) {
        setIsAiTalking(false);
      }
    };
  };

  const endCall = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    soundSynthRef.current?.playClick();
    
    await geminiRef.current.stopLiveSession();
    
    if (audioContextRef.current) {
        sourcesRef.current.forEach(s => s.stop());
        sourcesRef.current.clear();
        await audioContextRef.current.close();
        audioContextRef.current = null;
        aiGainNodeRef.current = null;
    }

    setStatus(CallStatus.IDLE);

    const newLog: CallLog = {
      id: Date.now().toString(),
      caller: callerName !== "Unknown Caller" ? callerName : callerNumber,
      timestamp: new Date(),
      duration: callDuration,
      transcripts: [...transcripts],
    };

    setHistory(prev => [newLog, ...prev]);

    if (transcripts.length > 0) {
        try {
            const summary = await geminiRef.current.generateCallSummary(transcripts);
            setHistory(prev => prev.map(log => 
                log.id === newLog.id ? { ...log, summary } : log
            ));
        } catch (e) {
            console.error("Failed to generate summary", e);
        }
    }
  };

  // Determine Background Style based on Wallpaper
  const getWallpaperStyle = () => {
    switch(wallpaper) {
        case 'nebula': return 'bg-gradient-to-br from-indigo-900 via-purple-900 to-black';
        case 'midnight': return 'bg-gradient-to-b from-blue-950 to-black';
        case 'crimson': return 'bg-gradient-to-br from-red-950 via-black to-zinc-900';
        case 'onyx': 
        default: return 'bg-zinc-950';
    }
  };

  return (
    <div className="bg-black text-white selection:bg-indigo-500/30 overflow-hidden font-sans">
      <div className={`max-w-md mx-auto h-[100dvh] shadow-2xl relative flex flex-col pt-safe pb-safe transition-all duration-700 ${getWallpaperStyle()}`}>
        
        {/* Header */}
        {status === CallStatus.IDLE && (
          <header className="px-6 py-4 flex justify-between items-center z-30 bg-inherit backdrop-blur-md sticky top-0">
            <div className="flex flex-col">
              <h1 className="text-xl font-bold bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">Nexus</h1>
              {isMonitoring && <span className="text-[10px] text-emerald-500 font-medium tracking-wider uppercase animate-pulse">Monitoring Active</span>}
            </div>
            
            <button 
              onClick={() => {
                soundSynthRef.current?.playClick();
                setIsMonitoring(!isMonitoring);
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                isMonitoring 
                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                  : 'bg-white/5 border-white/10 text-zinc-400 hover:bg-white/10'
              }`}
            >
              <div className={`w-2 h-2 rounded-full ${isMonitoring ? 'bg-emerald-500' : 'bg-zinc-600'}`}></div>
              {isMonitoring ? 'Auto-Attendant ON' : 'Auto-Attendant OFF'}
            </button>
          </header>
        )}

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col overflow-hidden relative">
          
          {/* Active Call Overlay */}
          {status === CallStatus.SCREENING && (
            <div className="absolute inset-0 z-40 bg-zinc-900">
              <ActiveCallInterface 
                duration={callDuration}
                transcripts={transcripts}
                onHangup={endCall}
                isPlaying={isAiTalking}
                audioOutputDevices={audioOutputDevices}
                selectedAudioDeviceId={selectedOutputDeviceId}
                onSelectAudioDevice={handleAudioDeviceChange}
                aiVolume={aiVolume}
                onVolumeChange={handleVolumeChange}
              />
            </div>
          )}

          {/* Prompting Overlay */}
          {status === CallStatus.PROMPTING && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-6 animate-in fade-in duration-300">
               <div className={`bg-zinc-900/90 border rounded-3xl p-6 w-full max-w-sm shadow-2xl ring-1 ring-white/10 flex flex-col items-center ${isSpam ? 'border-red-500/30 shadow-red-900/20' : 'border-zinc-800'}`}>
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 animate-pulse ${isSpam ? 'bg-red-500/20 text-red-500' : 'bg-indigo-500/20 text-indigo-400'}`}>
                     {isSpam ? (
                       <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                       </svg>
                     ) : (
                       <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                       </svg>
                     )}
                  </div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-white font-medium text-lg">Incoming Call Detected</h3>
                    {isSpam && <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full tracking-wider">SPAM</span>}
                  </div>
                  <p className="text-zinc-400 text-sm mb-6 text-center">
                    <span className="text-white font-semibold">{callerName}</span> is calling. <br/>
                    <span className="text-xs text-zinc-500">{callerNumber}</span>
                  </p>
                  
                  <div className="flex flex-col gap-3 w-full">
                     <button 
                       onClick={handleAccept}
                       className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-all shadow-lg shadow-indigo-600/20 active:scale-[0.98] flex items-center justify-center gap-2"
                     >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                        </svg>
                        Yes, Screen Call
                     </button>
                     <button 
                       onClick={handleShowDialer}
                       className="w-full py-3.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl font-medium transition-all active:scale-[0.98]"
                     >
                        Show Dialer
                     </button>
                  </div>
               </div>
            </div>
          )}

          {/* Idle Views */}
          <div className={`flex-1 overflow-y-auto overscroll-y-contain ${status !== CallStatus.IDLE ? 'hidden' : ''}`}>
             {activeTab === 'keypad' && (
                <Keypad onCall={handleOutboundCall} />
             )}
             
             {activeTab === 'history' && (
                <div className="p-6">
                   <h2 className="text-2xl font-light mb-6">Recents</h2>
                   <HistoryList logs={history} />
                </div>
             )}

             {activeTab === 'settings' && (
                <Settings 
                    language={language}
                    onLanguageChange={(l) => setLanguage(l)}
                    wallpaper={wallpaper}
                    onWallpaperChange={(w) => setWallpaper(w)}
                    customGreeting={customGreeting}
                    onCustomGreetingChange={(g) => setCustomGreeting(g)}
                    silenceUnknown={silenceUnknown}
                    onSilenceUnknownChange={(s) => setSilenceUnknown(s)}
                    onClose={() => setActiveTab('keypad')}
                    contacts={contacts}
                    onSaveContact={handleSaveContact}
                    onDeleteContact={handleDeleteContact}
                />
             )}
          </div>

        </main>

        {/* Bottom Navigation */}
        {status === CallStatus.IDLE && (
          <nav className="h-20 bg-zinc-950/80 backdrop-blur-xl border-t border-white/5 flex justify-around items-center px-6 pb-2 z-30">
             <button 
                onClick={() => {
                    soundSynthRef.current?.playClick();
                    setActiveTab('history');
                }}
                className={`flex flex-col items-center gap-1 p-2 transition-colors ${activeTab === 'history' ? 'text-white' : 'text-zinc-500'}`}
             >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={activeTab === 'history' ? 2 : 1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-[10px] font-medium">Recents</span>
             </button>

             <button 
                onClick={() => {
                    soundSynthRef.current?.playClick();
                    setActiveTab('keypad');
                }}
                className={`flex flex-col items-center gap-1 p-2 transition-colors ${activeTab === 'keypad' ? 'text-white' : 'text-zinc-500'}`}
             >
                <div className={`w-14 h-14 -mt-8 rounded-full flex items-center justify-center transition-all ${
                    activeTab === 'keypad' 
                    ? 'bg-indigo-600 shadow-lg shadow-indigo-500/30 text-white' 
                    : 'bg-zinc-800 text-zinc-400'
                }`}>
                   <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                     <path d="M20 15.5c-1.2 0-2.4-.2-3.6-.6-.3-.1-.7 0-1 .2l-2.2 2.2c-2.8-1.4-5.1-3.8-6.6-6.6l2.2-2.2c.3-.3.4-.7.2-1-.3-1.1-.5-2.3-.5-3.5 0-.6-.4-1-1-1H4c-.6 0-1 .4-1 1 0 9.4 7.6 17 17 17 .6 0 1-.4 1-1v-3.5c0-.6-.4-1-1-1zM12 3v10l3-3h6V3h-9z"/>
                   </svg>
                </div>
                <span className="text-[10px] font-medium mt-1">Keypad</span>
             </button>

             <button 
                onClick={() => {
                    soundSynthRef.current?.playClick();
                    setActiveTab('settings');
                }}
                className={`flex flex-col items-center gap-1 p-2 transition-colors ${activeTab === 'settings' ? 'text-white' : 'text-zinc-500'}`}
             >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="text-[10px] font-medium">Settings</span>
             </button>
          </nav>
        )}

        {/* Modals */}
        {status === CallStatus.INCOMING && (
          <IncomingCallModal 
            callerName={callerName} 
            callerNumber={callerNumber}
            onAccept={handleAccept} 
            onReject={handleReject}
            onAnswer={handleManualAnswer}
            isSpam={isSpam}
            onBlock={handleBlock}
          />
        )}
      </div>
    </div>
  );
};

export default App;