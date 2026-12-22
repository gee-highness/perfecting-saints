import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Verse, ChapterContent, ReaderSettings } from '../types';
import { processVerseForSpeech, SpeechSegment, SegmentType } from '../utils/nlp';
import { readerPresets } from '../utils/readerPresets';
import { NeuralStatus } from '../utils/neuralEngine';
import { piperEngine, VOICE_BUNDLED, DEFAULT_VOICE } from '../utils/piperEngine';
import { NeuralPlayer } from '../utils/neuralPlayer';
import { buildChapterItems } from '../utils/speechText';

export const useTTS = (
  chapterContent: ChapterContent | null,
  selectedVoiceName?: string,
  onVerseSpoken?: (verseNumber: number) => void,
  onChapterFinished?: () => void,
  lang?: string
) => {
  const langRef = useRef<string | undefined>(lang);
  langRef.current = lang;
  const isEnglishNow = () => !langRef.current || langRef.current === 'en';
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentlySpeakingVerse, setCurrentlySpeakingVerse] = useState<number | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const [settings, setSettings] = useState<ReaderSettings>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('bible-reader-settings');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.engine !== 'neural') parsed.engine = 'system';
          return { ...readerPresets[0], ...parsed };
        } catch (e) { }
      }
    }
    return { ...readerPresets[0], presetId: readerPresets[0].id, engine: VOICE_BUNDLED ? 'neural' : 'system' };
  });

  const [neuralState, setNeuralState] = useState<{ status: NeuralStatus; progress: number; error?: string }>(
    { status: 'idle', progress: 0 }
  );
  const [isBuffering, setIsBuffering] = useState(false);
  const [neuralRtf, setNeuralRtf] = useState(0);
  const [sleepMinutes, setSleepMinutes] = useState<number>(0);
  const playerRef = useRef<NeuralPlayer | null>(null);
  const neuralActiveRef = useRef(false);

  useEffect(() => piperEngine.subscribe(setNeuralState), []);

  /** The voice to speak with: the chosen one if installed, otherwise the first installed voice. */
  const pickVoice = (s: ReaderSettings) => (s.neuralVoice && piperEngine.isInstalled(s.neuralVoice) ? s.neuralVoice : (piperEngine.installed()[0] || DEFAULT_VOICE));

  // Warm the model up in the background when it is already installed, so first playback starts fast.
  useEffect(() => {
    if (settings.engine === 'neural' && piperEngine.hasAnyVoice()) piperEngine.warmup(pickVoice(settingsRef.current));
  }, [settings.engine, settings.neuralVoice]);

  const synthRef = useRef<SpeechSynthesis | null>(null);
  const wakeLockSentinelRef = useRef<WakeLockSentinel | null>(null);
  const silentAudioRef = useRef<HTMLAudioElement | null>(null);
  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const currentUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const currentSegmentsRef = useRef<SpeechSegment[]>([]);
  const currentSegmentIndexRef = useRef<number>(0);
  const currentVerseIndexRef = useRef<number>(0);
  const settingsRef = useRef<ReaderSettings>(settings);
  const isInitializedRef = useRef(false);

  const isPiPSupported = typeof document !== 'undefined' && 'pictureInPictureEnabled' in document;
  const isWakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  // Sync settings ref
  useEffect(() => {
    settingsRef.current = settings;
    localStorage.setItem('bible-reader-settings', JSON.stringify(settings));
  }, [settings]);

  const updateSetting = useCallback((key: keyof ReaderSettings, value: any) => {
    setSettings(prev => {
      const newSettings = { ...prev, [key]: value };
      if (['rate', 'pitch', 'verseDelay', 'punctuationScale'].includes(key as string)) newSettings.presetId = 'custom';
      return newSettings;
    });
  }, []);

  const applyPreset = useCallback((presetId: string) => {
    const preset = readerPresets.find(p => p.id === presetId);
    if (preset) {
      setSettings(prev => ({ ...prev, ...preset, presetId: preset.id }));
    }
  }, []);

  // Simplified background audio - no problematic base64
  const startBackgroundAudio = useCallback(async () => {
    try {
      // Create a minimal audio context to keep audio alive
      if (!silentAudioRef.current) {
        const audio = new Audio();
        // Use a blank source - we're not actually playing audio
        audio.src = '';
        audio.volume = 0;
        silentAudioRef.current = audio;
      }

      // For iOS/Safari, create and immediately suspend an audio context
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContext) {
        const audioContext = new AudioContext();
        // Just creating the context is enough for background audio
        await audioContext.resume();
        // Don't need to keep it running
        await audioContext.suspend();
      }
    } catch (error) {
      console.log('[TTS] Background audio setup (non-critical):', error);
    }
  }, []);

  const stopBackgroundAudio = useCallback(() => {
    // No need to stop anything since we're not playing actual audio
  }, []);


  const drawPiP = useCallback((text: string) => {
    const canvas = pipCanvasRef.current;
    const video = pipVideoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#1a1614';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxWidth = 480;
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const metrics = ctx.measureText(testLine);

      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = 50;
    const startY = 256 - ((lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, index) => {
      const y = startY + (index * lineHeight);
      ctx.fillText(line, 256, y);
    });

    if (!video.srcObject) {
      const stream = canvas.captureStream(1);
      video.srcObject = stream;
      video.play().catch(() => { });
    }
  }, []);

  const enterPiP = useCallback(async () => {
    if (pipVideoRef.current && document.pictureInPictureElement === null) {
      try {
        await pipVideoRef.current.requestPictureInPicture();
      } catch (e) {
        console.log("PiP failed:", e);
      }
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (!isWakeLockSupported || wakeLockSentinelRef.current) return;
    try {
      wakeLockSentinelRef.current = await navigator.wakeLock.request('screen');
      wakeLockSentinelRef.current.addEventListener('release', () => {
        console.log('[TTS] WakeLock released');
        wakeLockSentinelRef.current = null;
      });
    } catch (err) {
      console.log('WakeLock failed:', err);
    }
  }, [isWakeLockSupported]);

  const releaseWakeLock = useCallback(async () => {
    if (wakeLockSentinelRef.current) {
      try {
        await wakeLockSentinelRef.current.release();
      } catch (err) {
        console.log('WakeLock release failed:', err);
      }
      wakeLockSentinelRef.current = null;
    }
  }, []);

  // Enhanced stop function
  const stop = useCallback(() => {
    console.log('[TTS] Stopping speech...');
    playerRef.current?.stop();
    neuralActiveRef.current = false;
    setIsBuffering(false);

    // Cancel current utterance
    if (currentUtteranceRef.current) {
      currentUtteranceRef.current.onend = null;
      currentUtteranceRef.current.onerror = null;
      currentUtteranceRef.current = null;
    }

    // Cancel speech synthesis
    if (synthRef.current) {
      synthRef.current.cancel();
    }

    // Reset all states
    setIsSpeaking(false);
    setIsPaused(false);
    setCurrentlySpeakingVerse(null);

    // Clear segments
    currentSegmentsRef.current = [];
    currentSegmentIndexRef.current = 0;
    currentVerseIndexRef.current = 0;

    // Update media session
    if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = "none";
      navigator.mediaSession.metadata = null;
    }

    // Release resources
    releaseWakeLock();

    // Stop silent audio
    if (silentAudioRef.current) {
      silentAudioRef.current.pause();
      silentAudioRef.current.currentTime = 0;
    }

    // Exit PiP if active
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => { });
    }

    console.log('[TTS] Speech stopped completely');
  }, [releaseWakeLock]);


  // Improved Background Playback Setup - No problematic base64
  useEffect(() => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;

    // Create minimal silent audio element without problematic base64
    const audio = new Audio();
    audio.src = ''; // Empty source
    audio.loop = false; // Don't loop
    audio.volume = 0; // Completely silent
    silentAudioRef.current = audio;

    // PiP setup
    if (!document.getElementById('pip-canvas')) {
      const canvas = document.createElement('canvas');
      canvas.id = 'pip-canvas';
      canvas.width = 512;
      canvas.height = 512;
      canvas.style.display = 'none';
      document.body.appendChild(canvas);
      pipCanvasRef.current = canvas;

      const video = document.createElement('video');
      video.id = 'pip-video';
      video.muted = true;
      video.playsInline = true;
      video.style.display = 'none';
      document.body.appendChild(video);
      pipVideoRef.current = video;
    }

    return () => {
      stop();
      if (silentAudioRef.current) {
        silentAudioRef.current.pause();
        silentAudioRef.current.src = '';
      }
    };
  }, [stop]);

  const getProsody = (type: SegmentType, baseSettings: ReaderSettings) => {
    let rate = baseSettings.rate;
    let pitch = baseSettings.pitch;
    const vol = 1;

    switch (type) {
      case 'quote':
        rate = Math.max(0.7, baseSettings.rate * 0.9);
        pitch = Math.min(2, baseSettings.pitch * 1.05);
        break;
      case 'holy_quote':
        rate = Math.max(0.6, baseSettings.rate * 0.85);
        pitch = Math.max(0.5, baseSettings.pitch * 0.85);
        break;
      case 'narrator':
      default:
        break;
    }
    return { rate, pitch, vol };
  };

  const speakNextSegmentSystem = useCallback((currentVerseIndex: number, versesToSpeak: Verse[]) => {
    const s = settingsRef.current;
    const synth = synthRef.current;

    if (!synth || !chapterContent) {
      stop();
      return;
    }

    // Check if we finished current verse
    if (currentSegmentIndexRef.current >= currentSegmentsRef.current.length) {
      const currentVerse = versesToSpeak[currentVerseIndex];
      onVerseSpoken?.(currentVerse.verse);

      // Move to next verse
      const nextIndex = currentVerseIndex + 1;
      if (nextIndex >= versesToSpeak.length) {
        console.log('[TTS] Finished chapter');
        stop();
        if (settingsRef.current.autoAdvance !== false) onChapterFinishedRef.current?.();
        return;
      }

      const nextVerse = versesToSpeak[nextIndex];
      currentSegmentsRef.current = processVerseForSpeech(nextVerse.text, isEnglishNow());
      currentSegmentIndexRef.current = 0;
      currentVerseIndexRef.current = nextIndex;
      setCurrentlySpeakingVerse(nextVerse.verse);

      // Update media session
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: `${chapterContent.book} ${chapterContent.chapter}:${nextVerse.verse}`,
          artist: 'Bible Reader',
          album: chapterContent.book,
          artwork: [
            { src: (import.meta.env.BASE_URL || '/bible/') + 'icon.svg', sizes: '192x192', type: 'image/svg+xml' },
            { src: (import.meta.env.BASE_URL || '/bible/') + 'icon.svg', sizes: '512x512', type: 'image/svg+xml' }
          ]
        });
        navigator.mediaSession.playbackState = "playing";
      }

      drawPiP(`${chapterContent.book} ${chapterContent.chapter}:${nextVerse.verse}`);

      // Pause between verses
      setTimeout(() => speakNextSegmentSystem(nextIndex, versesToSpeak), s.verseDelay);
      return;
    }

    // Speak current segment
    const segment = currentSegmentsRef.current[currentSegmentIndexRef.current];
    const utterance = new SpeechSynthesisUtterance(segment.text);
    currentUtteranceRef.current = utterance;

    // Voice selection
    let voice = !isEnglishNow() ? availableVoices.find(v => v.lang.toLowerCase().startsWith(langRef.current!)) : availableVoices.find(v => v.name === selectedVoiceName);
    if (!voice && isEnglishNow()) {
      voice = availableVoices.find(v => v.name.includes("Google") && v.lang.startsWith('en')) ||
        availableVoices.find(v => v.name.includes("Premium") && v.lang.startsWith('en')) ||
        availableVoices.find(v => v.name.includes("Enhanced") && v.lang.startsWith('en')) ||
        availableVoices.find(v => v.default);
    }
    if (voice) utterance.voice = voice;
    if (!isEnglishNow()) utterance.lang = langRef.current!;

    // Apply prosody
    const { rate, pitch, vol } = getProsody(segment.type, s);
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = vol;

    utterance.onend = () => {
      console.log('[TTS] Segment ended:', segment.text.substring(0, 20));
      currentSegmentIndexRef.current++;
      const pauseDuration = segment.pauseAfter * s.punctuationScale;
      setTimeout(() => speakNextSegmentSystem(currentVerseIndex, versesToSpeak), pauseDuration);
    };

    utterance.onerror = (e) => {
      console.error("TTS Error:", e);
      currentSegmentIndexRef.current++;
      setTimeout(() => speakNextSegmentSystem(currentVerseIndex, versesToSpeak), 100);
    };

    console.log('[TTS] Speaking segment:', segment.text.substring(0, 30));
    synth.speak(utterance);
  }, [onVerseSpoken, availableVoices, selectedVoiceName, drawPiP, chapterContent, stop]);

  const setMediaMeta = useCallback((verse: number) => {
    if (!('mediaSession' in navigator) || !chapterContent) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${chapterContent.book} ${chapterContent.chapter}:${verse}`,
      artist: 'Bible Reader',
      album: chapterContent.book,
      artwork: [{ src: (import.meta.env.BASE_URL || '/bible/') + 'icon.svg', sizes: '512x512', type: 'image/svg+xml' }]
    });
    navigator.mediaSession.playbackState = 'playing';
  }, [chapterContent]);

  const startNeural = useCallback((startVerse: number, announce: boolean) => {
    if (!chapterContent) return;
    stop();
    const s = settingsRef.current;
    if (!playerRef.current) {
      playerRef.current = new NeuralPlayer({
        onVerse: (v) => { setCurrentlySpeakingVerse(v); setMediaMeta(v); drawPiP(`${chapterContentRef.current?.book} ${chapterContentRef.current?.chapter}:${v}`); },
        onVerseDone: (v) => onVerseSpokenRef.current?.(v),
        onBuffering: setIsBuffering,
        onRtf: setNeuralRtf,
        onEnd: () => { stop(); if (settingsRef.current.autoAdvance !== false) onChapterFinishedRef.current?.(); },
        onError: (m) => { console.error('[TTS] neural error', m); stop(); },
      });
    }
    neuralActiveRef.current = true;
    setIsSpeaking(true);
    setIsPaused(false);
    requestWakeLock();
    const items = buildChapterItems(
      chapterContent.verses,
      startVerse,
      announce ? `${chapterContent.book}, chapter ${chapterContent.chapter}.` : undefined
    );
    const voiceKey = pickVoice(s);
    const christKey = s.christVoice && piperEngine.isInstalled(s.christVoice) ? s.christVoice : undefined;
    playerRef.current.start(items, {
      // Words of Jesus: a distinct voice if chosen, otherwise a slightly slower, softer delivery.
      synth: (it) => piperEngine.generate(
        it.type === 'holy_quote' && christKey ? christKey : voiceKey, it.text,
        it.type === 'holy_quote' ? Math.max(0.6, s.rate * 0.93) : it.type === 'quote' ? Math.max(0.6, s.rate * 0.97) : s.rate),
      punctuationScale: s.punctuationScale,
      verseDelay: s.verseDelay,
    });
  }, [chapterContent, stop, requestWakeLock, setMediaMeta, drawPiP]);

  const chapterContentRef = useRef(chapterContent);
  chapterContentRef.current = chapterContent;
  const onChapterFinishedRef = useRef(onChapterFinished);
  onChapterFinishedRef.current = onChapterFinished;
  const onVerseSpokenRef = useRef(onVerseSpoken);
  onVerseSpokenRef.current = onVerseSpoken;

  const pause = useCallback(() => {
    if (neuralActiveRef.current && isSpeaking) {
      playerRef.current?.pause();
      setIsPaused(true);
      setIsSpeaking(false);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
      return;
    }
    if (synthRef.current && isSpeaking) {
      console.log('[TTS] Pausing speech');
      synthRef.current.pause();
      setIsPaused(true);
      setIsSpeaking(false);

      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = "paused";
      }
    }
  }, [isSpeaking]);

  // Enhanced play function with background support
  const play = useCallback((startVerse: number = 1) => {
    const verses = chapterContent?.verses;
    if (!verses || verses.length === 0) {
      console.log('[TTS] No verses to play');
      return;
    }

    // Resume neural playback
    if (neuralActiveRef.current && isPaused && playerRef.current?.isPaused) {
      playerRef.current.resume();
      setIsSpeaking(true);
      setIsPaused(false);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
      return;
    }

    // Neural voice path (installed model loads in a few seconds if it is still warming up)
    if (settingsRef.current.engine === 'neural' && isEnglishNow() && piperEngine.hasAnyVoice() && chapterContent) {
      if (piperEngine.status === 'ready') { startNeural(startVerse || 1, false); return; }
      setIsBuffering(true);
      piperEngine.warmup(pickVoice(settingsRef.current)).then(() => startNeural(startVerse || 1, false)).catch(() => {}).finally(() => setIsBuffering(false));
      return;
    }

    // If we're paused, resume
    if (isPaused && currentlySpeakingVerse && synthRef.current?.paused) {
      console.log('[TTS] Resuming from pause');
      synthRef.current.resume();
      setIsSpeaking(true);
      setIsPaused(false);

      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = "playing";
      }
      return;
    }

    // Start new reading
    console.log('[TTS] Starting new reading from verse:', startVerse);

    // Cancel any ongoing speech
    stop();

    // Start background audio (simplified - no base64 issues)
    startBackgroundAudio().catch(console.error);

    // Request wake lock to prevent screen sleep
    requestWakeLock();

    setIsSpeaking(true);
    setIsPaused(false);

    const actualStartVerse = startVerse || currentlySpeakingVerse || 1;
    const startVerseIndex = verses.findIndex(v => v.verse === actualStartVerse);

    if (startVerseIndex === -1) {
      console.log('[TTS] Start verse not found, using first verse');
      setCurrentlySpeakingVerse(verses[0].verse);
      currentSegmentsRef.current = processVerseForSpeech(verses[0].text, isEnglishNow());
      currentVerseIndexRef.current = 0;
    } else {
      setCurrentlySpeakingVerse(actualStartVerse);
      currentSegmentsRef.current = processVerseForSpeech(verses[startVerseIndex].text, isEnglishNow());
      currentVerseIndexRef.current = startVerseIndex;
    }

    currentSegmentIndexRef.current = 0;

    // Setup media session for lock screen controls
    if ('mediaSession' in navigator && chapterContent) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${chapterContent.book} ${chapterContent.chapter}:${actualStartVerse}`,
        artist: 'Bible Reader',
        album: chapterContent.book,
        artwork: [
          { src: (import.meta.env.BASE_URL || '/bible/') + 'icon.svg', sizes: '192x192', type: 'image/svg+xml' },
          { src: (import.meta.env.BASE_URL || '/bible/') + 'icon.svg', sizes: '512x512', type: 'image/svg+xml' }
        ]
      });
      navigator.mediaSession.playbackState = "playing";
    }

    if (chapterContent) {
      drawPiP(`${chapterContent.book} ${chapterContent.chapter}:${actualStartVerse}`);
    }

    const actualIndex = startVerseIndex === -1 ? 0 : startVerseIndex;
    speakNextSegmentSystem(actualIndex, verses);

  }, [chapterContent, speakNextSegmentSystem, requestWakeLock, drawPiP, isPaused, currentlySpeakingVerse, stop, startBackgroundAudio, startNeural]);

  // Enhanced nextVerse function
  const nextVerse = useCallback(() => {
    if (!chapterContent || !currentlySpeakingVerse) {
      console.log('[TTS] No chapter content or current verse for next');
      return;
    }

    const currentIndex = chapterContent.verses.findIndex(v => v.verse === currentlySpeakingVerse);
    if (currentIndex < chapterContent.verses.length - 1) {
      const nextVerse = chapterContent.verses[currentIndex + 1].verse;
      console.log('[TTS] Moving to next verse:', nextVerse);
      play(nextVerse);
    } else {
      console.log('[TTS] Already at last verse');
    }
  }, [chapterContent, currentlySpeakingVerse, play]);

  // Enhanced previousVerse function
  const previousVerse = useCallback(() => {
    if (!chapterContent || !currentlySpeakingVerse) {
      console.log('[TTS] No chapter content or current verse for previous');
      return;
    }

    const currentIndex = chapterContent.verses.findIndex(v => v.verse === currentlySpeakingVerse);
    if (currentIndex > 0) {
      const prevVerse = chapterContent.verses[currentIndex - 1].verse;
      console.log('[TTS] Moving to previous verse:', prevVerse);
      play(prevVerse);
    } else {
      console.log('[TTS] Already at first verse');
    }
  }, [chapterContent, currentlySpeakingVerse, play]);

  const speakLocation = useCallback((book: string, chapter: number) => {
    console.log('[TTS] Speaking location:', book, chapter);
    if (settingsRef.current.engine === 'neural' && isEnglishNow() && piperEngine.hasAnyVoice() && chapterContent) {
      if (piperEngine.status === 'ready') { startNeural(1, true); return; }
      setIsBuffering(true);
      piperEngine.warmup(pickVoice(settingsRef.current)).then(() => startNeural(1, true)).catch(() => {}).finally(() => setIsBuffering(false));
      return;
    }
    stop();
    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(`${book} Chapter ${chapter}`);
      utterance.onend = () => {
        console.log('[TTS] Location spoken, starting chapter');
        play(1);
      };
      utterance.onerror = () => {
        console.log('[TTS] Location speech error, starting chapter anyway');
        play(1);
      };
      window.speechSynthesis.speak(utterance);
    }, 100);
  }, [play, stop, startNeural, chapterContent]);

  // Enhanced media session handlers for background control
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;

    const playHandler = () => {
      console.log('[MediaSession] Play triggered from background');
      if (isPaused) {
        play(currentlySpeakingVerse || 1);
      } else if (!isSpeaking) {
        play(1);
      }
    };

    const pauseHandler = () => {
      console.log('[MediaSession] Pause triggered from background');
      pause();
    };

    const stopHandler = () => {
      console.log('[MediaSession] Stop triggered from background');
      stop();
    };

    const seekBackwardHandler = () => {
      console.log('[MediaSession] Seek backward triggered');
      previousVerse();
    };

    const seekForwardHandler = () => {
      console.log('[MediaSession] Seek forward triggered');
      nextVerse();
    };

    try {
      navigator.mediaSession.setActionHandler('play', playHandler);
      navigator.mediaSession.setActionHandler('pause', pauseHandler);
      navigator.mediaSession.setActionHandler('stop', stopHandler);
      navigator.mediaSession.setActionHandler('seekbackward', seekBackwardHandler);
      navigator.mediaSession.setActionHandler('seekforward', seekForwardHandler);
    } catch (error) {
      console.log('Media session actions not supported:', error);
    }

    return () => {
      navigator.mediaSession.setActionHandler('play', null);
      navigator.mediaSession.setActionHandler('pause', null);
      navigator.mediaSession.setActionHandler('stop', null);
      navigator.mediaSession.setActionHandler('seekbackward', null);
      navigator.mediaSession.setActionHandler('seekforward', null);
    };
  }, [play, pause, stop, nextVerse, previousVerse, isPaused, isSpeaking, currentlySpeakingVerse]);

  // Auto PiP and background handling
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && isSpeaking && isPiPSupported) {
        console.log('[TTS] App backgrounded, entering PiP');
        enterPiP();
      }
    };

    const handleBeforeUnload = () => {
      console.log('[TTS] Page unloading, stopping TTS');
      stop();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isSpeaking, isPiPSupported, enterPiP, stop]);

  // Initialize voices and cleanup
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;

      const loadVoices = () => {
        const voices = synthRef.current?.getVoices() || [];
        setAvailableVoices(voices);
        console.log('[TTS] Available voices loaded:', voices.length);
      };

      // Load voices immediately and on change
      loadVoices();

      if (synthRef.current.onvoiceschanged !== undefined) {
        synthRef.current.onvoiceschanged = loadVoices;
      }
    }

    return () => {
      stop();
    };
  }, [stop]);

  // Sleep timer
  useEffect(() => {
    if (!sleepMinutes || !(isSpeaking || isPaused)) return;
    const t = setTimeout(() => { stop(); setSleepMinutes(0); }, sleepMinutes * 60000);
    return () => clearTimeout(t);
  }, [sleepMinutes, isSpeaking, isPaused, stop]);

  const downloadNeuralVoice = useCallback((key: string) => piperEngine.download(key).then(() => { updateSetting('neuralVoice', key); updateSetting('engine', 'neural'); }).catch(() => {}), [updateSetting]);
  const removeNeuralVoice = useCallback((key: string) => { stop(); return piperEngine.remove(key); }, [stop]);

  return {
    neuralState,
    neuralRtf,
    isBuffering,
    sleepMinutes,
    setSleepMinutes,
    downloadNeuralVoice,
    removeNeuralVoice,
    isSpeaking,
    isPaused,
    currentlySpeakingVerse,
    play,
    pause,
    stop,
    nextVerse,
    previousVerse,
    availableVoices,
    togglePiP: enterPiP,
    isPiPSupported,
    settings,
    updateSetting,
    applyPreset,
    speakLocation
  };
};