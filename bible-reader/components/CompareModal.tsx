import React, { useEffect, useRef, useState } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import Modal from './Modal';
import { BibleVersion } from '../types';
import { getChapterText, PlainVerse } from '../utils/bibleText';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  book: string;
  chapter: number;
  focusVerse?: number | null;
  versions: BibleVersion[];
  currentVersionId: string;
}

const shortName = (v: BibleVersion) => v.name.split(' ')[0].replace(/[^A-Za-z]/g, '') || v.id.toUpperCase();

const CompareModal: React.FC<Props> = ({ isOpen, onClose, book, chapter, focusVerse, versions, currentVersionId }) => {
  const [selected, setSelected] = useState<string[]>([]);
  const [data, setData] = useState<Record<string, PlainVerse[]>>({});
  const [loading, setLoading] = useState(false);
  const focusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelected(prev => prev.length ? prev : [currentVersionId, ...versions.map(v => v.id).filter(id => id !== currentVersionId)].slice(0, 2));
  }, [isOpen, currentVersionId, versions]);

  useEffect(() => {
    if (!isOpen || !selected.length) return;
    let cancelled = false;
    setLoading(true);
    Promise.all(selected.map(async id => [id, await getChapterText(id, book, chapter)] as const))
      .then(entries => { if (!cancelled) { setData(Object.fromEntries(entries)); setLoading(false); } })
      .catch(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [isOpen, selected, book, chapter]);

  useEffect(() => { if (!loading) focusRef.current?.scrollIntoView({ block: 'center' }); }, [loading, focusVerse, selected]);

  const toggle = (id: string) => setSelected(s => s.includes(id) ? (s.length > 1 ? s.filter(x => x !== id) : s) : s.length >= 3 ? [...s.slice(1), id] : [...s, id]);
  const verseNums = Array.from(new Set<number>(selected.flatMap(id => (data[id] || []).map(v => v.verse)))).sort((a, b) => a - b);
  const palette = ['var(--accent-color)', 'var(--success-color, #2f855a)', '#3b82f6'];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Compare — ${book} ${chapter}`} size="xl">
      <Flex gap={2} wrap="wrap" mb={4} position="sticky" top={0} bg="var(--surface-color)" py={2} zIndex={1}>
        {versions.map(v => {
          const on = selected.includes(v.id);
          return (
            <Box as="button" key={v.id} onClick={() => toggle(v.id)} aria-pressed={on} px={3} py={1} fontSize="sm" borderRadius="full" border="1px solid"
              borderColor={on ? 'var(--accent-color)' : 'var(--border-color)'} bg={on ? 'var(--accent-color)' : 'transparent'} color={on ? 'var(--accent-text-color)' : 'inherit'}>
              {shortName(v)}
            </Box>
          );
        })}
        <Text fontSize="xs" color="var(--text-color-muted)" alignSelf="center">Pick up to 3</Text>
      </Flex>
      {loading && <Text color="var(--text-color-muted)" className="animate-pulse">Loading versions…</Text>}
      {!loading && verseNums.map(n => (
        <Box key={n} ref={n === focusVerse ? focusRef : undefined} py={3} borderBottom="1px solid" borderColor="var(--border-color)" bg={n === focusVerse ? 'rgba(var(--accent-color-rgb), 0.08)' : 'transparent'} px={n === focusVerse ? 2 : 0} borderRadius={n === focusVerse ? 'md' : 0}>
          <Text fontWeight="bold" fontSize="xs" color="var(--text-color-muted)" mb={1}>VERSE {n}</Text>
          {selected.map((id, i) => {
            const t = data[id]?.find(v => v.verse === n)?.text;
            const v = versions.find(x => x.id === id)!;
            return t ? (
              <Text key={id} fontFamily="serif" mb={2} pl={3} borderLeft="3px solid" style={{ borderColor: palette[i] }}>
                <Text as="span" fontSize="xs" fontWeight="bold" mr={2} style={{ color: palette[i] }}>{shortName(v)}</Text>{t}
              </Text>
            ) : null;
          })}
        </Box>
      ))}
    </Modal>
  );
};

export default CompareModal;
