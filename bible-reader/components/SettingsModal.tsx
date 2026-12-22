import React, { useRef, useState } from 'react';
import { Box, Flex, Text, Button, Slider, SliderTrack, SliderFilledTrack, SliderThumb } from '@chakra-ui/react';
import { Theme, Font, BibleVersion, ReadingGoal, NotificationSettings, ReaderSettings } from '../types';
import { availableThemes } from '../themes';
import { fontCategories } from '../fonts';
import { StorageStatus } from '../hooks/useBibleData';
import { exportUserData } from '../utils/userData';
import { createEncryptedBackup, restoreEncryptedBackup } from '../utils/secureBackup';
import { ReadingPrefs } from '../hooks/useReadingPrefs';
import { NeuralStatus } from '../utils/neuralEngine';
import { piperEngine } from '../utils/piperEngine';
import Modal from './Modal';
import { COMMENTARIES, downloadCommentary, downloadStrongsPack, isOfflineReady } from '../utils/commentary';
import NeuralVoicePanel from './NeuralVoicePanel';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  availableVoices: SpeechSynthesisVoice[];
  selectedVoice?: string;
  onVoiceChange: (voiceName: string) => void;
  currentTheme: Theme;
  onThemeChange: (theme: Theme) => void;
  canInstallPWA: boolean;
  onInstallPWA: () => void;
  currentFont: Font;
  onFontChange: (font: Font) => void;
  onImportData: (file: File) => void;
  availableVersions: BibleVersion[];
  selectedVersionId: string;
  onVersionChange: (versionId: string) => void;
  readingGoal: ReadingGoal | undefined;
  onGoalChange: (goal: ReadingGoal | undefined) => void;
  storageStatus: StorageStatus;
  downloadVersion: (versionId: string) => void;
  removeVersion: (versionId: string) => void;
  onOpenLibrary: () => void;
  notificationSettings: NotificationSettings;
  onUpdateNotifications: (settings: NotificationSettings) => void;
  onRequestNotificationPermission: () => Promise<boolean>;
  ttsSettings: ReaderSettings;
  updateTtsSetting: (key: keyof ReaderSettings, value: any) => void;
  neuralState: { status: NeuralStatus; progress: number; error?: string };
  onDownloadNeural: (key: string) => void;
  onRemoveNeural: (key: string) => void;
  isOnline: boolean;
  readingPrefs: ReadingPrefs;
  onReadingPrefs: (patch: Partial<ReadingPrefs>) => void;
  onRestored: () => void;
}

type Tab = 'reading' | 'audio' | 'bible' | 'goals' | 'data';
const TABS: { id: Tab; label: string }[] = [
  { id: 'reading', label: 'Reading' }, { id: 'audio', label: 'Audio' }, { id: 'bible', label: 'Bible' },
  { id: 'goals', label: 'Goals' }, { id: 'data', label: 'Data' },
];

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <Box mb={6}>
    <Text fontSize="xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="var(--text-color-muted)" mb={2}>{title}</Text>
    {children}
  </Box>
);

const selectStyle: React.CSSProperties = {
  width: '100%', padding: '10px 12px', backgroundColor: 'var(--bg-color)', border: '1px solid var(--border-color)',
  borderRadius: 8, color: 'var(--text-color)', fontSize: 14,
};

const SettingsModal: React.FC<SettingsModalProps> = (p) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<Tab>('reading');
  const encRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [res, setRes] = useState<Record<string, number | 'done'>>({});
  const nameOf = (id: string) => id[0].toUpperCase() + id.slice(1);

  return (
    <Modal isOpen={p.isOpen} onClose={p.onClose} title="Settings" size="lg" flush>
      <Flex role="tablist" aria-label="Settings sections" px={4} gap={1} overflowX="auto" className="no-scrollbar" borderBottom="1px solid" borderColor="var(--border-color)" position="sticky" top={0} zIndex={1} bg="var(--surface-color)">
        {TABS.map(t => (
          <Box as="button" key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} px={3} py={3} fontSize="sm" fontWeight={tab === t.id ? 'bold' : 'medium'}
            color={tab === t.id ? 'var(--accent-color)' : 'var(--text-color-muted)'} borderBottom="2px solid" borderColor={tab === t.id ? 'var(--accent-color)' : 'transparent'} whiteSpace="nowrap" minH="44px">
            {t.label}
          </Box>
        ))}
      </Flex>

      <Box p={5} role="tabpanel">
        {tab === 'reading' && (
          <>
            <Box mb={6} p={4} borderRadius="xl" border="1px solid" borderColor="var(--border-color)" bg="var(--bg-color)">
              <Text fontFamily={p.currentFont.family} fontSize={`${p.fontSize}px`} lineHeight="1.7">
                <Text as="sup" fontSize="0.6em" color="var(--accent-color)" mr={1} fontWeight="bold">1</Text>
                In the beginning God created the heaven and the earth.
              </Text>
            </Box>
            <Section title="Text size">
              <Flex alignItems="center" gap={4}>
                <Text fontSize="sm" fontFamily="serif">A</Text>
                <Slider min={14} max={36} step={1} value={p.fontSize} onChange={p.onFontSizeChange} flex={1} aria-label="Font size">
                  <SliderTrack bg="var(--border-color)"><SliderFilledTrack bg="var(--accent-color)" /></SliderTrack>
                  <SliderThumb boxSize={5} />
                </Slider>
                <Text fontSize="2xl" fontFamily="serif">A</Text>
              </Flex>
            </Section>
            <Section title="Typeface">
              <select aria-label="Typeface" style={selectStyle} value={p.currentFont.name} onChange={(e) => {
                const f = Object.values(fontCategories).flat().find(x => x.name === e.target.value);
                if (f) p.onFontChange(f);
              }}>
                {Object.entries(fontCategories).map(([cat, fonts]) => (
                  <optgroup key={cat} label={nameOf(cat)}>{fonts.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}</optgroup>
                ))}
              </select>
            </Section>
            <Section title="Layout">
              <Text fontSize="sm" mb={1}>Line spacing</Text>
              <Slider min={1.3} max={2.4} step={0.1} value={p.readingPrefs.lineHeight} onChange={(v) => p.onReadingPrefs({ lineHeight: v })} aria-label="Line spacing">
                <SliderTrack bg="var(--border-color)"><SliderFilledTrack bg="var(--accent-color)" /></SliderTrack><SliderThumb boxSize={5} />
              </Slider>
              <Text fontSize="sm" mt={3} mb={1}>Text width</Text>
              <Flex gap={2}>
                {(['narrow', 'medium', 'wide'] as const).map(w => (
                  <Box as="button" key={w} flex={1} py={2} borderRadius="lg" border="1px solid" fontSize="sm" aria-pressed={p.readingPrefs.width === w}
                    borderColor={p.readingPrefs.width === w ? 'var(--accent-color)' : 'var(--border-color)'} bg={p.readingPrefs.width === w ? 'var(--accent-color)' : 'transparent'} color={p.readingPrefs.width === w ? 'var(--accent-text-color)' : 'inherit'}
                    onClick={() => p.onReadingPrefs({ width: w })}>{nameOf(w)}</Box>
                ))}
              </Flex>
              <Flex alignItems="center" justify="space-between" mt={4}>
                <Text fontSize="sm">Justify text</Text>
                <input type="checkbox" aria-label="Justify text" checked={p.readingPrefs.justify} onChange={(e) => p.onReadingPrefs({ justify: e.target.checked })} style={{ width: 22, height: 22, accentColor: 'var(--accent-color)' }} />
              </Flex>
              <Flex alignItems="center" justify="space-between" mt={3}>
                <Box><Text fontSize="sm">Strong's numbers</Text><Text fontSize="xs" color="var(--text-color-muted)">Tap underlined words when reading “KJV+” (pick it in the Bible tab)</Text></Box>
                <input type="checkbox" aria-label="Strong's numbers" checked={p.readingPrefs.strongs} onChange={(e) => p.onReadingPrefs({ strongs: e.target.checked })} style={{ width: 22, height: 22, accentColor: 'var(--accent-color)' }} />
              </Flex>
              <Flex alignItems="center" justify="space-between" mt={3}>
                <Box><Text fontSize="sm">Words of Jesus in red</Text><Text fontSize="xs" color="var(--text-color-muted)">Available in the World English Bible (WEB)</Text></Box>
                <input type="checkbox" aria-label="Words of Jesus in red" checked={p.readingPrefs.redLetter} onChange={(e) => p.onReadingPrefs({ redLetter: e.target.checked })} style={{ width: 22, height: 22, accentColor: 'var(--accent-color)' }} />
              </Flex>
            </Section>
            <Section title="Theme">
              {(['light', 'dark'] as const).map(base => (
                <Box key={base} mb={3}>
                  <Text fontSize="xs" color="var(--text-color-muted)" mb={2}>{base === 'light' ? 'Light' : 'Dark'}</Text>
                  <Box display="grid" gridTemplateColumns="repeat(auto-fill, minmax(84px, 1fr))" gap={3}>
                    {availableThemes.filter(t => t.base === base).map(theme => {
                      const active = p.currentTheme.id === theme.id;
                      return (
                        <Box as="button" key={theme.id} onClick={() => p.onThemeChange(theme)} aria-label={`${theme.name} theme`} aria-pressed={active} textAlign="center">
                          <Box h="56px" borderRadius="lg" border="2px solid" borderColor={active ? 'var(--accent-color)' : 'var(--border-color)'} position="relative" overflow="hidden"
                            style={{ background: theme.colors['--bg-gradient'] !== 'none' ? `${theme.colors['--bg-gradient']}, ${theme.colors['--bg-color']}` : theme.colors['--bg-color'] }}>
                            <Text fontFamily="serif" fontWeight="bold" fontSize="lg" position="absolute" left={2} top={1} style={{ color: theme.colors['--text-color'] }}>Aa</Text>
                            <Box position="absolute" right={2} bottom={2} w={4} h={4} borderRadius="full" style={{ background: theme.colors['--accent-color'] }} />
                          </Box>
                          <Text fontSize="xs" mt={1} color={active ? 'var(--accent-color)' : 'var(--text-color-muted)'} fontWeight={active ? 'bold' : 'normal'}>{theme.name}</Text>
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
              ))}
            </Section>
          </>
        )}

        {tab === 'audio' && (
          <>
            <Section title="Read-aloud voice">
              <NeuralVoicePanel settings={p.ttsSettings} updateSetting={p.updateTtsSetting} neuralState={p.neuralState}
                onDownload={p.onDownloadNeural} onRemove={p.onRemoveNeural} isOnline={p.isOnline} />
            </Section>
            <Section title="Playback">
              <Flex alignItems="center" justify="space-between">
                <Box><Text fontSize="sm">Continue to next chapter</Text><Text fontSize="xs" color="var(--text-color-muted)">Keep reading aloud when a chapter ends</Text></Box>
                <input type="checkbox" aria-label="Continue to next chapter" checked={p.ttsSettings.autoAdvance !== false} style={{ width: 22, height: 22, accentColor: 'var(--accent-color)' }}
                  onChange={(e) => p.updateTtsSetting('autoAdvance', e.target.checked)} />
              </Flex>
            </Section>
            {(p.ttsSettings.engine || 'system') === 'system' && (
              <Section title="Device voice">
                <select aria-label="Device voice" style={selectStyle} value={p.selectedVoice || ''} onChange={(e) => p.onVoiceChange(e.target.value)}>
                  {p.availableVoices.length === 0 ? <option>Loading voices…</option> : p.availableVoices.map(v => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
                </select>
                <Text fontSize="xs" color="var(--text-color-muted)" mt={2}>Device voices vary by phone and may sound robotic offline. Choose “Natural” above for the best quality.</Text>
              </Section>
            )}
          </>
        )}

        {tab === 'bible' && (
          <Section title="Bible versions">
            <Button w="full" mb={3} bg="var(--accent-color)" color="var(--accent-text-color)" onClick={p.onOpenLibrary}>Browse 1,500+ translations</Button>
            <Box css={{ '> * + *': { marginTop: '0.5rem' } }}>
              {p.availableVersions.map(v => {
                const sel = v.id === p.selectedVersionId;
                const have = p.storageStatus.versions[v.id]?.processed;
                return (
                  <Flex key={v.id} alignItems="center" justify="space-between" p={3} borderRadius="lg" border="1px solid" borderColor={sel ? 'var(--accent-color)' : 'var(--border-color)'} bg={sel ? 'rgba(var(--accent-color-rgb), 0.08)' : 'transparent'}>
                    <Box>
                      <Text fontSize="sm" fontWeight="semibold">{v.name}</Text>
                      <Text fontSize="xs" color="var(--text-color-muted)">{have ? 'Available offline' : 'Not downloaded'}{v.license ? ` • ${v.license}` : ''}{v.language && v.language !== 'eng' ? ` • ${v.language}` : ''}</Text>
                    </Box>
                    {have ? (
                      <Flex gap={1} alignItems="center">
                        {v.source === 'ao' && !sel && <Button size="sm" variant="ghost" color="var(--danger-color)" onClick={() => window.confirm(`Remove ${v.name} from this device?`) && p.removeVersion(v.id)}>Remove</Button>}
                        <Button size="sm" onClick={() => p.onVersionChange(v.id)} isDisabled={sel} bg="var(--accent-color)" color="var(--accent-text-color)" borderRadius="full">{sel ? 'Reading' : 'Read'}</Button>
                      </Flex>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => p.downloadVersion(v.id)} isDisabled={!p.isOnline} borderColor="var(--accent-color)" color="var(--accent-color)" borderRadius="full">Download</Button>
                    )}
                  </Flex>
                );
              })}
            </Box>
          </Section>
        )}

        {tab === 'goals' && (
          <>
            <Section title="Reading goal">
              <Flex gap={2} mb={3}>
                {(['daily', 'weekly'] as const).map(t => (
                  <Box as="button" key={t} flex={1} py={2} borderRadius="lg" border="1px solid" fontSize="sm"
                    borderColor={p.readingGoal?.type === t ? 'var(--accent-color)' : 'var(--border-color)'}
                    bg={p.readingGoal?.type === t ? 'var(--accent-color)' : 'transparent'} color={p.readingGoal?.type === t ? 'var(--accent-text-color)' : 'inherit'}
                    onClick={() => p.onGoalChange({ type: t, unit: p.readingGoal?.unit || 'chapters', target: p.readingGoal?.target || 3 })}>
                    {t === 'daily' ? 'Daily' : 'Weekly'}
                  </Box>
                ))}
              </Flex>
              {p.readingGoal && (
                <Flex gap={2} alignItems="center">
                  <input type="number" min={1} max={200} aria-label="Goal target" value={p.readingGoal.target}
                    onChange={(e) => p.onGoalChange({ ...p.readingGoal!, target: Math.max(1, Number(e.target.value) || 1) })}
                    style={{ ...selectStyle, width: 90 }} />
                  <select aria-label="Goal unit" style={selectStyle} value={p.readingGoal.unit} onChange={(e) => p.onGoalChange({ ...p.readingGoal!, unit: e.target.value as 'verses' | 'chapters' })}>
                    <option value="chapters">chapters</option><option value="verses">verses</option>
                  </select>
                  <Button size="sm" variant="ghost" onClick={() => p.onGoalChange(undefined)}>Clear</Button>
                </Flex>
              )}
            </Section>
            <Section title="Daily reminder">
              <Flex alignItems="center" justify="space-between" mb={2}>
                <Text fontSize="sm">Remind me to read</Text>
                <input type="checkbox" aria-label="Daily reminder" checked={p.notificationSettings.dailyReminder} style={{ width: 22, height: 22, accentColor: 'var(--accent-color)' }}
                  onChange={async (e) => {
                    if (e.target.checked && !(await p.onRequestNotificationPermission())) return;
                    p.onUpdateNotifications({ ...p.notificationSettings, dailyReminder: e.target.checked });
                  }} />
              </Flex>
              {p.notificationSettings.dailyReminder && (
                <input type="time" aria-label="Reminder time" value={p.notificationSettings.dailyReminderTime} style={{ ...selectStyle, width: 'auto' }}
                  onChange={(e) => p.onUpdateNotifications({ ...p.notificationSettings, dailyReminderTime: e.target.value })} />
              )}
            </Section>
          </>
        )}

        {tab === 'data' && (
          <>
            <Section title="Your data">
              <Text fontSize="xs" color="var(--text-color-muted)" mb={3}>Everything is stored on this device. Back it up or move it to another device.</Text>
              <input type="file" ref={fileInputRef} onChange={(e) => e.target.files?.[0] && p.onImportData(e.target.files[0])} accept=".json" style={{ display: 'none' }} />
              <Flex gap={2}>
                <Button flex={1} size="sm" variant="outline" borderColor="var(--border-color)" onClick={() => exportUserData()}>Export backup</Button>
                <Button flex={1} size="sm" variant="outline" borderColor="var(--border-color)" onClick={() => fileInputRef.current?.click()}>Import backup</Button>
              </Flex>
            </Section>
            <Section title="Encrypted backup">
              <Text fontSize="xs" color="var(--text-color-muted)" mb={3}>Protect everything (notes, prayers, progress, settings) with a passphrase. Store the file anywhere — only you can open it.</Text>
              <input type="file" ref={encRef} accept=".json" style={{ display: 'none' }} onChange={async (e) => {
                const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
                const pass = window.prompt('Passphrase for this backup:'); if (!pass) return;
                try { await restoreEncryptedBackup(await f.text(), pass); setMsg('Restored. Reloading…'); setTimeout(p.onRestored, 600); } catch (err: any) { setMsg(err.message || 'Restore failed'); }
              }} />
              <Flex gap={2}>
                <Button flex={1} size="sm" variant="outline" borderColor="var(--border-color)" onClick={async () => {
                  const pass = window.prompt('Choose a passphrase (you will need it to restore):'); if (!pass) return;
                  if (pass.length < 8) { setMsg('Use at least 8 characters'); return; }
                  const blob = await createEncryptedBackup(pass);
                  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'bible-reader-backup.encrypted.json'; a.click(); URL.revokeObjectURL(a.href); setMsg('Encrypted backup saved');
                }}>Create backup</Button>
                <Button flex={1} size="sm" variant="outline" borderColor="var(--border-color)" onClick={() => encRef.current?.click()}>Restore backup</Button>
              </Flex>
              {msg && <Text fontSize="xs" mt={2} role="status" color="var(--accent-color)">{msg}</Text>}
            </Section>
            <Section title="Study resources for offline use">
              <Text fontSize="xs" color="var(--text-color-muted)" mb={3}>Native apps include these already. On the web, download once to use them without internet.</Text>
              {[
                { key: 'strongs', label: "Strong's numbers & dictionary", mb: 15, run: (cb: (x: number) => void) => downloadStrongsPack(cb) },
                ...COMMENTARIES.map(c => ({ key: `commentary:${c.id}`, label: c.short + ' commentary', mb: c.approxMB, run: (cb: (x: number) => void) => downloadCommentary(c, cb) })),
              ].map(r => (
                <Flex key={r.key} alignItems="center" justify="space-between" py={2} borderBottom="1px solid" borderColor="var(--border-color)" gap={2}>
                  <Box><Text fontSize="sm">{r.label}</Text><Text fontSize="xs" color="var(--text-color-muted)">~{r.mb} MB</Text></Box>
                  {res[r.key] === 'done' || isOfflineReady(r.key) ? <Text fontSize="sm" color="var(--success-color)">Ready ✓</Text>
                    : typeof res[r.key] === 'number' ? <Text fontSize="sm">{Math.round((res[r.key] as number) * 100)}%</Text>
                    : <Button size="sm" variant="outline" borderColor="var(--accent-color)" color="var(--accent-color)" isDisabled={!p.isOnline} onClick={async () => { setRes(x => ({ ...x, [r.key]: 0 })); try { await r.run(v => setRes(x => ({ ...x, [r.key]: v }))); setRes(x => ({ ...x, [r.key]: 'done' })); } catch { setRes(x => { const { [r.key]: _drop, ...rest } = x; return rest; }); setMsg('Download failed — check your connection'); } }}>Download</Button>}
                </Flex>
              ))}
            </Section>
            <Section title="Offline status">
              <Text fontSize="sm">{p.isOnline ? 'Online' : 'Offline'} • Bible text &amp; app work without internet{piperEngine.hasAnyVoice() ? ' • Natural voice ready' : ''}</Text>
            </Section>
            {p.canInstallPWA && <Button onClick={p.onInstallPWA} w="full" bg="var(--accent-color)" color="var(--accent-text-color)">Install app</Button>}
          </>
        )}
      </Box>
    </Modal>
  );
};

export default SettingsModal;
