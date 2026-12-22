import React, { useEffect, useMemo, useState } from 'react';
import { Box, Flex, Text, Button } from '@chakra-ui/react';
import Modal from './Modal';
import { useStudy, notesToMarkdown } from '../hooks/useStudy';
import { VerseNote } from '../types';
import { blankOut, dueCards, similarity } from '../utils/srs';

export type StudyTab = 'notes' | 'memorize' | 'prayer';
export interface NoteDraft { book: string; chapter: number; verse: number; versionId: string; verseText: string; }

interface Props {
  isOpen: boolean;
  onClose: () => void;
  study: ReturnType<typeof useStudy>;
  tab: StudyTab;
  onTab: (t: StudyTab) => void;
  draft: NoteDraft | null;
  onClearDraft: () => void;
  onNavigate: (book: string, chapter: number, verse: number) => void;
  onToast: (msg: string) => void;
}

const field: React.CSSProperties = { width: '100%', padding: '10px 12px', background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: 8, color: 'var(--text-color)', fontSize: 15 };
const Pill: React.FC<{ on: boolean; onClick: () => void; children: React.ReactNode }> = ({ on, onClick, children }) => (
  <Box as="button" onClick={onClick} aria-pressed={on} px={3} py={1} fontSize="sm" borderRadius="full" border="1px solid" borderColor={on ? 'var(--accent-color)' : 'var(--border-color)'} bg={on ? 'var(--accent-color)' : 'transparent'} color={on ? 'var(--accent-text-color)' : 'inherit'}>{children}</Box>
);

const NoteEditor: React.FC<{ draft: NoteDraft | VerseNote; onSave: (note: string, tags: string[]) => void; onCancel: () => void }> = ({ draft, onSave, onCancel }) => {
  const [note, setNote] = useState((draft as VerseNote).note || '');
  const [tags, setTags] = useState(((draft as VerseNote).tags || []).join(', '));
  return (
    <Box p={3} borderRadius="xl" border="1px solid" borderColor="var(--accent-color)" mb={4}>
      <Text fontWeight="bold" color="var(--accent-color)">{draft.book} {draft.chapter}:{draft.verse}</Text>
      <Text fontFamily="serif" fontSize="sm" mb={2}>{draft.verseText}</Text>
      <textarea data-autofocus aria-label="Note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What stands out to you?" style={{ ...field, resize: 'vertical' }} />
      <input aria-label="Tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags, comma separated (e.g. faith, hope)" style={{ ...field, marginTop: 8 }} />
      <Flex gap={2} mt={3}>
        <Button size="sm" bg="var(--accent-color)" color="var(--accent-text-color)" isDisabled={!note.trim()} onClick={() => onSave(note.trim(), tags.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean))}>Save note</Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </Flex>
    </Box>
  );
};

const NotesTab: React.FC<Props> = ({ study, draft, onClearDraft, onNavigate, onClose, onToast }) => {
  const [editing, setEditing] = useState<VerseNote | null>(null);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const allTags = useMemo(() => Array.from(new Set(study.notes.flatMap(n => n.tags))).sort(), [study.notes]);
  const shown = study.notes.filter(n => (!tag || n.tags.includes(tag)) && (!q || (n.note + n.verseText + n.book).toLowerCase().includes(q.toLowerCase())));
  const active = draft || editing;

  const exportMd = () => {
    const blob = new Blob([notesToMarkdown(study.notes)], { type: 'text/markdown' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'bible-notes.md'; a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <Box>
      {active && <NoteEditor draft={active} onCancel={() => { setEditing(null); onClearDraft(); }}
        onSave={(note, tags) => { study.saveNote({ ...(editing ? { id: editing.id } : {}), book: active.book, chapter: active.chapter, verse: active.verse, versionId: active.versionId, verseText: active.verseText, note, tags }); setEditing(null); onClearDraft(); onToast('Note saved'); }} />}
      {study.notes.length === 0 && !active && <Text color="var(--text-color-muted)">No notes yet. Long-press a verse and choose “Add note”.</Text>}
      {study.notes.length > 0 && (
        <>
          <input aria-label="Search notes" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes…" style={{ ...field, marginBottom: 8 }} />
          {allTags.length > 0 && <Flex gap={2} wrap="wrap" mb={3}>{allTags.map(t => <Pill key={t} on={tag === t} onClick={() => setTag(tag === t ? null : t)}>#{t}</Pill>)}</Flex>}
          <Box css={{ '> * + *': { marginTop: '0.5rem' } }}>
            {shown.map(n => (
              <Box key={n.id} p={3} borderRadius="xl" border="1px solid" borderColor="var(--border-color)">
                <Flex justify="space-between" alignItems="baseline">
                  <Box as="button" textAlign="left" fontWeight="bold" color="var(--accent-color)" onClick={() => { onNavigate(n.book, n.chapter, n.verse); onClose(); }}>{n.book} {n.chapter}:{n.verse}</Box>
                  <Text fontSize="xs" color="var(--text-color-muted)">{new Date(n.updatedAt).toLocaleDateString()}</Text>
                </Flex>
                <Text fontFamily="serif" fontSize="sm" opacity={0.8} noOfLines={2}>{n.verseText}</Text>
                <Text mt={1} whiteSpace="pre-wrap">{n.note}</Text>
                {n.tags.length > 0 && <Text fontSize="xs" color="var(--accent-color)" mt={1}>{n.tags.map(t => `#${t}`).join(' ')}</Text>}
                <Flex gap={1} mt={1}>
                  <Button size="xs" variant="ghost" onClick={() => setEditing(n)}>Edit</Button>
                  <Button size="xs" variant="ghost" color="var(--danger-color)" onClick={() => window.confirm('Delete this note?') && study.deleteNote(n.id)}>Delete</Button>
                </Flex>
              </Box>
            ))}
          </Box>
          <Button mt={4} size="sm" variant="outline" borderColor="var(--border-color)" onClick={exportMd}>Export notes (Markdown)</Button>
        </>
      )}
    </Box>
  );
};

const MemorizeTab: React.FC<Props> = ({ study, onNavigate, onClose }) => {
  const due = useMemo(() => dueCards(study.cards), [study.cards]);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<{ score: number; ok: boolean } | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const card = due[0];
  useEffect(() => { setTyped(''); setResult(null); }, [card?.id]);

  if (reviewing && card) {
    return (
      <Box>
        <Text fontSize="sm" color="var(--text-color-muted)">{due.length} due • box {card.box + 1}/6</Text>
        <Text fontWeight="bold" color="var(--accent-color)" mt={2}>{card.book} {card.chapter}:{card.verse}</Text>
        {!result && card.box > 0 && <Text fontFamily="serif" my={2}>{blankOut(card.text, card.box)}</Text>}
        {!result ? (
          <>
            <textarea data-autofocus aria-label="Type the verse from memory" rows={4} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type the verse from memory…" style={{ ...field, marginTop: 8 }} />
            <Flex gap={2} mt={3}>
              <Button size="sm" bg="var(--accent-color)" color="var(--accent-text-color)" onClick={() => { const s = similarity(typed, card.text); setResult({ score: s, ok: s >= 0.8 }); }}>Check</Button>
              <Button size="sm" variant="ghost" onClick={() => setResult({ score: 0, ok: false })}>Show answer</Button>
            </Flex>
          </>
        ) : (
          <>
            <Text fontFamily="serif" my={2} p={3} borderRadius="lg" bg="rgba(var(--accent-color-rgb), 0.08)">{card.text}</Text>
            <Text color={result.ok ? 'var(--success-color)' : 'var(--danger-color)'} fontWeight="bold">{result.ok ? `Great! ${Math.round(result.score * 100)}% match` : `Keep practising${typed ? ` — ${Math.round(result.score * 100)}% match` : ''}`}</Text>
            <Flex gap={2} mt={3}>
              <Button size="sm" bg="var(--accent-color)" color="var(--accent-text-color)" onClick={() => study.review(card.id, result.ok)}>{result.ok ? 'Next' : 'Try again later'}</Button>
              {!result.ok && typed && <Button size="sm" variant="ghost" onClick={() => study.review(card.id, true)}>I actually knew it</Button>}
            </Flex>
          </>
        )}
        <Button mt={4} size="xs" variant="ghost" onClick={() => setReviewing(false)}>End session</Button>
      </Box>
    );
  }

  return (
    <Box>
      {study.cards.length === 0 ? <Text color="var(--text-color-muted)">Long-press a verse and choose “Memorize” to build your deck. Cards come back on a spaced schedule (1, 3, 7, 16, 35 days).</Text> : (
        <>
          <Flex alignItems="center" justify="space-between" mb={3}>
            <Text>{due.length > 0 ? `${due.length} verse${due.length > 1 ? 's' : ''} due today` : 'All caught up 🎉'}</Text>
            <Button size="sm" bg="var(--accent-color)" color="var(--accent-text-color)" isDisabled={!due.length} onClick={() => setReviewing(true)}>Start review</Button>
          </Flex>
          <Box css={{ '> * + *': { marginTop: '0.5rem' } }}>
            {study.cards.map(c => (
              <Flex key={c.id} p={3} borderRadius="lg" border="1px solid" borderColor="var(--border-color)" alignItems="center" justify="space-between" gap={2}>
                <Box minW={0}>
                  <Box as="button" fontWeight="semibold" color="var(--accent-color)" onClick={() => { onNavigate(c.book, c.chapter, c.verse); onClose(); }}>{c.book} {c.chapter}:{c.verse}</Box>
                  <Text fontSize="xs" color="var(--text-color-muted)">Box {c.box + 1}/6 • {c.due <= Date.now() ? 'due now' : `next ${new Date(c.due).toLocaleDateString()}`}</Text>
                </Box>
                <Button size="xs" variant="ghost" color="var(--danger-color)" onClick={() => study.deleteCard(c.id)}>Remove</Button>
              </Flex>
            ))}
          </Box>
        </>
      )}
    </Box>
  );
};

const PrayerTab: React.FC<Props> = ({ study }) => {
  const [title, setTitle] = useState(''); const [details, setDetails] = useState('');
  const [showAnswered, setShowAnswered] = useState(false);
  const list = study.prayers.filter(p => !!p.answeredAt === showAnswered);
  return (
    <Box>
      <Box p={3} borderRadius="xl" border="1px solid" borderColor="var(--border-color)" mb={4}>
        <input aria-label="Prayer request" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a prayer request…" style={field} />
        {title && <textarea aria-label="Details" rows={2} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="Details (optional)" style={{ ...field, marginTop: 8 }} />}
        <Button mt={2} size="sm" bg="var(--accent-color)" color="var(--accent-text-color)" isDisabled={!title.trim()} onClick={() => { study.addPrayer(title.trim(), details.trim()); setTitle(''); setDetails(''); }}>Add</Button>
      </Box>
      <Flex gap={2} mb={3}><Pill on={!showAnswered} onClick={() => setShowAnswered(false)}>Praying ({study.prayers.filter(p => !p.answeredAt).length})</Pill><Pill on={showAnswered} onClick={() => setShowAnswered(true)}>Answered ({study.prayers.filter(p => p.answeredAt).length})</Pill></Flex>
      {list.length === 0 && <Text color="var(--text-color-muted)">{showAnswered ? 'No answered prayers yet.' : 'Nothing here yet.'}</Text>}
      <Box css={{ '> * + *': { marginTop: '0.5rem' } }}>
        {list.map(p => (
          <Box key={p.id} p={3} borderRadius="lg" border="1px solid" borderColor="var(--border-color)">
            <Text fontWeight="semibold">{p.title}</Text>
            {p.details && <Text fontSize="sm" whiteSpace="pre-wrap">{p.details}</Text>}
            <Text fontSize="xs" color="var(--text-color-muted)">{p.answeredAt ? `Answered ${new Date(p.answeredAt).toLocaleDateString()}` : `Since ${new Date(p.createdAt).toLocaleDateString()} (${Math.max(0, Math.floor((Date.now() - p.createdAt) / 86400000))} days)`}</Text>
            {p.answerNote && <Text fontSize="sm" mt={1} color="var(--success-color)">{p.answerNote}</Text>}
            <Flex gap={1} mt={1}>
              {p.answeredAt
                ? <Button size="xs" variant="ghost" onClick={() => study.updatePrayer(p.id, { answeredAt: undefined })}>Reopen</Button>
                : <Button size="xs" variant="ghost" onClick={() => { const n = window.prompt('How did God answer? (optional)') ; if (n !== null) study.updatePrayer(p.id, { answeredAt: Date.now(), answerNote: n || undefined }); }}>Mark answered</Button>}
              <Button size="xs" variant="ghost" color="var(--danger-color)" onClick={() => window.confirm('Delete this prayer?') && study.deletePrayer(p.id)}>Delete</Button>
            </Flex>
          </Box>
        ))}
      </Box>
    </Box>
  );
};

const StudyModal: React.FC<Props> = (props) => {
  const tabs: { id: StudyTab; label: string }[] = [{ id: 'notes', label: `Notes (${props.study.notes.length})` }, { id: 'memorize', label: `Memorize (${dueCards(props.study.cards).length} due)` }, { id: 'prayer', label: 'Prayer' }];
  return (
    <Modal isOpen={props.isOpen} onClose={props.onClose} title="Study" size="lg" flush>
      <Flex role="tablist" px={4} gap={1} overflowX="auto" className="no-scrollbar" borderBottom="1px solid" borderColor="var(--border-color)" position="sticky" top={0} zIndex={1} bg="var(--surface-color)">
        {tabs.map(t => (
          <Box as="button" key={t.id} role="tab" aria-selected={props.tab === t.id} onClick={() => props.onTab(t.id)} px={3} py={3} minH="44px" fontSize="sm" whiteSpace="nowrap" fontWeight={props.tab === t.id ? 'bold' : 'medium'}
            color={props.tab === t.id ? 'var(--accent-color)' : 'var(--text-color-muted)'} borderBottom="2px solid" borderColor={props.tab === t.id ? 'var(--accent-color)' : 'transparent'}>{t.label}</Box>
        ))}
      </Flex>
      <Box p={5} role="tabpanel">
        {props.tab === 'notes' && <NotesTab {...props} />}
        {props.tab === 'memorize' && <MemorizeTab {...props} />}
        {props.tab === 'prayer' && <PrayerTab {...props} />}
      </Box>
    </Modal>
  );
};

export default StudyModal;
