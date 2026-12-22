import React, { useEffect, useState } from 'react';
import { Box, Flex, Text, Button } from '@chakra-ui/react';
import Modal from './Modal';
import { CrossRef, getCrossRefs, refLabel } from '../utils/crossRefs';
import { getVerseRange } from '../utils/bibleText';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  target: { book: string; chapter: number; verse: number; text: string } | null;
  versionId: string;
  onNavigate: (book: string, chapter: number, verse: number) => void;
}

const PAGE = 8;

const CrossRefsModal: React.FC<Props> = ({ isOpen, onClose, target, versionId, onNavigate }) => {
  const [refs, setRefs] = useState<(CrossRef & { text: string })[] | null>(null);
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    if (!isOpen || !target) return;
    let cancelled = false;
    setRefs(null); setShown(PAGE);
    (async () => {
      const list = await getCrossRefs(target.book, target.chapter, target.verse);
      const withText = await Promise.all(list.map(async r => ({ ...r, text: await getVerseRange(versionId, r.book, r.chapter, r.verse, r.endVerse).catch(() => '') })));
      if (!cancelled) setRefs(withText);
    })();
    return () => { cancelled = true; };
  }, [isOpen, target, versionId]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Cross-references" size="lg">
      {target && (
        <Box mb={4} p={3} borderRadius="lg" bg="rgba(var(--accent-color-rgb), 0.08)">
          <Text fontWeight="bold" color="var(--accent-color)">{target.book} {target.chapter}:{target.verse}</Text>
          <Text fontFamily="serif" fontSize="sm">{target.text}</Text>
        </Box>
      )}
      {refs === null && <Text color="var(--text-color-muted)" className="animate-pulse">Finding related passages…</Text>}
      {refs?.length === 0 && <Text color="var(--text-color-muted)">No cross-references for this verse.</Text>}
      <Box css={{ '> * + *': { marginTop: '0.5rem' } }}>
        {refs?.slice(0, shown).map(r => (
          <Box as="button" key={refLabel(r)} w="full" textAlign="left" p={3} borderRadius="lg" border="1px solid" borderColor="var(--border-color)" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.08)' }}
            onClick={() => { onNavigate(r.book, r.chapter, r.verse); onClose(); }}>
            <Text fontWeight="semibold" color="var(--accent-color)" fontSize="sm">{refLabel(r)}</Text>
            <Text fontFamily="serif" fontSize="sm" noOfLines={3}>{r.text}</Text>
          </Box>
        ))}
      </Box>
      {refs && refs.length > shown && <Flex justify="center" mt={3}><Button size="sm" variant="ghost" onClick={() => setShown(s => s + PAGE)}>Show more</Button></Flex>}
      <Text fontSize="xs" color="var(--text-color-muted)" mt={4}>Cross-reference data: OpenBible.info (CC-BY).</Text>
    </Modal>
  );
};

export default CrossRefsModal;
