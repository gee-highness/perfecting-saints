import React, { useEffect, useMemo, useState } from 'react';
import { Box, Flex, Text, Button } from '@chakra-ui/react';
import Modal from './Modal';
import { BibleVersion, Book } from '../types';
import { CatalogEntry, fetchCatalog, isOpenlyLicensed, licenseLabel, downloadTranslation } from '../utils/library';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  installedIds: Set<string>;
  onInstall: (meta: BibleVersion, books: Book[]) => Promise<void>;
  isOnline: boolean;
  onToast: (m: string) => void;
}

const PAGE = 40;
const field: React.CSSProperties = { width: '100%', padding: '10px 12px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: 8, color: 'var(--text-color)', fontSize: 15 };

const LibraryModal: React.FC<Props> = ({ isOpen, onClose, installedIds, onInstall, isOnline, onToast }) => {
  const [catalog, setCatalog] = useState<CatalogEntry[] | null>(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [lang, setLang] = useState('eng');
  const [restricted, setRestricted] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [busy, setBusy] = useState<{ id: string; p: number; msg: string } | null>(null);

  const load = () => { setError(''); setCatalog(null); fetchCatalog().then(setCatalog).catch(e => setError(e.message || 'Could not load the catalogue')); };
  useEffect(() => { if (isOpen && !catalog) load(); }, [isOpen]);
  useEffect(() => setShown(PAGE), [q, lang, restricted]);

  const languages = useMemo(() => {
    const m = new Map<string, { name: string; n: number }>();
    (catalog || []).forEach(t => { const e = m.get(t.language) || { name: t.languageEnglishName || t.languageName || t.language, n: 0 }; e.n++; m.set(t.language, e); });
    return [...m.entries()].sort((a, b) => (a[0] === 'eng' ? -1 : b[0] === 'eng' ? 1 : a[1].name.localeCompare(b[1].name)));
  }, [catalog]);

  const list = useMemo(() => {
    const needle = q.toLowerCase().trim();
    return (catalog || []).filter(t =>
      (lang === 'all' || t.language === lang) &&
      (restricted || isOpenlyLicensed(t)) &&
      (!needle || `${t.name} ${t.englishName} ${t.shortName} ${t.id} ${t.languageEnglishName}`.toLowerCase().includes(needle))
    ).sort((a, b) => b.numberOfBooks - a.numberOfBooks || a.englishName.localeCompare(b.englishName));
  }, [catalog, q, lang, restricted]);

  const install = async (t: CatalogEntry) => {
    const meta: BibleVersion = { id: `ao-${t.id}`, name: `${t.shortName || t.id} - ${t.englishName || t.name}`, language: t.language, dir: t.textDirection, license: licenseLabel(t), source: 'ao' };
    setBusy({ id: t.id, p: 0, msg: 'Starting…' });
    try {
      const books = await downloadTranslation(t, (p, msg) => setBusy({ id: t.id, p, msg }));
      setBusy({ id: t.id, p: 0.9, msg: 'Saving to this device…' });
      await onInstall(meta, books);
      onToast(`${meta.name} is ready offline`);
    } catch (e: any) { onToast(e?.message || 'Download failed'); }
    finally { setBusy(null); }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Bible library" size="lg">
      <Text fontSize="sm" color="var(--text-color-muted)" mb={3}>
        {catalog ? `${catalog.length.toLocaleString()} translations in ${languages.length} languages.` : 'Loading catalogue…'} Downloads are saved on your device and work offline.
      </Text>
      <Flex gap={2} mb={2} direction={{ base: 'column', sm: 'row' }}>
        <input aria-label="Search translations" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or language…" style={field} />
        <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)} style={{ ...field, maxWidth: 220 }}>
          <option value="all">All languages</option>
          {languages.map(([code, l]) => <option key={code} value={code}>{l.name} ({l.n})</option>)}
        </select>
      </Flex>
      <Flex alignItems="center" gap={2} mb={3}>
        <input id="restricted" type="checkbox" checked={restricted} onChange={(e) => setRestricted(e.target.checked)} style={{ width: 18, height: 18, accentColor: 'var(--accent-color)' }} />
        <label htmlFor="restricted"><Text fontSize="xs" color="var(--text-color-muted)">Also show personal-use licences (non-commercial / no-derivatives). Fine for private reading — don't redistribute.</Text></label>
      </Flex>

      {error && <Box p={3} borderRadius="lg" border="1px solid" borderColor="var(--danger-color)"><Text fontSize="sm">{isOnline ? error : 'You are offline. Connect once to browse the library.'}</Text><Button size="sm" mt={2} onClick={load}>Retry</Button></Box>}
      {!catalog && !error && <Text className="animate-pulse" color="var(--text-color-muted)">Loading…</Text>}

      <Box css={{ '> * + *': { marginTop: '0.5rem' } }}>
        {list.slice(0, shown).map(t => {
          const id = `ao-${t.id}`; const have = installedIds.has(id); const mine = busy?.id === t.id;
          return (
            <Flex key={t.id} p={3} borderRadius="xl" border="1px solid" borderColor="var(--border-color)" gap={3} alignItems="center" justify="space-between">
              <Box minW={0}>
                <Text fontWeight="semibold" noOfLines={2} dir={t.textDirection}>{t.name}</Text>
                <Text fontSize="xs" color="var(--text-color-muted)">{t.languageEnglishName || t.language} • {t.numberOfBooks >= 66 ? 'Full Bible' : t.numberOfBooks === 27 ? 'New Testament' : `${t.numberOfBooks} books`} • {licenseLabel(t)}{t.textDirection === 'rtl' ? ' • right-to-left' : ''}</Text>
                {mine && <Box mt={2} h="5px" borderRadius="full" bg="var(--border-color)" overflow="hidden"><Box h="full" w={`${(busy!.p) * 100}%`} bg="var(--accent-color)" transition="width .3s" /></Box>}
              </Box>
              {have ? <Text fontSize="sm" color="var(--success-color)" flexShrink={0}>Installed ✓</Text> : (
                <Button size="sm" flexShrink={0} bg="var(--accent-color)" color="var(--accent-text-color)" borderRadius="full" isLoading={mine} isDisabled={!isOnline || (!!busy && !mine)} onClick={() => install(t)}>Download</Button>
              )}
            </Flex>
          );
        })}
      </Box>
      {catalog && list.length === 0 && <Text color="var(--text-color-muted)">No translations match. Try another language or enable personal-use licences.</Text>}
      {list.length > shown && <Flex justify="center" mt={3}><Button size="sm" variant="ghost" onClick={() => setShown(s => s + PAGE)}>Show more ({list.length - shown})</Button></Flex>}
      <Text fontSize="xs" color="var(--text-color-muted)" mt={4}>Texts are served by the Free Use Bible API (bible.helloao.org, AO Lab). Each translation keeps its own licence — attribution is shown here and in Settings → Bible.</Text>
    </Modal>
  );
};

export default LibraryModal;
