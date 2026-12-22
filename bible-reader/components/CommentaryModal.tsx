import React, { useEffect, useRef, useState } from 'react';
import { Box, Flex, Text, Button } from '@chakra-ui/react';
import Modal from './Modal';
import { COMMENTARIES, CommentaryInfo, CommentaryResult, downloadCommentary, getCommentary, isOfflineReady } from '../utils/commentary';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  book: string;
  chapter: number;
  focusVerse?: number | null;
  isOnline: boolean;
}

const CommentaryModal: React.FC<Props> = ({ isOpen, onClose, book, chapter, focusVerse, isOnline }) => {
  const [id, setId] = useState(() => { try { return localStorage.getItem('bible-reader-commentary') || 'matthew-henry'; } catch { return 'matthew-henry'; } });
  const info = COMMENTARIES.find(c => c.id === id) || COMMENTARIES[0];
  const [result, setResult] = useState<CommentaryResult | null>(null);
  const [error, setError] = useState('');
  const [dl, setDl] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const focusRef = useRef<HTMLDivElement>(null);

  useEffect(() => { try { localStorage.setItem('bible-reader-commentary', id); } catch { /* ignore */ } setReady(!!info.bundled && isOfflineReady(`commentary:${id}`) || isOfflineReady(`commentary:${id}`)); }, [id, info.bundled]);
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false; setResult(null); setError('');
    getCommentary(info, book, chapter).then(r => { if (!cancelled) setResult(r); })
      .catch(() => { if (!cancelled) setError(isOnline ? 'Could not load this commentary.' : 'You are offline and this chapter has not been downloaded yet.'); });
    return () => { cancelled = true; };
  }, [isOpen, info, book, chapter, isOnline]);
  useEffect(() => { if (result) setTimeout(() => focusRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 100); }, [result, focusVerse]);

  const verses = result?.chapter ? Object.keys(result.chapter.v).map(Number).sort((a, b) => a - b) : [];
  const startDownload = async (c: CommentaryInfo) => { setDl(0); try { await downloadCommentary(c, setDl); setReady(true); } catch { setError('Download failed. Check your connection and try again.'); } finally { setDl(null); } };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Commentary — ${book} ${chapter}`} size="xl">
      <Flex gap={2} overflowX="auto" className="no-scrollbar" mb={3} position="sticky" top={0} bg="var(--surface-color)" py={2} zIndex={1}>
        {COMMENTARIES.map(c => (
          <Box as="button" key={c.id} flexShrink={0} onClick={() => setId(c.id)} aria-pressed={id === c.id} px={3} py={1} fontSize="sm" borderRadius="full" border="1px solid"
            borderColor={id === c.id ? 'var(--accent-color)' : 'var(--border-color)'} bg={id === c.id ? 'var(--accent-color)' : 'transparent'} color={id === c.id ? 'var(--accent-text-color)' : 'inherit'}>{c.short}</Box>
        ))}
      </Flex>
      <Text fontSize="xs" color="var(--text-color-muted)" mb={3}>{info.name} • {info.license}</Text>

      {error && <Text color="var(--danger-color)" mb={3}>{error}</Text>}
      {!result && !error && <Text className="animate-pulse" color="var(--text-color-muted)">Loading…</Text>}
      {result && !result.chapter && <Text color="var(--text-color-muted)">This commentary has no notes on {book} {chapter}.</Text>}
      {result?.chapter?.intro && <Box mb={4} p={3} borderRadius="lg" bg="rgba(var(--accent-color-rgb), 0.06)"><Text fontSize="xs" fontWeight="bold" color="var(--text-color-muted)" mb={1}>CHAPTER OVERVIEW</Text><Text fontFamily="serif" whiteSpace="pre-wrap">{result.chapter.intro}</Text></Box>}
      {verses.map(v => {
        const focused = focusVerse === v || (focusVerse && verses.every(x => x !== focusVerse) && v === Math.max(...verses.filter(x => x <= focusVerse), verses[0]));
        return (
          <Box key={v} ref={focused ? focusRef : undefined} py={3} borderTop="1px solid" borderColor="var(--border-color)" bg={focused ? 'rgba(var(--accent-color-rgb), 0.08)' : 'transparent'} px={focused ? 2 : 0} borderRadius={focused ? 'md' : 0}>
            <Text fontSize="xs" fontWeight="bold" color="var(--accent-color)" mb={1}>VERSE {v}</Text>
            <Text fontFamily="serif" whiteSpace="pre-wrap" lineHeight="1.7">{result!.chapter!.v[v]}</Text>
          </Box>
        );
      })}

      <Box mt={6} pt={4} borderTop="1px solid" borderColor="var(--border-color)">
        {dl !== null ? (
          <Box><Text fontSize="sm" mb={1}>Downloading {info.short}… {Math.round(dl * 100)}%</Text><Box h="6px" borderRadius="full" bg="var(--border-color)" overflow="hidden"><Box h="full" w={`${dl * 100}%`} bg="var(--accent-color)" transition="width .3s" /></Box></Box>
        ) : ready ? <Text fontSize="sm" color="var(--success-color)">✓ {info.short} is available offline</Text> : (
          <Flex alignItems="center" justify="space-between" gap={2}>
            <Text fontSize="sm" color="var(--text-color-muted)">Read this commentary without internet (~{info.approxMB} MB).</Text>
            <Button size="sm" variant="outline" borderColor="var(--accent-color)" color="var(--accent-color)" isDisabled={!isOnline} onClick={() => startDownload(info)}>Download</Button>
          </Flex>
        )}
      </Box>
    </Modal>
  );
};

export default CommentaryModal;
