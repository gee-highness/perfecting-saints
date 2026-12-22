import React, { useState } from 'react';
import { Box, Flex, Text, Slider, SliderTrack, SliderFilledTrack, SliderThumb } from '@chakra-ui/react';
import Icon from './Icon';
import { ReaderSettings } from '../types';
import { readerPresets } from '../utils/readerPresets';

export type PlayerMode = 'mini' | 'full' | 'hidden';

interface TTSControlsProps {
  isSpeaking: boolean;
  isPaused: boolean;
  play: () => void;
  pause: () => void;
  stop: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onTogglePiP: () => void;
  isPiPSupported: boolean;
  settings: ReaderSettings;
  updateSetting: (key: keyof ReaderSettings, value: any) => void;
  applyPreset: (id: string) => void;
  currentBook?: string;
  currentChapter?: number;
  onSpeakLocation: (book: string, chapter: number) => void;
  isBuffering?: boolean;
  slowVoice?: boolean;
  neuralState?: { status: string; progress: number };
  sleepMinutes?: number;
  onSleepMinutes?: (m: number) => void;
  onOpenAudioSettings?: () => void;
  mode: PlayerMode;
  onModeChange: (m: PlayerMode) => void;
}

const TTSButton: React.FC<{
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  ariaLabel: string;
}> = ({ onClick, disabled = false, children, ariaLabel }) => (
  <Box
    as="button"
    onClick={disabled ? undefined : onClick}
    aria-label={ariaLabel}
    aria-disabled={disabled}
    p={2}
    borderRadius="full"
    transition="all 0.2s"
    _hover={!disabled ? { bg: 'rgba(var(--accent-color-rgb), 0.1)', transform: 'scale(1.1)' } : {}}
    _active={!disabled ? { transform: 'scale(0.95)' } : {}}
    opacity={disabled ? 0.5 : 1}
    cursor={disabled ? 'not-allowed' : 'pointer'}
    transform={disabled ? 'scale(1)' : undefined}
  >
    {children}
  </Box>
);

const TTSControls: React.FC<TTSControlsProps> = ({
  isSpeaking,
  isPaused,
  play,
  pause,
  stop,
  onNext,
  onPrevious,
  onTogglePiP,
  isPiPSupported,
  settings,
  updateSetting,
  applyPreset,
  currentBook,
  currentChapter,
  onSpeakLocation,
  isBuffering,
  slowVoice,
  neuralState,
  sleepMinutes = 0,
  onSleepMinutes,
  onOpenAudioSettings,
  mode,
  onModeChange
}) => {
  const isPlaying = isSpeaking && !isPaused;
  const isActive = isSpeaking || isPaused;

  const handlePlayPauseClick = () => {
    if (isPlaying) {
      console.log('[TTSControls] Pausing playback');
      pause();
    } else if (isPaused) {
      console.log('[TTSControls] Resuming playback');
      play();
    } else {
      console.log('[TTSControls] Starting new playback');
      if (currentBook && currentChapter) {
        onSpeakLocation(currentBook, currentChapter);
      } else {
        play();
      }
    }
  };

  const handleStopClick = () => {
    console.log('[TTSControls] Stopping playback');
    stop();
  };

  const handleNextClick = () => {
    console.log('[TTSControls] Next verse');
    onNext();
  };

  const handlePreviousClick = () => {
    console.log('[TTSControls] Previous verse');
    onPrevious();
  };

  const handlePiPClick = () => {
    console.log('[TTSControls] Toggling PiP');
    onTogglePiP();
  };

  const hasLocation = !!(currentBook && currentChapter);
  const statusText = isBuffering ? 'Preparing voice…' : isActive ? (isPlaying ? 'Playing' : 'Paused') : 'Tap play to listen';

  // Hidden: just a small floating button so the page is uncluttered.
  if (mode === 'hidden') {
    return (
      <Box position="fixed" right={4} bottom="calc(1rem + env(safe-area-inset-bottom))" zIndex={30}>
        <Box
          as="button"
          onClick={() => onModeChange('mini')}
          aria-label={isActive ? `Show player (${statusText})` : 'Show audio player'}
          w="48px" h="48px" borderRadius="full" display="flex" alignItems="center" justifyContent="center"
          bg="var(--accent-color)" color="var(--accent-text-color)" boxShadow="xl" className={isPlaying ? 'animate-pulse' : undefined}
        >
          <Icon name={isPlaying ? 'pause' : 'play'} style={{ width: '22px', height: '22px', fill: 'currentColor' }} />
        </Box>
      </Box>
    );
  }

  // Mini: one slim row with the essentials.
  if (mode === 'mini') {
    return (
      <Box position="fixed" bottom={0} left={0} right={0} zIndex={30} px={3} pb="calc(0.75rem + env(safe-area-inset-bottom))" pointerEvents="none">
        <Flex
          maxW="2xl" mx="auto" alignItems="center" gap={1} px={2} py={1} borderRadius="full" className="glass-effect" boxShadow="xl"
          border="1px solid" borderColor="var(--border-color)" bg="var(--surface-color)" pointerEvents="auto" role="group" aria-label="Audio player"
        >
          <Box
            as="button"
            onClick={handlePlayPauseClick}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            flexShrink={0} w="44px" h="44px" borderRadius="full" display="flex" alignItems="center" justifyContent="center"
            bg="var(--accent-color)" color="var(--accent-text-color)" opacity={hasLocation ? 1 : 0.5}
          >
            <Icon name={isPlaying ? 'pause' : 'play'} style={{ width: '22px', height: '22px', fill: 'currentColor' }} />
          </Box>
          <Box flex={1} minW={0} px={2} onClick={() => onModeChange('full')} cursor="pointer" aria-label="Expand player" role="button" tabIndex={0}
            onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter') onModeChange('full'); }}>
            <Text fontSize="sm" fontFamily="serif" fontWeight="semibold" noOfLines={1}>{currentBook} {currentChapter}</Text>
            <Text fontSize="10px" textTransform="uppercase" letterSpacing="wider" color="var(--text-color-muted)" noOfLines={1}>{statusText}</Text>
          </Box>
          {isActive && (
            <>
              <TTSButton onClick={handlePreviousClick} ariaLabel="Previous verse"><Icon name="rewind" style={{ width: '18px', height: '18px' }} /></TTSButton>
              <TTSButton onClick={handleNextClick} ariaLabel="Next verse"><Icon name="fast-forward" style={{ width: '18px', height: '18px' }} /></TTSButton>
              <TTSButton onClick={handleStopClick} ariaLabel="Stop"><Icon name="stop" style={{ width: '20px', height: '20px', color: 'var(--danger-color)' }} /></TTSButton>
            </>
          )}
          <TTSButton onClick={() => onModeChange('full')} ariaLabel="Expand player (speed, voice, sleep timer)">
            <Box transform="rotate(180deg)"><Icon name="chevron-down" style={{ width: '18px', height: '18px' }} /></Box>
          </TTSButton>
          <TTSButton onClick={() => onModeChange('hidden')} ariaLabel="Hide player"><Icon name="close" style={{ width: '18px', height: '18px' }} /></TTSButton>
        </Flex>
      </Box>
    );
  }

  return (
    <Box position="fixed" bottom={0} left={0} right={0} zIndex={30} px={4} pb="calc(1.5rem + env(safe-area-inset-bottom))" pointerEvents="none">
      <Box
        w="full"
        maxW="lg"
        mx="auto"
        px={4}
        py={3}
        borderRadius="2xl"
        className="glass-effect"
        boxShadow="2xl"
        pointerEvents="auto"
        border="1px solid"
        borderColor="var(--border-color)"
        bg="var(--surface-color)"
      >

        {/* Info Display */}
        {(currentBook && currentChapter) && (
          <Box
            textAlign="center"
            mb={3}
            cursor="pointer"
            onClick={() => onModeChange('mini')}
            userSelect="none"
          >
            <Text
              fontSize="10px"
              textTransform="uppercase"
              letterSpacing="widest"
              fontWeight="bold"
              color="var(--text-color-muted)"
            >
              {isBuffering ? 'Preparing voice…' : isActive ? (isPlaying ? 'Playing' : 'Paused') : 'Tap to Listen'}{settings.engine === 'neural' && !isBuffering ? ' • Natural voice' : ''}
            </Text>
            <Text
              fontSize="sm"
              fontFamily="serif"
              fontWeight="semibold"
              color="var(--text-color)"
            >
              {currentBook} {currentChapter}
            </Text>
          </Box>
        )}

        {/* Main Controls */}
        <Flex alignItems="center" justify="space-around" mb={1}>
          {/* Previous Verse Button */}
          <TTSButton
            onClick={handlePreviousClick}
            ariaLabel="Previous Verse"
            disabled={!isActive}
          >
            <Icon
              name="rewind"
              style={{
                width: '20px',
                height: '20px',
                color: !isActive ? 'var(--text-color-muted)' : 'var(--text-color)'
              }}
            />
          </TTSButton>

          {/* Play/Pause/Stop Buttons */}
          <Flex alignItems="center" gap={4}>
            {/* Play/Pause Button */}
            <Box
              as="button"
              onClick={handlePlayPauseClick}
              aria-label={isPlaying ? "Pause" : "Play"}
              w={14}
              h={14}
              display="flex"
              alignItems="center"
              justifyContent="center"
              borderRadius="full"
              bg="var(--accent-color)"
              color="var(--accent-text-color)"
              boxShadow="lg"
              _hover={{
                transform: 'scale(1.05)',
                boxShadow: 'xl',
                bg: 'var(--accent-color)',
                filter: 'brightness(1.1)'
              }}
              _active={{
                transform: 'scale(0.95)',
                bg: 'var(--accent-color)'
              }}
              transition="all 0.2s"
              disabled={!currentBook || !currentChapter}
              opacity={(!currentBook || !currentChapter) ? 0.5 : 1}
              cursor={(!currentBook || !currentChapter) ? 'not-allowed' : 'pointer'}
            >
              <Icon
                name={isPlaying ? "pause" : "play"}
                style={{
                  width: '28px',
                  height: '28px',
                  fill: 'currentColor'
                }}
              />
            </Box>

            {/* Stop Button */}
            <TTSButton
              onClick={handleStopClick}
              ariaLabel="Stop"
              disabled={!isActive}
            >
              <Icon
                name="stop"
                style={{
                  width: '24px',
                  height: '24px',
                  color: !isActive ? 'var(--text-color-muted)' : 'var(--danger-color)'
                }}
              />
            </TTSButton>
          </Flex>

          {/* Next Verse Button */}
          <TTSButton
            onClick={handleNextClick}
            ariaLabel="Next Verse"
            disabled={!isActive}
          >
            <Icon
              name="fast-forward"
              style={{
                width: '20px',
                height: '20px',
                color: !isActive ? 'var(--text-color-muted)' : 'var(--text-color)'
              }}
            />
          </TTSButton>
        </Flex>

        {/* Collapsible Settings */}
        <Box
          overflow="hidden"
          transition="all 0.3s ease-in-out"
          maxH="96"
          opacity={1}
          mt={3}
        >
          <Box px={2} pb={1}>

            {/* Presets */}
            <Flex
              justify="space-between"
              gap={1}
              overflowX="auto"
              py={1}
              className="no-scrollbar"
              mb={4}
            >
              {readerPresets.map(preset => (
                <Box
                  as="button"
                  key={preset.id}
                  onClick={() => applyPreset(preset.id)}
                  flexShrink={0}
                  px={3}
                  py={1}
                  fontSize="xs"
                  borderRadius="full"
                  border="1px solid"
                  transition="all 0.2s"
                  bg={settings.presetId === preset.id ? 'var(--accent-color)' : 'transparent'}
                  color={settings.presetId === preset.id ? 'white' : 'var(--text-color)'}
                  borderColor={settings.presetId === preset.id ? 'var(--accent-color)' : 'var(--border-color)'}
                  _hover={{
                    bg: settings.presetId !== preset.id ? 'rgba(var(--accent-color-rgb), 0.1)' : undefined,
                    transform: 'scale(1.05)'
                  }}
                  _active={{ transform: 'scale(0.95)' }}
                >
                  {preset.name}
                </Box>
              ))}
            </Flex>

            {/* Speed Control */}
            <Flex alignItems="center" gap={3} mb={3}>
              <Icon
                name="turtle"
                style={{
                  width: '16px',
                  height: '16px',
                  color: 'var(--text-color-muted)'
                }}
              />
              <Slider
                aria-label="Speech rate slider"
                min={0.5}
                max={2}
                step={0.1}
                value={settings.rate}
                onChange={(value) => {
                  console.log('[TTSControls] Setting rate to:', value);
                  updateSetting('rate', value);
                }}
                flex={1}
              >
                <SliderTrack bg="var(--border-color)">
                  <SliderFilledTrack bg="var(--accent-color)" />
                </SliderTrack>
                <SliderThumb
                  boxSize={4}
                  bg="var(--accent-color)"
                  _hover={{ bg: 'var(--accent-color)' }}
                  _active={{ bg: 'var(--accent-color)' }}
                />
              </Slider>
              <Icon
                name="rabbit"
                style={{
                  width: '16px',
                  height: '16px',
                  color: 'var(--text-color-muted)'
                }}
              />
              <Text
                fontSize="xs"
                fontFamily="mono"
                w={8}
                textAlign="right"
                color="var(--text-color-muted)"
              >
                {settings.rate.toFixed(1)}x
              </Text>
            </Flex>

            {/* Pitch Control (device voices only) */}
            {settings.engine !== 'neural' && <Flex alignItems="center" gap={3} mb={1}>
              <Text
                fontSize="10px"
                fontWeight="bold"
                color="var(--text-color-muted)"
                w="34px"
                whiteSpace="nowrap"
              >
                DEEP
              </Text>
              <Slider
                aria-label="Voice pitch slider"
                min={0.1}
                max={2.0}
                step={0.1}
                value={settings.pitch}
                onChange={(value) => {
                  console.log('[TTSControls] Setting pitch to:', value);
                  updateSetting('pitch', value);
                }}
                flex={1}
              >
                <SliderTrack bg="var(--border-color)">
                  <SliderFilledTrack bg="var(--accent-color)" />
                </SliderTrack>
                <SliderThumb
                  boxSize={4}
                  bg="var(--accent-color)"
                  _hover={{ bg: 'var(--accent-color)' }}
                  _active={{ bg: 'var(--accent-color)' }}
                />
              </Slider>
              <Text
                fontSize="10px"
                fontWeight="bold"
                color="var(--text-color-muted)"
                w="34px"
                whiteSpace="nowrap"
                textAlign="right"
              >
                HIGH
              </Text>
              <Text
                fontSize="xs"
                fontFamily="mono"
                w={8}
                textAlign="right"
                color="var(--text-color-muted)"
              >
                {settings.pitch.toFixed(1)}
              </Text>
            </Flex>}

            {slowVoice && settings.engine === 'neural' && (
              <Text fontSize="xs" color="var(--text-color-muted)" textAlign="center" mt={2}>This device is slower than real time with the natural voice, so short pauses may occur. Try “Device voice” in Voice settings for gapless audio.</Text>
            )}

            {/* Sleep timer */}
            {onSleepMinutes && (
              <Flex alignItems="center" gap={2} mt={2} overflowX="auto" className="no-scrollbar">
                <Text fontSize="10px" fontWeight="bold" color="var(--text-color-muted)" flexShrink={0}>SLEEP</Text>
                {[0, 15, 30, 60].map(m => (
                  <Box as="button" key={m} onClick={() => onSleepMinutes(m)} px={3} py={1} fontSize="xs" borderRadius="full" border="1px solid" flexShrink={0}
                    aria-pressed={sleepMinutes === m} bg={sleepMinutes === m ? 'var(--accent-color)' : 'transparent'} color={sleepMinutes === m ? 'var(--accent-text-color)' : 'var(--text-color)'}
                    borderColor={sleepMinutes === m ? 'var(--accent-color)' : 'var(--border-color)'}>{m === 0 ? 'Off' : `${m}m`}</Box>
                ))}
                {onOpenAudioSettings && <Box as="button" onClick={onOpenAudioSettings} ml="auto" fontSize="xs" color="var(--accent-color)" fontWeight="semibold" flexShrink={0}>Voice…</Box>}
              </Flex>
            )}

            {/* PiP Button */}
            {isPiPSupported && isActive && (
              <Flex justify="center" pt={1}>
                <Box
                  as="button"
                  onClick={handlePiPClick}
                  display="flex"
                  alignItems="center"
                  gap={2}
                  fontSize="xs"
                  fontWeight="semibold"
                  color="var(--accent-color)"
                  _hover={{
                    textDecoration: 'underline',
                    transform: 'scale(1.05)'
                  }}
                  _active={{ transform: 'scale(0.95)' }}
                  transition="all 0.2s"
                >
                  <Icon
                    name="picture-in-picture"
                    style={{
                      width: '16px',
                      height: '16px',
                      fill: 'currentColor'
                    }}
                  />
                  {document.pictureInPictureElement ? 'Exit PiP' : 'Enter PiP'}
                </Box>
              </Flex>
            )}
          </Box>
        </Box>

        {/* Make it smaller / hide */}
        <Flex justify="center" gap={2} mt={2}>
          <Box as="button" onClick={() => onModeChange('mini')} px={3} py={1} fontSize="xs" fontWeight="semibold" borderRadius="full" border="1px solid" borderColor="var(--border-color)" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}>▾ Smaller</Box>
          <Box as="button" onClick={() => onModeChange('hidden')} px={3} py={1} fontSize="xs" fontWeight="semibold" borderRadius="full" border="1px solid" borderColor="var(--border-color)" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}>Hide</Box>
        </Flex>

      </Box>
    </Box>
  );
};

export default React.memo(TTSControls);