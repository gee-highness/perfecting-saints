import React, { useEffect, useState } from 'react';
import { Box, Flex, Text, Button } from '@chakra-ui/react';
import { LexEntry, Occurrence, findOccurrences, isHebrew, loadLexicon, testamentLabel } from '../utils/strongs';
import { getVerseRange } from '../utils/bibleText';

interface Props {
  numbers: string[];
  onNavigate: (book: string, chapter: number, verse: number) => void;
  onClose: () => void;
}

/** Strong's dictionary entry with cross-links and a "where is this word used" list. */
const StrongsView: React.FC<Props> = ({ numbers, onNavigate, onClose }) => {
  const [active, setActive] = useState(numbers[0]);
  const [lex, setLex] = useState<Record<string, LexEntry> | null>(null);
  const [error, setError] = useState('');
  const [occ, setOcc] = useState<(Occurrence & { text: string })[] | null>(null);
  const [total, setTotal] = useState(0);
  const [loadingOcc, setLoadingOcc] = useState(false);
  const [shown, setShown] = useState(12);

  useEffect(() => { setActive(numbers[0]); }, [numbers]);
  useEffect(() => { loadLexicon().then(setLex).catch(e => setError(e.message)); }, []);
  useEffect(() => { setOcc(null); setTotal(0); setShown(12); }, [active]);

  const entry = lex?.[active];
  const showVerses = async () => {
    setLoadingOcc(true);
    try {
      const all = await findOccurrences(active); setTotal(all.length);
      setOcc(await Promise.all(all.slice(0, 60).map(async o => ({ ...o, text: await getVerseRange('kjvs', o.book, o.chapter, o.verse).catch(() => '') }))));
    } finally { setLoadingOcc(false); }
  };

  const linkify = (s: string) => s.split(/([GH]\d+)/).map((part, i) => /^[GH]\d+$/.test(part)
    ? <Box as="button" key={i} color="var(--accent-color)" textDecoration="underline" onClick={() => setActive(part)}>{part}</Box> : <React.Fragment key={i}>{part}</React.Fragment>);

  return (
    <Box>
      {numbers.length > 1 && (
        <Flex gap={2} mb={3} wrap="wrap">
          {numbers.map(n => <Box as="button" key={n} onClick={() => setActive(n)} aria-pressed={active === n} px={3} py={1} fontSize="sm" borderRadius="full" border="1px solid" borderColor={active === n ? 'var(--accent-color)' : 'var(--border-color)'} bg={active === n ? 'var(--accent-color)' : 'transparent'} color={active === n ? 'var(--accent-text-color)' : 'inherit'}>{n}</Box>)}
        </Flex>
      )}
      {error && <Text color="var(--danger-color)">{error}</Text>}
      {!lex && !error && <Text className="animate-pulse" color="var(--text-color-muted)">Loading dictionary…</Text>}
      {lex && !entry && <Text color="var(--text-color-muted)">No dictionary entry for {active}.</Text>}
      {entry && (
        <Box>
          <Text fontSize="xs" letterSpacing="wider" fontWeight="bold" color="var(--text-color-muted)">STRONG'S {active} • {testamentLabel(active).toUpperCase()}</Text>
          <Flex alignItems="baseline" gap={3} wrap="wrap" mt={1}>
            <Text fontSize="3xl" fontFamily="serif" dir={isHebrew(active) ? 'rtl' : 'ltr'} lang={isHebrew(active) ? 'he' : 'el'}>{entry.l}</Text>
            <Text fontStyle="italic" fontSize="lg">{entry.t}</Text>
            {entry.p && <Text color="var(--text-color-muted)">/{entry.p}/</Text>}
          </Flex>
          {entry.d && <Box mt={3}><Text fontSize="xs" fontWeight="bold" color="var(--text-color-muted)">DEFINITION</Text><Text>{entry.d.replace(/[{}]/g, '')}</Text></Box>}
          {entry.k && <Box mt={3}><Text fontSize="xs" fontWeight="bold" color="var(--text-color-muted)">KJV TRANSLATIONS</Text><Text>{entry.k}</Text></Box>}
          {entry.e && <Box mt={3}><Text fontSize="xs" fontWeight="bold" color="var(--text-color-muted)">ORIGIN</Text><Text fontSize="sm">{linkify(entry.e)}</Text></Box>}

          <Box mt={4}>
            {!occ ? <Button size="sm" variant="outline" borderColor="var(--accent-color)" color="var(--accent-color)" onClick={showVerses} isLoading={loadingOcc}>Show verses using this word</Button> : (
              <>
                <Text fontSize="xs" fontWeight="bold" color="var(--text-color-muted)" mb={2}>USED IN {total.toLocaleString()} VERSE{total === 1 ? '' : 'S'}</Text>
                <Box css={{ '> * + *': { marginTop: '0.5rem' } }}>
                  {occ.slice(0, shown).map(o => (
                    <Box as="button" key={`${o.book}${o.chapter}:${o.verse}`} w="full" textAlign="left" p={2} borderRadius="lg" border="1px solid" borderColor="var(--border-color)" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.08)' }}
                      onClick={() => { onNavigate(o.book, o.chapter, o.verse); onClose(); }}>
                      <Text fontWeight="semibold" fontSize="sm" color="var(--accent-color)">{o.book} {o.chapter}:{o.verse}</Text>
                      <Text fontFamily="serif" fontSize="sm" noOfLines={2}>{o.text}</Text>
                    </Box>
                  ))}
                </Box>
                {occ.length > shown && <Button mt={2} size="sm" variant="ghost" onClick={() => setShown(s => s + 12)}>Show more</Button>}
                {total > occ.length && shown >= occ.length && <Text fontSize="xs" color="var(--text-color-muted)" mt={2}>Showing the first {occ.length} of {total.toLocaleString()}.</Text>}
              </>
            )}
          </Box>
          <Text fontSize="xs" color="var(--text-color-muted)" mt={4}>Strong's Exhaustive Concordance (1890, public domain); data by Open Scriptures. Word tags: KJV text via the Free Use Bible API.</Text>
        </Box>
      )}
    </Box>
  );
};

export default StrongsView;
