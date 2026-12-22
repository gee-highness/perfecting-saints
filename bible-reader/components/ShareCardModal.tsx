import React, { useRef, useState } from 'react';
import { Box, Flex, Text, Button } from '@chakra-ui/react';
import Modal from './Modal';
import { availableThemes } from '../themes';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  verse: { book: string; chapter: number; verse: number; text: string; versionName: string } | null;
  onToast: (m: string) => void;
}

const ShareCardModal: React.FC<Props> = ({ isOpen, onClose, verse, onToast }) => {
  const [themeId, setThemeId] = useState('dark-paper');
  const [story, setStory] = useState(false);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const theme = availableThemes.find(t => t.id === themeId) || availableThemes[0];
  const c = theme.colors;
  if (!verse) return null;
  const size = verse.text.length > 220 ? 15 : verse.text.length > 120 ? 18 : 22;

  const render = async (): Promise<Blob | null> => {
    const html2canvas = (await import('html2canvas')).default;
    const canvas = await html2canvas(cardRef.current!, { scale: 3, backgroundColor: null, useCORS: true });
    return new Promise(res => canvas.toBlob(res, 'image/png'));
  };
  const name = `${verse.book}-${verse.chapter}-${verse.verse}.png`.replace(/\s+/g, '');
  const download = async () => {
    setBusy(true);
    try { const b = await render(); if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); URL.revokeObjectURL(a.href); onToast('Image saved'); } finally { setBusy(false); }
  };
  const share = async () => {
    setBusy(true);
    try {
      const b = await render(); if (!b) return;
      const file = new File([b], name, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: `${verse.book} ${verse.chapter}:${verse.verse}` });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); URL.revokeObjectURL(a.href); onToast('Image saved'); }
    } catch { /* cancelled */ } finally { setBusy(false); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Share as image" size="md">
      <Flex justify="center" mb={4}>
        <Box ref={cardRef} w="300px" h={story ? '533px' : '300px'} p={7} display="flex" flexDirection="column" justifyContent="center" textAlign="center" borderRadius="lg"
          style={{ background: c['--bg-gradient'] !== 'none' ? `${c['--bg-gradient']}, ${c['--bg-color']}` : c['--bg-color'], color: c['--text-color'] }}>
          <Text fontFamily="Georgia, 'Times New Roman', serif" fontStyle="italic" style={{ fontSize: size }} lineHeight="1.5">“{verse.text}”</Text>
          <Text mt={5} fontWeight="bold" letterSpacing="wider" fontSize="sm" style={{ color: c['--accent-color'] }}>{verse.book.toUpperCase()} {verse.chapter}:{verse.verse}</Text>
          <Text fontSize="10px" mt={1} style={{ color: c['--text-color-muted'] }}>{verse.versionName.split(' ')[0]} • Bible Reader</Text>
        </Box>
      </Flex>
      <Flex gap={2} wrap="wrap" justify="center" mb={3}>
        {availableThemes.map(t => (
          <Box as="button" key={t.id} aria-label={`${t.name} card`} aria-pressed={themeId === t.id} onClick={() => setThemeId(t.id)} w="32px" h="32px" borderRadius="full" border="2px solid"
            borderColor={themeId === t.id ? 'var(--accent-color)' : 'var(--border-color)'} style={{ background: t.colors['--bg-color'] }} title={t.name} />
        ))}
      </Flex>
      <Flex gap={2} justify="center" mb={4}>
        {[false, true].map(s => <Box as="button" key={String(s)} onClick={() => setStory(s)} aria-pressed={story === s} px={3} py={1} fontSize="sm" borderRadius="full" border="1px solid" borderColor={story === s ? 'var(--accent-color)' : 'var(--border-color)'} bg={story === s ? 'var(--accent-color)' : 'transparent'} color={story === s ? 'var(--accent-text-color)' : 'inherit'}>{s ? 'Story 9:16' : 'Square'}</Box>)}
      </Flex>
      <Flex gap={2}>
        <Button flex={1} bg="var(--accent-color)" color="var(--accent-text-color)" onClick={share} isLoading={busy}>Share</Button>
        <Button flex={1} variant="outline" borderColor="var(--border-color)" onClick={download} isLoading={busy}>Save image</Button>
      </Flex>
    </Modal>
  );
};

export default ShareCardModal;
