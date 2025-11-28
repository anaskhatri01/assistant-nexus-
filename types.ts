export enum CallStatus {
  IDLE = 'IDLE',
  PROMPTING = 'PROMPTING', // New state: AI asks for permission before ringing
  INCOMING = 'INCOMING',
  SCREENING = 'SCREENING', // AI is talking
  ENDED = 'ENDED'
}

export type SupportedLanguage = 'en' | 'hi';

export type WallpaperPreset = 'onyx' | 'nebula' | 'midnight' | 'crimson';

export interface TranscriptionSegment {
  source: 'user' | 'model'; // 'user' in this context is the Caller
  text: string;
  timestamp: number;
}

export interface CallLog {
  id: string;
  caller: string;
  timestamp: Date;
  duration: number; // seconds
  transcripts: TranscriptionSegment[];
  summary?: string;
}

export interface AudioVisualizerData {
  volume: number;
}