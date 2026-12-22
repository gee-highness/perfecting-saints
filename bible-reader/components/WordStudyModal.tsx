import React, { useEffect, useState } from 'react';
import { Box, Text } from '@chakra-ui/react';
import Modal from './Modal';
import StrongsView from './StrongsView';
import { getKjvsVerse, splitTagged } from '../utils/strongs';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  target: { book: string; chapter: number; verse: number } | null;
  onNavigate: (b: string, c: number, v: number) => void;
}

/** Shows the verse in the Strong's-tagged KJV (whichever translation you are reading) and explains any word. */
const WordStudyModal: React.FC<Props> = ({ isOpen, onClose, target, onNavigate }) => {
  const [data, setData] = useState<{ text: string; tags: any[] } | null>(null);
  const [error, setError] = useState('');
  const [sel, setSel] = useState<string[] | null>(null);

  useEffect(() => {
    if (!isOpen || !target) return;
    setData(null); setSel(null); setError('');
    getKjvsVerse(target.book, target.chapter, target.verse).then(setData).catch(() => setError("Strong's data isn't available. Download it in Settings → Data."));
  }, [isOpen, target]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={target ? `Word study — ${target.book} ${target.chapter}:${target.verse}` : 'Word study'} size="md">
      {error && <Text color="var(--danger-color)">{error}</Text>}
      {!data && !error && <Text className="animate-pulse" color="var(--text-color-muted)">Loading…</Text>}
      {data && (
        <>
          <Text fontSize="xs" color="var(--text-color-muted)" mb={2}>Tap an underlined word (KJV with Strong's numbers).</Text>
          <Text fontFamily="serif" fontSize="lg" lineHeight="2" mb={4}>
            {splitTagged(data.text, data.tags).map((p, i) => p.nums
              ? <Box as="button" key={i} type="button" onClick={() => setSel(p.nums!)} px="2px" mx="-1px" borderRadius="sm" textDecoration="underline" style={{ textDecorationStyle: 'dotted', textUnderlineOffset: 4 }}
                  bg={sel && sel.join() === p.nums.join() ? 'rgba(var(--accent-color-rgb), 0.2)' : 'transparent'} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.12)' }} aria-label={`${p.text}: Strong's ${p.nums.join(', ')}`}>{p.text}</Box>
              : <React.Fragment key={i}>{p.text}</React.Fragment>)}
          </Text>
          {sel && <Box pt={3} borderTop="1px solid" borderColor="var(--border-color)"><StrongsView numbers={sel} onNavigate={onNavigate} onClose={onClose} /></Box>}
        </>
      )}
    </Modal>
  );
};
export default WordStudyModal;
