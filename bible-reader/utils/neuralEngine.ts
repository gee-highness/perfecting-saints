// Shared types for the on-device natural voice (implemented by utils/piperEngine.ts).
export type NeuralStatus = 'idle' | 'downloading' | 'ready' | 'error';
export interface NeuralAudio { audio: Float32Array; sampleRate: number; genMs?: number; }
