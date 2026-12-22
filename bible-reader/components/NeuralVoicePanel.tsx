import React from 'react';
import { Box, Flex, Text, Button } from '@chakra-ui/react';
import { PIPER_VOICES, piperEngine, VOICE_BUNDLED } from '../utils/piperEngine';
import { NeuralStatus } from '../utils/neuralEngine';
import { ReaderSettings } from '../types';

interface Props {
  settings: ReaderSettings;
  updateSetting: (key: keyof ReaderSettings, value: any) => void;
  neuralState: { status: NeuralStatus; progress: number; error?: string };
  onDownload: (key: string) => void;
  onRemove: (key: string) => void;
  isOnline: boolean;
}

const chip = (active: boolean) => ({
  bg: active ? 'var(--accent-color)' : 'transparent',
  color: active ? 'var(--accent-text-color)' : 'var(--text-color)',
  borderColor: active ? 'var(--accent-color)' : 'var(--border-color)',
});

const NeuralVoicePanel: React.FC<Props> = ({ settings, updateSetting, neuralState, onDownload, onRemove, isOnline }) => {
  const neural = settings.engine === 'neural';
  const downloading = neuralState.status === 'downloading';
  const installedKeys = piperEngine.installed();
  const chosen = settings.neuralVoice && installedKeys.includes(settings.neuralVoice) ? settings.neuralVoice : installedKeys[0];

  return (
    <Box>
      <Flex gap={2} mb={3}>
        {(['neural', 'system'] as const).map(e => (
          <Box as="button" key={e} flex={1} py={2} px={3} fontSize="sm" borderRadius="lg" border="1px solid" {...chip((settings.engine || 'system') === e)}
            onClick={() => updateSetting('engine', e)} aria-pressed={(settings.engine || 'system') === e}>
            {e === 'neural' ? '✨ Natural (on-device)' : 'Device voice'}
          </Box>
        ))}
      </Flex>

      {neural && (
        <>
          {neuralState.error && <Text fontSize="xs" color="var(--danger-color)" mb={2}>Download failed: {neuralState.error}</Text>}
          {!VOICE_BUNDLED && installedKeys.length === 0 && (
            <Text fontSize="xs" color="var(--text-color-muted)" mb={3}>Download a voice once (about 16 MB). It then works offline and runs privately on your device — fast enough to read in real time on phones.</Text>
          )}
          <Text fontSize="xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="var(--text-color-muted)" mb={2}>Narrator voice</Text>
          <Box css={{ '> * + *': { marginTop: '0.5rem' } }} mb={4}>
            {PIPER_VOICES.map(v => {
              const have = piperEngine.isInstalled(v.key); const active = have && chosen === v.key;
              const bundled = VOICE_BUNDLED && !!v.hosted;
              return (
                <Flex key={v.key} alignItems="center" justify="space-between" gap={2} p={2} px={3} borderRadius="lg" border="1px solid" {...chip(active)}>
                  <Box as="button" textAlign="left" flex={1} disabled={!have} onClick={() => have && updateSetting('neuralVoice', v.key)} aria-pressed={active} aria-label={`Use voice ${v.label}`}>
                    <Text fontSize="sm" fontWeight="semibold">{v.label}</Text>
                    <Text fontSize="xs" opacity={0.75}>{v.gender} • {v.accent === 'US' ? 'American' : 'British'}{bundled ? ' • included' : have ? ' • downloaded' : ` • ${v.sizeMB} MB`}</Text>
                  </Box>
                  {have ? (
                    !bundled && <Button size="xs" variant="ghost" color={active ? 'inherit' : 'var(--danger-color)'} onClick={() => onRemove(v.key)}>Remove</Button>
                  ) : (
                    <Button size="xs" borderRadius="full" bg="var(--accent-color)" color="var(--accent-text-color)" isDisabled={!isOnline || downloading} onClick={() => onDownload(v.key)}>
                      {downloading ? `${Math.round(neuralState.progress * 100)}%` : 'Download'}
                    </Button>
                  )}
                </Flex>
              );
            })}
          </Box>
          {installedKeys.length > 1 && (
            <>
              <Text fontSize="xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="var(--text-color-muted)" mb={2}>Words of Jesus</Text>
              <select aria-label="Voice for the words of Jesus" value={settings.christVoice || ''} onChange={(e) => updateSetting('christVoice', e.target.value)}
                style={{ width: '100%', padding: '10px 12px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: 8, color: 'var(--text-color)', fontSize: 14 }}>
                <option value="">Same as narrator (slower, softer)</option>
                {PIPER_VOICES.filter(v => installedKeys.includes(v.key)).map(v => <option key={v.key} value={v.key}>{v.label} — {v.gender}, {v.accent}</option>)}
              </select>
            </>
          )}
        </>
      )}
    </Box>
  );
};

export default NeuralVoicePanel;
