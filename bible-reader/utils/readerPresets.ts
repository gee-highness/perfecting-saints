import { ReaderPreset } from '../types';

export const readerPresets: ReaderPreset[] = [
  {
    id: 'natural',
    name: 'Natural Flow',
    rate: 1.0,
    pitch: 1.0,
    verseDelay: 150, // snappy
    punctuationScale: 1.0
  },
  {
    id: 'meditative',
    name: 'Meditative',
    rate: 0.8,
    pitch: 0.9,
    verseDelay: 800, // Long pause between verses
    punctuationScale: 1.5 // Long pauses at periods
  },
  {
    id: 'study',
    name: 'Deep Study',
    rate: 0.9,
    pitch: 1.0,
    verseDelay: 500,
    punctuationScale: 1.2
  },
  {
    id: 'fast',
    name: 'Speed Read',
    rate: 1.5,
    pitch: 1.0,
    verseDelay: 50,
    punctuationScale: 0.5
  },
  {
    id: 'custom',
    name: 'Custom',
    rate: 1.0,
    pitch: 1.0,
    verseDelay: 200,
    punctuationScale: 1.0
  }
];
