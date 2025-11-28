import React, { useEffect, useRef, useState } from 'react';
import { TranscriptionSegment } from '../types';

interface ActiveCallInterfaceProps {
  duration: number;
  transcripts: TranscriptionSegment[];
  onHangup: () => void;
  isPlaying: boolean;
  audioOutputDevices: MediaDeviceInfo[];
  selectedAudioDeviceId: string;
  onSelectAudioDevice: (deviceId: string) => void;
  aiVolume: number;
  onVolumeChange: (volume: number) => void;
}

const ActiveCallInterface: React.FC<ActiveCallInterfaceProps> = ({ 
  duration, 
  transcripts, 
  onHangup,
  isPlaying,
  audioOutputDevices,
  selectedAudioDeviceId,
  onSelectAudioDevice,
  aiVolume,
  onVolumeChange
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showDeviceMenu, setShowDeviceMenu] = useState(false);

  // Auto-scroll to bottom of transcripts
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcripts]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col h-full bg-zinc-900/50 rounded-3xl border border-zinc-800/50 backdrop-blur-xl overflow-hidden relative group">
      {/* Ambient Background Animation */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Idle State - Subtle background */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/10 rounded-full blur-[80px]" />
        
        {/* Active Speech Pulse - Primary */}
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-600/15 rounded-full blur-[120px] transition-all duration-1000 ease-in-out mix-blend-screen ${isPlaying ? 'opacity-100 scale-110' : 'opacity-0 scale-75'}`} />
        
        {/* Active Speech Pulse - Secondary (Faster/Smaller) */}
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-[80px] transition-all duration-500 ease-in-out delay-100 ${isPlaying ? 'opacity-100 scale-125' : 'opacity-0 scale-90'}`} />
      </div>

      {/* Header */}
      <div className="p-6 border-b border-zinc-800 flex justify-between items-center z-20 relative bg-zinc-900/30 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </div>
          <span className="text-sm font-medium text-emerald-500 tracking-wider">LIVE SCREENING</span>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Audio Device Selector */}
          <div className="relative">
            <button 
              onClick={() => setShowDeviceMenu(!showDeviceMenu)}
              className={`p-2 rounded-full transition-all ${showDeviceMenu ? 'bg-indigo-500 text-white' : 'bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700'}`}
              title="Audio Settings"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>
            </button>

            {showDeviceMenu && (
              <>
                <div 
                  className="fixed inset-0 z-10" 
                  onClick={() => setShowDeviceMenu(false)} 
                />
                <div className="absolute right-0 top-full mt-2 w-64 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden z-20 ring-1 ring-black/50">
                  <div className="px-4 py-2 text-[10px] font-bold text-zinc-500 uppercase tracking-wider bg-zinc-950/50 border-b border-zinc-800">
                    Audio Settings
                  </div>
                  
                  {/* Volume Slider */}
                  <div className="px-4 py-4 border-b border-zinc-800">
                    <div className="flex justify-between items-center mb-2">
                       <label className="text-xs font-medium text-zinc-300">AI Volume</label>
                       <span className="text-[10px] text-zinc-500 font-mono">{Math.round(aiVolume * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="1" 
                      step="0.05" 
                      value={aiVolume}
                      onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-indigo-500" 
                    />
                  </div>

                  {/* Device List */}
                  {audioOutputDevices.length > 0 && (
                    <>
                      <div className="px-4 py-2 text-[10px] font-bold text-zinc-500 uppercase tracking-wider bg-zinc-950/50 border-b border-zinc-800">
                        Output Device
                      </div>
                      <div className="max-h-40 overflow-y-auto">
                        {audioOutputDevices.map(device => (
                          <button
                            key={device.deviceId}
                            onClick={() => {
                              onSelectAudioDevice(device.deviceId);
                              setShowDeviceMenu(false);
                            }}
                            className={`w-full text-left px-4 py-3 text-xs transition-colors flex items-center justify-between ${
                              selectedAudioDeviceId === device.deviceId 
                                ? 'bg-indigo-600/10 text-indigo-400 font-medium' 
                                : 'text-zinc-300 hover:bg-zinc-800'
                            }`}
                          >
                            <span className="truncate mr-2">{device.label || `Speaker ${device.deviceId.substring(0, 5)}...`}</span>
                            {selectedAudioDeviceId === device.deviceId && (
                              <svg className="w-3 h-3 flex-shrink-0 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
          
          <div className="font-mono text-zinc-400 text-sm tabular-nums w-12 text-right">
            {formatTime(duration)}
          </div>
        </div>
      </div>

      {/* Visualizer / AI Status */}
      <div className="h-32 flex items-center justify-center gap-1 shrink-0 z-10 relative">
        {isPlaying ? (
           // Simple CSS animation for talking state
           [...Array(5)].map((_, i) => (
             <div key={i} className={`w-2 bg-gradient-to-t from-indigo-500 to-purple-500 rounded-full animate-pulse`} 
                  style={{ height: `${Math.random() * 40 + 20}px`, animationDuration: '0.4s' }}></div>
           ))
        ) : (
          <div className="text-zinc-600 text-sm font-light tracking-widest uppercase">Listening...</div>
        )}
      </div>

      {/* Live Transcript */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 z-10 relative" ref={scrollRef}>
        {transcripts.length === 0 && (
          <div className="text-center text-zinc-600 italic text-sm mt-10">
            Waiting for conversation to start...
          </div>
        )}
        {transcripts.map((t, idx) => (
          <div key={idx} className={`flex ${t.source === 'model' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm backdrop-blur-sm ${
              t.source === 'model' 
                ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/20 rounded-tr-none' 
                : 'bg-zinc-800/80 text-zinc-300 rounded-tl-none border border-zinc-700/50'
            }`}>
              <p className="text-[10px] uppercase font-bold tracking-wider opacity-50 mb-1">{t.source === 'model' ? 'Nexus AI' : 'Caller'}</p>
              {t.text}
            </div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="p-6 bg-zinc-900/80 border-t border-zinc-800 shrink-0 z-20 relative backdrop-blur-md">
        <button 
          onClick={onHangup}
          className="w-full py-4 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl transition-all font-medium flex items-center justify-center gap-2 group active:scale-[0.98]"
        >
          <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M5 3a2 2 0 00-2 2v1c0 8.284 6.716 15 15 15h1a2 2 0 002-2v-3.28a1 1 0 00-.684-.948l-4.493-1.498a1 1 0 00-1.21.502l-1.13 2.257a11.042 11.042 0 01-5.516-5.516l2.257-1.13a1 1 0 00.502-1.21L8.28 5.283A1 1 0 007.28 3H5z" />
          </svg>
          End Call & Summarize
        </button>
      </div>
    </div>
  );
};

export default ActiveCallInterface;