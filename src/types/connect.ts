export type CallStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'on_hold'
  | 'ending'
  | 'ended';

export type VoiceRole = 'ai' | 'user';

export interface VoiceMessage {
  kind: 'voice';
  id: string;
  role: VoiceRole;
  fullText: string;
  displayedText: string;
  isStreaming: boolean;
  interrupted: boolean;
  durationSec: number; // Current live or final voice bar duration in seconds
  targetDurationSec: number;
  waveform: number[]; // Normalized 0.12..1 bar heights representing the audio envelope
  timestamp: number;
  finalizedAt?: number;
  intentTag?: string; // Optional quiet inline Lex intent label (zero pill)
}

export interface TimelineDivider {
  kind: 'divider';
  id: string;
  variant: 'connected' | 'barge_in' | 'hold' | 'ended';
  label: string;
  timestamp: number;
}

export type ChatEntry = VoiceMessage | TimelineDivider;

export interface ActiveSpeakerState {
  role: VoiceRole | null;
  energy: number; // 0..1 live speaking energy for reactive halos and bars
}
