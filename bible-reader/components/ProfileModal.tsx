import { useDialog } from '../hooks/useDialog';
import React, { useMemo, useRef, useState, useEffect } from 'react';
import html2canvas from 'html2canvas';
import { Box, Flex, Text, Button, Grid, VStack } from '@chakra-ui/react';
import Icon from './Icon';
import { BibleReaderStats, FavoriteVerse, Bookmark, ReadingGoal, JournalEntry, ChapterProgress, Highlight } from '../types';
import { exportUserData } from '../utils/userData';
import { getLevelInfo, BADGES } from '../utils/gamification';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  stats: BibleReaderStats;
  favorites: FavoriteVerse[];
  onNavigate: (fav: FavoriteVerse) => void;
  onRemoveFavorite: (fav: FavoriteVerse) => void;
  bookmarks: Bookmark[];
  onBookmarkNavigate: (bookmark: Bookmark) => void;
  onRemoveBookmark: (bookmark: Omit<Bookmark, 'createdAt'>) => void;
  readingGoal: ReadingGoal | undefined;
  goalProgress: {
    current: number;
    target: number;
    unit: 'verses' | 'chapters';
    percentage: number;
  };
  journalEntries: JournalEntry[];
  onOpenJournalEntry: (entry: JournalEntry | null) => void;
  highlights: Highlight[];
  onHighlightNavigate: (highlight: Highlight) => void;
  onRemoveHighlight: (verseRef: Omit<Highlight, 'color' | 'createdAt' | 'text'>) => void;
}

const StatCard: React.FC<{ value: string | number, label: string, colorVar: string, delay?: string }> = ({ value, label, colorVar, delay = '0s' }) => (
    <Flex direction="column" alignItems="center" justify="center" p={4} borderRadius="xl" bg="var(--surface-color)" border="1px solid var(--border-color)" h={24} boxShadow="sm" style={{ animation: `pop-in 0.4s ${delay} ease-out backwards` }}>
        <Text fontSize="2xl" fontWeight="bold" color={`var(${colorVar})`}>{value}</Text>
        <Text fontSize="xs" fontWeight="bold" textTransform="uppercase" letterSpacing="wider" color="var(--text-color-muted)" mt={1}>{label}</Text>
    </Flex>
);

const TabButton: React.FC<{active: boolean, onClick: () => void, children: React.ReactNode}> = ({ active, onClick, children }) => (
    <Button 
        onClick={onClick} 
        flex={1} 
        variant={active ? "solid" : "ghost"}
        bg={active ? "var(--accent-color)" : "transparent"}
        color={active ? "var(--accent-text-color)" : "var(--text-color-muted)"}
        _hover={!active ? { bg: "rgba(var(--accent-color-rgb), 0.1)" } : {}}
        size="sm"
        textTransform="uppercase"
        letterSpacing="wider"
        fontWeight="bold"
    >
        {children}
    </Button>
);

const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, stats, favorites, onNavigate, onRemoveFavorite, bookmarks, onBookmarkNavigate, onRemoveBookmark, readingGoal, goalProgress, journalEntries, onOpenJournalEntry, highlights, onHighlightNavigate, onRemoveHighlight }) => {
  useDialog(isOpen, onClose);
  const [isLoading, setIsLoading] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'profile' | 'journal' | 'saved'>('profile');

  const levelInfo = useMemo(() => getLevelInfo(stats.xp), [stats.xp]);

  const calculatedStats = useMemo(() => {
    let totalVersesRead = 0;
    let chaptersCompleted = 0;

    for (const versionId in stats.progress) {
      for (const bookName in stats.progress[versionId]) {
        const bookProgress = stats.progress[versionId][bookName];
        for (const chapterNum in bookProgress) {
          const chapterData = bookProgress[chapterNum];
          if (typeof chapterData === 'object' && chapterData !== null) {
            totalVersesRead += (chapterData as ChapterProgress).highest;
            if ((chapterData as ChapterProgress).completed) {
              chaptersCompleted++;
            }
          } else if (typeof chapterData === 'number') {
            totalVersesRead += chapterData;
          }
        }
      }
    }
    return { totalVersesRead, chaptersCompleted };
  }, [stats]);
  
  const handleExportCard = async () => {
    if (!cardRef.current) return;
    setIsLoading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
          backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--bg-color').trim() || '#ffffff',
          scale: 2
      });
      const image = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = image;
      link.download = 'bible-reader-profile.png';
      link.click();
    } catch (e) {
      console.error("Failed to export card", e);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <Box data-dialog role="dialog" aria-modal="true" aria-label="Profile" position="fixed" inset={0} zIndex={50} display="flex" alignItems="center" justifyContent="center" p={4} className="animate-fade-in">
      <Box position="fixed" inset={0} bg="blackAlpha.600" backdropFilter="blur(4px)" onClick={onClose} />
      <Flex position="relative" direction="column" w="full" maxW="2xl" maxH="90vh" bg="var(--bg-color)" borderRadius="2xl" boxShadow="2xl" overflow="hidden" className="animate-scale-in">
        
        {/* Header */}
        <Flex flexShrink={0} p={4} borderBottom="1px solid var(--border-color)" alignItems="center" justify="space-between" bg="var(--surface-color)">
           <Flex alignItems="center" gap={3}>
               <Flex w={10} h={10} borderRadius="full" bg="var(--accent-color)" alignItems="center" justify="center" color="var(--accent-text-color)" fontWeight="bold" fontSize="lg">
                   {levelInfo.current.level}
               </Flex>
               <Box>
                   <Text fontSize="lg" fontWeight="bold" lineHeight="none">{levelInfo.current.title}</Text>
                   <Text fontSize="xs" color="var(--text-color-muted)">{stats.xp.toLocaleString()} XP</Text>
               </Box>
           </Flex>
           <Box as="button" onClick={onClose} p={2} borderRadius="full" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}>
            <Icon name="close" style={{width:'24px', height:'24px'}} />
          </Box>
        </Flex>

        {/* Tabs */}
        <Flex p={2} gap={2} bg="var(--bg-color)" borderBottom="1px solid var(--border-color)">
            <TabButton active={activeTab === 'profile'} onClick={() => setActiveTab('profile')}>Profile</TabButton>
            <TabButton active={activeTab === 'journal'} onClick={() => setActiveTab('journal')}>Journal</TabButton>
            <TabButton active={activeTab === 'saved'} onClick={() => setActiveTab('saved')}>Saved</TabButton>
        </Flex>
        
        <Box flexGrow={1} overflowY="auto" p={4} className="custom-scrollbar">
            {activeTab === 'profile' && (
                <VStack gap={6} align="stretch" ref={cardRef}>
                    {/* Level Progress */}
                    <Box bg="var(--surface-color)" p={4} borderRadius="xl" border="1px solid var(--border-color)">
                        <Flex justify="space-between" fontSize="sm" fontWeight="bold" mb={2}>
                            <Text>Progress to Lvl {levelInfo.current.level + 1}</Text>
                            <Text>{Math.round(levelInfo.progress)}%</Text>
                        </Flex>
                        <Box w="full" h={3} bg="var(--border-color)" borderRadius="full" overflow="hidden">
                            <Box h="full" bgGradient="linear(to-r, var(--accent-color), var(--accent-color-light))" className="animate-shimmer" transition="width 1s ease-out" w={`${levelInfo.progress}%`}></Box>
                        </Box>
                        <Text fontSize="xs" textAlign="right" mt={1} color="var(--text-color-muted)">{levelInfo.next ? `${levelInfo.next.xpThreshold - stats.xp} XP to go` : 'Max Level Reached'}</Text>
                    </Box>

                    {/* Stats Grid */}
                    <Grid templateColumns={{base: "repeat(2, 1fr)", sm: "repeat(4, 1fr)"}} gap={3}>
                        <StatCard value={stats.currentStreak} label="Streak" colorVar="--accent-color" delay="0s" />
                        <StatCard value={calculatedStats.totalVersesRead} label="Verses" colorVar="--success-color" delay="0.1s" />
                        <StatCard value={calculatedStats.chaptersCompleted} label="Chapters" colorVar="--info-color" delay="0.2s" />
                        <StatCard value={stats.badges.length} label="Badges" colorVar="--warning-color" delay="0.3s" />
                    </Grid>

                    {/* Goal */}
                    {readingGoal && (
                        <Flex bg="var(--surface-color)" p={4} borderRadius="xl" border="1px solid var(--border-color)" alignItems="center" gap={4}>
                             <Box position="relative" w={16} h={16} flexShrink={0}>
                                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                                    <path style={{color:'var(--border-color)'}} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                                    <path style={{color:'var(--success-color)'}} strokeDasharray={`${goalProgress.percentage}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                                </svg>
                                <Flex position="absolute" inset={0} alignItems="center" justify="center" fontSize="xs" fontWeight="bold">{goalProgress.percentage}%</Flex>
                             </Box>
                             <Box>
                                 <Text fontWeight="bold">Daily Goal</Text>
                                 <Text fontSize="sm" color="var(--text-color-muted)">{goalProgress.current} / {goalProgress.target} {goalProgress.unit}</Text>
                             </Box>
                        </Flex>
                    )}

                    {/* Badges */}
                    <Box>
                        <Text fontWeight="bold" mb={3} textTransform="uppercase" letterSpacing="wider" fontSize="sm" color="var(--text-color-muted)">Achievements</Text>
                        <Grid templateColumns={{base: "repeat(4, 1fr)", sm: "repeat(5, 1fr)"}} gap={3}>
                            {BADGES.map(badge => {
                                const isUnlocked = stats.badges.includes(badge.id);
                                return (
                                    <Flex key={badge.id} direction="column" alignItems="center" justify="center" p={2} borderRadius="xl" border="1px solid" transition="all 0.2s" className={isUnlocked ? 'badge-unlocked' : 'badge-locked'} bg={isUnlocked ? 'rgba(var(--accent-color-rgb), 0.1)' : 'blackAlpha.50'} borderColor={isUnlocked ? 'rgba(var(--accent-color-rgb), 0.3)' : 'transparent'} title={badge.description}>
                                        <Text fontSize="2xl" mb={1}>{badge.icon}</Text>
                                        <Text fontSize="9px" fontWeight="bold" lineHeight="tight" textAlign="center">{badge.name}</Text>
                                    </Flex>
                                );
                            })}
                        </Grid>
                    </Box>

                    <Flex gap={4} pt={4}>
                        <Button flex={1} py={6} variant="outline" colorScheme="orange" color="var(--accent-color)" borderColor="var(--accent-color)" onClick={handleExportCard} disabled={isLoading}>
                            {isLoading ? 'Generating...' : 'Share Stats'}
                        </Button>
                        <Button flex={1} py={6} variant="outline" borderColor="var(--border-color)" onClick={exportUserData}>
                            Export Data
                        </Button>
                    </Flex>
                </VStack>
            )}

            {activeTab === 'journal' && (
                 <VStack gap={3} align="stretch">
                     <Button onClick={() => onOpenJournalEntry(null)} w="full" p={8} variant="outline" borderStyle="dashed" borderColor="var(--border-color)" color="var(--text-color-muted)">
                        + Write New Entry
                    </Button>
                    {journalEntries.length === 0 ? (
                        <Text textAlign="center" py={10} opacity={0.5}>No journal entries yet.</Text>
                    ) : (
                        journalEntries.map(entry => (
                            <Box key={entry.id} onClick={() => onOpenJournalEntry(entry)} p={4} borderRadius="xl" bg="var(--surface-color)" border="1px solid var(--border-color)" _hover={{ borderColor: 'var(--accent-color)' }} cursor="pointer" transition="all 0.2s" boxShadow="sm">
                                <Text fontWeight="bold" noOfLines={1}>{entry.title || 'Untitled'}</Text>
                                <Text fontSize="sm" color="var(--text-color-muted)" noOfLines={2} mt={1}>{entry.content}</Text>
                                <Text fontSize="xs" color="var(--accent-color)" mt={2} textAlign="right">{new Date(entry.createdAt).toLocaleDateString()}</Text>
                            </Box>
                        ))
                    )}
                 </VStack>
            )}

            {activeTab === 'saved' && (
                <VStack gap={6} align="stretch">
                    <Box>
                        <Text fontWeight="bold" mb={3} fontSize="sm" textTransform="uppercase" letterSpacing="wider">Favorites</Text>
                         {favorites.length === 0 ? <Text fontSize="sm" opacity={0.5}>No favorites.</Text> : (
                             <VStack gap={2} align="stretch">
                                 {favorites.map((fav, i) => (
                                     <Flex key={i} justify="space-between" alignItems="center" p={3} borderRadius="lg" bg="var(--surface-color)" border="1px solid var(--border-color)">
                                         <Box fontSize="sm">
                                             <Text fontWeight="bold">{fav.book} {fav.chapter}:{fav.verse}</Text>
                                             <Text fontSize="xs" opacity={0.7} noOfLines={1} maxW="200px">{fav.text}</Text>
                                         </Box>
                                         <Flex gap={2}>
                                             <Box as="button" onClick={() => onNavigate(fav)}><Icon name="chevron-right" style={{width:'16px', height:'16px'}} /></Box>
                                             <Box as="button" onClick={() => onRemoveFavorite(fav)} color="red.500"><Icon name="close" style={{width:'16px', height:'16px'}} /></Box>
                                         </Flex>
                                     </Flex>
                                 ))}
                             </VStack>
                         )}
                    </Box>
                     <Box>
                        <Text fontWeight="bold" mb={3} fontSize="sm" textTransform="uppercase" letterSpacing="wider">Highlights</Text>
                         {highlights.length === 0 ? <Text fontSize="sm" opacity={0.5}>No highlights.</Text> : (
                             <VStack gap={2} align="stretch">
                                 {highlights.map((h, i) => (
                                     <Flex key={i} justify="space-between" alignItems="center" p={3} borderRadius="lg" bg="var(--surface-color)" border="1px solid var(--border-color)">
                                         <Flex gap={3} alignItems="center">
                                             <Box w={3} h={3} borderRadius="full" bg={h.color}></Box>
                                             <Box fontSize="sm">
                                                <Text fontWeight="bold">{h.book} {h.chapter}:{h.verse}</Text>
                                             </Box>
                                         </Flex>
                                         <Flex gap={2}>
                                             <Box as="button" onClick={() => onHighlightNavigate(h)}><Icon name="chevron-right" style={{width:'16px', height:'16px'}} /></Box>
                                             <Box as="button" onClick={() => onRemoveHighlight(h)} color="red.500"><Icon name="close" style={{width:'16px', height:'16px'}} /></Box>
                                         </Flex>
                                     </Flex>
                                 ))}
                             </VStack>
                         )}
                    </Box>
                </VStack>
            )}
        </Box>
      </Flex>
    </Box>
  );
};

export default ProfileModal;