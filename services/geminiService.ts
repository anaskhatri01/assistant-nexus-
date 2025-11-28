import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createPcmBlob, decodeAudioData, base64ToUint8Array } from './audioUtils';
import { TranscriptionSegment, SupportedLanguage } from '../types';

interface LiveSessionCallbacks {
  onOpen: () => void;
  onAudioData: (audioBuffer: AudioBuffer) => void;
  onTranscription: (segment: TranscriptionSegment) => void;
  onClose: () => void;
  onError: (error: any) => void;
}

interface LiveSessionConfig {
    language: SupportedLanguage;
}

export class GeminiService {
  private ai: GoogleGenAI;
  private sessionPromise: Promise<any> | null = null;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private scriptProcessor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async startLiveSession(callbacks: LiveSessionCallbacks, config: LiveSessionConfig) {
    this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    
    // iOS Safari requires explicit resume() if context is created outside of direct user gesture,
    // or if the engine just decides to start suspended.
    if (this.inputAudioContext.state === 'suspended') {
      await this.inputAudioContext.resume();
    }
    if (this.outputAudioContext.state === 'suspended') {
      await this.outputAudioContext.resume();
    }

    // Request Microphone Access (simulating the caller's voice)
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    let currentInputTranscription = '';
    let currentOutputTranscription = '';

    const systemInstructionEn = `You are Nexus, a highly professional executive assistant answering a phone call on behalf of your user. 
        
    Your Goal:
    1. Politely greet the caller.
    2. Inform them that the user is currently unavailable or screening calls.
    3. Ask for their name and the reason for the call.
    4. Be brief, professional, and courteous. 
    5. Do not promise specific callback times, just say you will relay the message.
    
    Tone: Calm, premium, concise.`;

    const systemInstructionHi = `You are Nexus, a highly professional executive assistant answering a phone call on behalf of your user.
    
    Language: Hindi (Speak naturally in Hindi).
    
    Your Goal:
    1. Politely greet the caller in Hindi (e.g., "Namaste, main Nexus hoon...").
    2. Inform them that the user is currently unavailable (e.g., "Woh abhi uplabdh nahi hain").
    3. Ask for their name and the reason for the call in Hindi.
    4. Be brief, professional, and courteous.
    5. Do not promise specific callback times, just say you will relay the message.
    
    Tone: Calm, premium, polite.`;

    this.sessionPromise = this.ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks: {
        onopen: () => {
          this.startAudioInputStream();
          callbacks.onOpen();
        },
        onmessage: async (message: LiveServerMessage) => {
          // Handle Audio Output (The AI talking to the caller)
          const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
          if (base64Audio && this.outputAudioContext) {
            const audioData = base64ToUint8Array(base64Audio);
            const audioBuffer = await decodeAudioData(audioData, this.outputAudioContext);
            callbacks.onAudioData(audioBuffer);
          }

          // Handle Transcriptions
          if (message.serverContent?.outputTranscription) {
            currentOutputTranscription += message.serverContent.outputTranscription.text;
          } else if (message.serverContent?.inputTranscription) {
            currentInputTranscription += message.serverContent.inputTranscription.text;
          }

          if (message.serverContent?.turnComplete) {
            if (currentInputTranscription.trim()) {
              callbacks.onTranscription({
                source: 'user', // "Caller"
                text: currentInputTranscription.trim(),
                timestamp: Date.now()
              });
              currentInputTranscription = '';
            }
            if (currentOutputTranscription.trim()) {
              callbacks.onTranscription({
                source: 'model', // "AI Assistant"
                text: currentOutputTranscription.trim(),
                timestamp: Date.now()
              });
              currentOutputTranscription = '';
            }
          }
        },
        onclose: () => {
          callbacks.onClose();
        },
        onerror: (err) => {
          console.error("Gemini Live Error", err);
          callbacks.onError(err);
        }
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: config.language === 'hi' ? systemInstructionHi : systemInstructionEn
      }
    });
  }

  private startAudioInputStream() {
    if (!this.inputAudioContext || !this.stream) return;

    this.source = this.inputAudioContext.createMediaStreamSource(this.stream);
    // 4096 buffer size for reasonable latency/performance balance
    this.scriptProcessor = this.inputAudioContext.createScriptProcessor(4096, 1, 1);

    this.scriptProcessor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmBlob = createPcmBlob(inputData);
      
      if (this.sessionPromise) {
        this.sessionPromise.then(session => {
          session.sendRealtimeInput({ media: pcmBlob });
        });
      }
    };

    this.source.connect(this.scriptProcessor);
    this.scriptProcessor.connect(this.inputAudioContext.destination);
  }

  async stopLiveSession() {
    // Clean up Web Audio
    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.inputAudioContext) {
      await this.inputAudioContext.close();
      this.inputAudioContext = null;
    }
    if (this.outputAudioContext) {
      await this.outputAudioContext.close();
      this.outputAudioContext = null;
    }

    // Close Gemini Session
    this.sessionPromise = null;
  }

  async generateCallSummary(transcripts: TranscriptionSegment[]): Promise<string> {
    const transcriptText = transcripts
      .map(t => `${t.source === 'user' ? 'Caller' : 'Nexus AI'}: ${t.text}`)
      .join('\n');

    const prompt = `Analyze the following call transcript between a caller and an AI assistant.
    
    Transcript:
    ${transcriptText}

    Please provide a structured note in ENGLISH containing:
    1. Caller Name (if identified)
    2. Key Intent/Reason for call
    3. Action Items (if any)
    4. Sentiment (Urgent/Casual/Spam)
    
    Format as a clean, markdown summary. Note: If the call was in Hindi, translate the insights to English for the summary.`;

    const response = await this.ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt
    });

    return response.text || "No summary available.";
  }
}