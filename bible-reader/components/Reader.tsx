import { createPortal } from 'react-dom';
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Box, Flex, Text, Button } from '@chakra-ui/react';
import { ChapterContent, Verse, ReadingProgress, FavoriteVerse, Bookmark, VerseReference, ChapterProgress, Highlight, VerseOfTheDay as VerseOfTheDayType } from '../types';
import Icon from './Icon';
import VerseOfTheDay from './VerseOfTheDay';
import { analyzeChapter } from '../utils/offlineAI';
import { loadRedLetter, redRanges, splitRed } from '../utils/redLetter';
import { loadShard, splitTagged, VerseTag } from '../utils/strongs';
import { BOOKS } from '../utils/bibleText';

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  verse: Verse | null;
}

const highlightColors = [
    'rgba(254, 240, 138, 0.4)', // yellow
    'rgba(167, 243, 208, 0.4)', // green
    'rgba(191, 219, 254, 0.4)', // blue
    'rgba(251, 207, 232, 0.4)', // pink
    'rgba(221, 214, 254, 0.4)'  // purple
];


interface ReaderProps {
  content: ChapterContent;
  fontSize: number;
  onPrev: () => void;
  onNext: () => void;
  onVerseSelect: (verseNumber: number) => void;
  currentlySpeakingVerse: number | null;
  onShare: (message: string) => void;
  highlightVerse: number | null;
  onHighlightComplete: () => void;
  progress?: ReadingProgress;
  markVerseAsRead: (verseNumber: number) => void;
  onMarkChapterAsRead: () => void;
  isFocusMode: boolean;
  isFavorite: (verse: Omit<FavoriteVerse, 'text'>) => boolean;
  addFavorite: (verse: FavoriteVerse) => void;
  removeFavorite: (verse: FavoriteVerse) => void;
  isBookmarked: (bookmark: Omit<Bookmark, 'createdAt'>) => boolean;
  addBookmark: (bookmark: Omit<Bookmark, 'createdAt'>) => void;
  removeBookmark: (bookmark: Omit<Bookmark, 'createdAt'>) => void;
  versionId: string;
  totalChapters: number;
  onChapterSelect: (chapter: number) => void;
  onStartJournalFromVerse: (verseRef: VerseReference, verseText: string) => void;
  addHighlight: (highlight: Omit<Highlight, 'createdAt'>) => void;
  removeHighlight: (verseRef: Omit<Highlight, 'color' | 'createdAt' | 'text'>) => void;
  getHighlightColor: (verseRef: Omit<Highlight, 'color' | 'createdAt' | 'text'>) => string | null;
  verseOfTheDay: VerseOfTheDayType | null;
  vodLoading: boolean;
  onShareVerseOfTheDay: (verse: VerseOfTheDayType) => void;
  onOpenCrossRefs: (verse: Verse) => void;
  onOpenCompare: (verse: Verse) => void;
  onAddNote: (verse: Verse) => void;
  onMemorize: (verse: Verse) => void;
  onImageCard: (verse: Verse) => void;
  redLetter?: boolean;
  strongsOn?: boolean;
  onStrongs: (nums: string[]) => void;
  onWordStudy: (verse: Verse) => void;
  onCommentary: (verse: Verse) => void;
}

const VerseItem: React.FC<{
  verse: Verse;
  fontSize: number;
  isSpeaking: boolean;
  isHighlighted: boolean;
  onVerseNumberClick: (verseNumber: number) => void;
  onVerseTextClick: (event: React.MouseEvent, verse: Verse) => void;
  isRead: boolean;
  isFocusMode: boolean;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  highlightColor: string | null;
  ranges?: [number, number][];
  tags?: VerseTag[];
  onStrongs?: (nums: string[]) => void;
}> = ({ verse, fontSize, isSpeaking, isHighlighted, onVerseNumberClick, onVerseTextClick, isRead, isFocusMode, isFavorite, onToggleFavorite, highlightColor, ranges, tags, onStrongs }) => {
  const verseRef = useRef<HTMLDivElement>(null);
  const isFocused = isSpeaking || isHighlighted;

  useEffect(() => {
    if (isFocused && verseRef.current) {
        const blockPos = isSpeaking ? 'center' : 'nearest';
        verseRef.current.scrollIntoView({ behavior: 'smooth', block: blockPos });
    }
  }, [isFocused, isSpeaking]);

  const handleVerseNumberClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onVerseNumberClick(verse.verse);
  };
  
  const handleVerseTextClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onVerseTextClick(e, verse);
  };

  const handleFavoriteClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleFavorite();
  }

  // Styles computed manually to match the desired look
  const containerStyle: React.CSSProperties = {
      display: 'flex',
      gap: '16px',
      alignItems: 'flex-start',
      transition: 'all 0.7s ease-in-out',
      position: 'relative',
      padding: isFocusMode && isFocused ? '16px' : '8px 4px',
      borderRadius: '8px',
      borderLeft: isSpeaking || (isFocusMode && isFocused) ? '4px solid var(--accent-color)' : '2px solid transparent',
      backgroundColor: isSpeaking || (isFocusMode && isFocused) ? 'rgba(var(--accent-color-rgb), 0.1)' : 'transparent',
      opacity: isFocusMode && !isFocused ? 0.2 : 1,
      filter: isFocusMode && !isFocused ? 'blur(1px) grayscale(100%)' : 'none',
      transform: isFocusMode && !isFocused ? 'scale(0.95)' : 'scale(1)',
      marginBottom: isFocusMode && isFocused ? '24px' : '0',
      zIndex: isFocusMode && isFocused ? 10 : 'auto',
      boxShadow: isFocusMode && isFocused ? '0 10px 15px -3px rgba(0,0,0,0.1)' : 'none',
  };
  
  if (isHighlighted && !isFocusMode) {
      containerStyle.backgroundColor = 'var(--highlight-bg-color)';
      containerStyle.boxShadow = '0 0 0 2px var(--highlight-color)';
  }
  
  const textStyle: React.CSSProperties = { 
    fontSize: `${fontSize}px`, 
    lineHeight: 'var(--reader-line-height, 1.8)' as any,
    textAlign: 'var(--reader-text-align, left)' as any,
    flex: 1,
    margin: 0,
    wordBreak: 'break-word',
    cursor: 'pointer',
    fontFamily: 'var(--reader-font)',
    transition: 'all 0.3s',
    backgroundColor: highlightColor || 'transparent',
    padding: highlightColor ? '8px' : '4px',
    borderRadius: highlightColor ? '8px' : '4px',
  };

  return (
    <div
      ref={verseRef}
      id={`verse-${verse.verse}`}
      data-verse-number={verse.verse}
      style={containerStyle}
      className="verse-container"
    >
      <div style={{flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '32px', paddingTop: '8px'}}>
        <span
          style={{
              fontFamily: 'sans-serif', 
              fontSize: '12px', 
              fontWeight: 'bold', 
              userSelect: 'none', 
              cursor: 'pointer',
              color: isSpeaking ? 'var(--accent-color)' : 'var(--text-color-muted)'
          }}
          onClick={handleVerseNumberClick}
        >
          {verse.verse}
        </span>
         <div style={{height: '24px', display: 'flex', alignItems: 'center', marginTop: '4px', opacity: isFocusMode && !isFocused ? 0 : 1, transition: 'opacity 0.3s'}}>
            <button onClick={handleFavoriteClick} aria-label={isFavorite ? `Remove verse ${verse.verse} from favorites` : `Favorite verse ${verse.verse}`} aria-pressed={isFavorite} style={{color: isFavorite ? 'var(--favorite-color)' : 'var(--text-color-muted)', border: 'none', background: 'none', padding: '6px', margin: '-6px'}}>
                <Icon name="star" style={{width:'12px', height:'12px', fill: isFavorite ? 'currentColor' : 'none' }} />
            </button>
            {isRead && (
                <Box ml="4px" opacity={0.7} color="var(--success-color)">
                   <Icon name="check" style={{width:'12px', height:'12px'}} />
                </Box>
            )}
        </div>
      </div>
      <p 
        style={textStyle}
        tabIndex={0}
        role="button"
        aria-label={`Verse ${verse.verse}: ${verse.text}`}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleVerseTextClick(e as any); } }}
        onClick={handleVerseTextClick}
        onContextMenu={(e) => handleVerseTextClick(e)}
      >
        {tags && tags.length && onStrongs ? splitTagged(verse.text, tags).map((p, i) => p.nums
          ? <span key={i} className="strongs-word" role="button" tabIndex={0} aria-label={`${p.text}: Strong's ${p.nums.join(', ')}`} onClick={(e) => { e.stopPropagation(); onStrongs(p.nums!); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onStrongs(p.nums!); } }}>{p.text}</span>
          : <React.Fragment key={i}>{p.text}</React.Fragment>)
          : ranges && ranges.length ? splitRed(verse.text, ranges).map(([t, red], i) => red ? <span key={i} className="red-letter">{t}</span> : <React.Fragment key={i}>{t}</React.Fragment>) : verse.text}
      </p>
    </div>
  );
};

const MemoizedVerseItem = React.memo(VerseItem);

const Reader: React.FC<ReaderProps> = ({ content, fontSize, onPrev, onNext, onVerseSelect, currentlySpeakingVerse, onShare, highlightVerse, onHighlightComplete, progress, markVerseAsRead, onMarkChapterAsRead, isFocusMode, isFavorite, addFavorite, removeFavorite, isBookmarked, addBookmark, removeBookmark, versionId, totalChapters, onChapterSelect, onStartJournalFromVerse, addHighlight, removeHighlight, getHighlightColor, verseOfTheDay, vodLoading, onShareVerseOfTheDay, onOpenCrossRefs, onOpenCompare, onAddNote, onMemorize, onImageCard, redLetter, strongsOn, onStrongs, onWordStudy, onCommentary }) => {
  const [tagData, setTagData] = useState<Record<string, VerseTag[]>>({});
  useEffect(() => {
    setTagData({});
    if (versionId !== 'kjvs' || !strongsOn) return;
    const bi = BOOKS.indexOf(content.book); if (bi < 0) return;
    let cancelled = false; loadShard(bi).then(d => { if (!cancelled) setTagData(d); }).catch(() => {});
    return () => { cancelled = true; };
  }, [versionId, strongsOn, content.book]);
  const [redData, setRedData] = useState<Awaited<ReturnType<typeof loadRedLetter>>>({});
  useEffect(() => { if (redLetter && versionId === 'web') loadRedLetter().then(setRedData); }, [redLetter, versionId]);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0, verse: null });
  const [touchStart, setTouchStart] = useState<{ x: number, y: number } | null>(null);
  const [isChapterSelectorOpen, setIsChapterSelectorOpen] = useState(false);
  const readerRef = useRef<HTMLElement>(null);
  const [showChapterComplete, setShowChapterComplete] = useState(false);

  const insights = useMemo(() => analyzeChapter(content), [content]);

  const isVerseRead = useCallback((verseNumber: number, progressData: number | ChapterProgress | undefined, chapterVerseCount: number): boolean => {
    if (typeof progressData === 'object' && progressData !== null) {
      if (progressData.completed) return true;
      return verseNumber <= progressData.highest;
    }
    if (typeof progressData === 'number') {
      return verseNumber <= progressData;
    }
    return false;
  }, []);

  useEffect(() => {
    if (!readerRef.current) return;
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const verseNum = (entry.target as HTMLElement).dataset.verseNumber;
                if (verseNum) markVerseAsRead(Number(verseNum));
            }
        });
    }, { threshold: 0.8 });

    const verseElements = readerRef.current.querySelectorAll('[data-verse-number]');
    verseElements.forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [content, markVerseAsRead]);

  useEffect(() => {
    if (highlightVerse) {
      const timer = setTimeout(() => onHighlightComplete(), 3000);
      return () => clearTimeout(timer);
    }
  }, [highlightVerse, onHighlightComplete]);

  const handleShareVerse = async (verse: Verse, book: string, chapter: number) => {
    const shareText = `${book} ${chapter}:${verse.verse} - "${verse.text}" via Bible Reader`;
    if (navigator.share) {
        try { await navigator.share({ title: `${book} ${chapter}:${verse.verse}`, text: shareText, url: window.location.href }); } catch (e) { console.log(e); }
    } else {
        navigator.clipboard.writeText(shareText);
        onShare('Verse copied to clipboard');
    }
    closeContextMenu();
  };

  const handleVerseTextClick = (event: React.MouseEvent, verse: Verse) => {
    event.preventDefault();
    setContextMenu({ visible: true, x: event.pageX, y: event.pageY, verse: verse });
  };
  
  const closeContextMenu = () => setContextMenu(prev => ({ ...prev, visible: false }));
  useEffect(() => {
    if (!contextMenu.visible) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setContextMenu(prev => ({ ...prev, visible: false })); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [contextMenu.visible]);
  
  useEffect(() => {
    const handleClickOutside = () => { closeContextMenu(); setIsChapterSelectorOpen(false); }
    window.addEventListener('click', handleClickOutside);
    window.addEventListener('scroll', handleClickOutside);
    return () => {
      window.removeEventListener('click', handleClickOutside);
      window.removeEventListener('scroll', handleClickOutside);
    };
  }, []);

  const chapterProgressData = progress?.[content.book]?.[content.chapter];
  
  const isChapterCompleted = useMemo(() => {
    if (typeof chapterProgressData === 'object' && chapterProgressData !== null) return (chapterProgressData as ChapterProgress).completed;
    if (typeof chapterProgressData === 'number') return chapterProgressData >= content.verses.length;
    return false;
  }, [chapterProgressData, content.verses.length]);

  const handleMarkChapterComplete = () => {
      onMarkChapterAsRead();
      setShowChapterComplete(true);
      setTimeout(() => setShowChapterComplete(false), 3500);
  };

  const getVerseObject = (verse: Verse): FavoriteVerse => ({ versionId, book: content.book, chapter: content.chapter, verse: verse.verse, text: verse.text });
  const getBookmarkObject = (verse?: Verse): Omit<Bookmark, 'createdAt'> => ({ versionId, book: content.book, chapter: content.chapter, verse: verse?.verse });
  const getVerseRef = (verse: Verse): Omit<Highlight, 'color' | 'createdAt' | 'text'> => ({ versionId, book: content.book, chapter: content.chapter, verse: verse.verse });

  const handleTouchStart = (e: React.TouchEvent) => setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart) return;
    const deltaX = e.changedTouches[0].clientX - touchStart.x;
    const deltaY = e.changedTouches[0].clientY - touchStart.y;
    setTouchStart(null);
    if (Math.abs(deltaX) > Math.abs(deltaY) * 1.5 && Math.abs(deltaX) > 50) {
      deltaX > 0 ? onPrev() : onNext();
    }
  };
  
  const chapterBookmark = getBookmarkObject();
  const isChapterBookmarked = isBookmarked(chapterBookmark);

  const handleToggleChapterBookmark = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isChapterBookmarked) {
        removeBookmark(chapterBookmark);
        onShare('Chapter bookmark removed');
    } else {
        addBookmark(chapterBookmark);
        onShare('Chapter bookmarked');
    }
  };

  return (
    <Box 
      as="article"
      ref={readerRef}
      className="animate-fade-in"
      maxW="none"
      p={{base: 2, sm: 4}}
      pb="24px"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onContextMenu={(e) => e.preventDefault()}
    >
      {showChapterComplete && (
          <Box position="fixed" inset={0} zIndex={50} display="flex" alignItems="center" justifyContent="center" pointerEvents="none">
              {Array.from({ length: 20 }).map((_, i) => (
                 <Box 
                    key={i} 
                    className="confetti-piece"
                    borderRadius="sm"
                    style={{ 
                        left: `${Math.random() * 100}vw`, 
                        backgroundColor: ['#FFD700', '#FF4500', '#00BFFF', '#32CD32'][Math.floor(Math.random() * 4)],
                        animation: `confetti-fall ${1.5 + Math.random()}s ease-out forwards`
                    }}
                 />
              ))}
              <Box bg="var(--surface-color)" borderColor="var(--border-color)" borderWidth={1} boxShadow="2xl" borderRadius="2xl" p={8} className="animate-pop-in" textAlign="center">
                  <Text fontSize="6xl" mb={2} className="animate-bounce">🎉</Text>
                  <Text fontSize="3xl" fontWeight="black" letterSpacing="tight" mb={1} bgGradient="linear(to-r, var(--accent-color), var(--accent-color-light))" bgClip="text" color="transparent">Chapter Complete!</Text>
                  <Text color="var(--text-color-muted)" fontWeight="bold" fontSize="lg" mt={2}>+50 XP</Text>
              </Box>
          </Box>
      )}

      {verseOfTheDay && !isFocusMode && <VerseOfTheDay verse={verseOfTheDay} loading={vodLoading} onShare={onShareVerseOfTheDay} />}
      
      {!isFocusMode && (
          <Flex mb={8} p={4} borderRadius="xl" bg="rgba(var(--accent-color-rgb), 0.05)" border="1px solid" borderColor="var(--border-color)" direction={{base: 'column', sm: 'row'}} alignItems="center" justify="space-between" gap={4} fontSize="sm" color="var(--text-color-muted)" className="animate-slide-in-bottom">
              <Flex alignItems="center" gap={2}>
                  <Icon name="play" style={{width:'16px', height:'16px'}} />
                  <Text>{insights.readingTimeMinutes} min read</Text>
              </Flex>
              <Flex alignItems="center" gap={2}>
                  <Text>Mood:</Text>
                  <Box as="span" fontWeight="bold" px={2} py={0.5} borderRadius="full" fontSize="xs" bg={insights.sentiment === 'Joyful' ? 'yellow.100' : insights.sentiment === 'Somber' ? 'gray.200' : 'rgba(var(--accent-color-rgb), 0.2)'} color={insights.sentiment === 'Joyful' ? 'yellow.800' : insights.sentiment === 'Somber' ? 'gray.700' : 'var(--accent-color)'}>
                      {insights.sentiment}
                  </Box>
              </Flex>
              <Flex wrap="wrap" gap={1} justify="center">
                  {insights.keywords.map(k => (
                      <Box key={k} as="span" px={2} py={0.5} borderRadius="md" bg="var(--bg-color)" border="1px solid" borderColor="var(--border-color)" fontSize="xs" opacity={0.8}>{k}</Box>
                  ))}
              </Flex>
          </Flex>
      )}

      {typeof document !== 'undefined' && createPortal(<>
      {contextMenu.visible && <Box position="fixed" inset={0} zIndex={59} bg="blackAlpha.300" onClick={closeContextMenu} />}
      {contextMenu.visible && contextMenu.verse && (
        <Box role="menu" aria-label="Verse actions" position="fixed" zIndex={60} className="glass-effect modal-panel-in custom-scrollbar" borderRadius="2xl" boxShadow="2xl" display="flex" flexDirection="column" overflowY="auto" style={{ left: 0, right: 0, margin: '0 auto', bottom: 'calc(env(safe-area-inset-bottom) + 12px)', width: 'min(92vw, 380px)', maxHeight: 'min(70vh, 540px)' }}>
            <Flex justify="space-around" p={3} bg="rgba(var(--accent-color-rgb), 0.05)" borderBottom="1px solid" borderColor="var(--border-color)">
                {highlightColors.map(color => (
                    <Box as="button" key={color} onClick={() => { addHighlight({ ...getVerseRef(contextMenu.verse!), text: contextMenu.verse!.text, color }); closeContextMenu(); }} w="24px" h="24px" borderRadius="full" borderWidth={1} borderColor="whiteAlpha.400" transition="transform 0.2s" _hover={{ transform: 'scale(1.1)' }} bg={color} aria-label="Highlight" />
                ))}
            </Flex>
            <Flex direction="column" fontSize="sm">
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { removeHighlight(getVerseRef(contextMenu.verse!)); closeContextMenu(); }} borderRadius={0} py={3}>Remove Highlight</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { onVerseSelect(contextMenu.verse!.verse); closeContextMenu(); }} borderRadius={0} py={3} fontWeight="bold">Read from here</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { onStartJournalFromVerse(getVerseRef(contextMenu.verse!), contextMenu.verse!.text); closeContextMenu(); }} borderRadius={0} py={3}>Journal this</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { const obj = getVerseObject(contextMenu.verse!); isFavorite(obj) ? removeFavorite(obj) : addFavorite(obj); closeContextMenu(); }} borderRadius={0} py={3}>{isFavorite(getVerseObject(contextMenu.verse!)) ? 'Unfavorite' : 'Favorite'}</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { const obj = getBookmarkObject(contextMenu.verse!); isBookmarked(obj) ? removeBookmark(obj) : addBookmark(obj); closeContextMenu(); }} borderRadius={0} py={3}>{isBookmarked(getBookmarkObject(contextMenu.verse!)) ? 'Remove Bookmark' : 'Bookmark'}</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { onAddNote(contextMenu.verse!); closeContextMenu(); }} borderRadius={0} py={3}>Add note</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { onMemorize(contextMenu.verse!); closeContextMenu(); }} borderRadius={0} py={3}>Memorize</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { onImageCard(contextMenu.verse!); closeContextMenu(); }} borderRadius={0} py={3}>Share as image</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { onWordStudy(contextMenu.verse!); closeContextMenu(); }} borderRadius={0} py={3}>Word study (Strong's)</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { onCommentary(contextMenu.verse!); closeContextMenu(); }} borderRadius={0} py={3}>Commentary</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { onOpenCrossRefs(contextMenu.verse!); closeContextMenu(); }} borderRadius={0} py={3}>Cross-references</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { onOpenCompare(contextMenu.verse!); closeContextMenu(); }} borderRadius={0} py={3}>Compare versions</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => { const v = contextMenu.verse!; navigator.clipboard?.writeText(`${content.book} ${content.chapter}:${v.verse} — ${v.text}`); onShare('Verse copied'); closeContextMenu(); }} borderRadius={0} py={3}>Copy</Button>
                <Button variant="ghost" justifyContent="flex-start" onClick={() => handleShareVerse(contextMenu.verse!, content.book, content.chapter)} borderRadius={0} py={3}>Share</Button>
            </Flex>
        </Box>
      )}
      </>, document.body)}

      <Box position="relative" textAlign="center" mb={8} mt={2}>
        <Box as="button" onClick={(e: React.MouseEvent) => { e.stopPropagation(); setIsChapterSelectorOpen(!isChapterSelectorOpen); }} display="inline-flex" flexDirection="column" alignItems="center" gap={1} p={2} borderRadius="lg" transition="background 0.2s" _hover={{ bg: 'blackAlpha.50' }} role="group">
            <Text fontSize="xs" fontWeight="bold" letterSpacing="0.2em" color="var(--accent-color)" textTransform="uppercase" opacity={0.7} _groupHover={{ opacity: 1 }}>Chapter</Text>
            <Flex alignItems="center" gap={2}>
                <Text fontSize={{base: "4xl", sm: "5xl"}} fontWeight="black" letterSpacing="tight" color="var(--text-color)" fontFamily="serif">
                {content.chapter}
                </Text>
                <Box transform={isChapterSelectorOpen ? 'rotate(180deg)' : 'rotate(0deg)'} transition="transform 0.3s">
                    <Icon name="chevron-down" style={{width:'20px', height:'20px', color: 'var(--text-color-muted)' }} />
                </Box>
            </Flex>
        </Box>
        <Box as="button" onClick={handleToggleChapterBookmark} position="absolute" top="50%" right={2} transform="translateY(-50%)" p={3} borderRadius="full" transition="all 0.2s" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} color={isChapterBookmarked ? 'var(--accent-color)' : 'var(--text-color-muted)'} opacity={isChapterBookmarked ? 1 : 0.5}>
            <Icon name="bookmark" style={{width:'24px', height:'24px', fill: isChapterBookmarked ? 'currentColor' : 'none' }} />
        </Box>

        {isChapterSelectorOpen && (
            <Box onClick={(e: React.MouseEvent) => e.stopPropagation()} position="absolute" top="100%" left="50%" transform="translateX(-50%)" mt={4} w="80" maxW="90vw" p={4} bg="var(--surface-color)" borderColor="var(--border-color)" borderWidth={1} borderRadius="2xl" boxShadow="2xl" zIndex={20} className="animate-scale-in">
                <Box display="grid" gridTemplateColumns="repeat(5, 1fr)" gap={2} maxH="60" overflowY="auto" pr={1} className="custom-scrollbar">
                    {Array.from({ length: totalChapters }, (_, i) => i + 1).map((chapter) => (
                      <Box as="button" key={chapter} onClick={() => { onChapterSelect(chapter); setIsChapterSelectorOpen(false); }} aspectRatio="1" display="flex" alignItems="center" justifyContent="center" borderRadius="lg" fontSize="sm" fontWeight="bold" transition="all 0.2s" bg={content.chapter === chapter ? 'var(--accent-color)' : 'transparent'} color={content.chapter === chapter ? 'white' : 'var(--text-color)'} _hover={{ bg: 'var(--accent-color)', color: 'white' }}>
                        {chapter}
                      </Box>
                    ))}
                  </Box>
            </Box>
        )}
      </Box>

      <Flex direction="column" gap={4}>
        {content.verses.map((verse) => {
            const verseRef = getVerseRef(verse);
            return (
              <MemoizedVerseItem 
                key={verse.verse}
                verse={verse}
                fontSize={fontSize}
                isSpeaking={currentlySpeakingVerse === verse.verse}
                isHighlighted={highlightVerse === verse.verse}
                onVerseNumberClick={onVerseSelect}
                onVerseTextClick={handleVerseTextClick}
                isRead={isVerseRead(verse.verse, chapterProgressData, content.verses.length)}
                isFocusMode={isFocusMode}
                isFavorite={isFavorite(verseRef)}
                onToggleFavorite={() => isFavorite(verseRef) ? removeFavorite(getVerseObject(verse)) : addFavorite(getVerseObject(verse))}
                highlightColor={getHighlightColor(verseRef)}
                tags={versionId === 'kjvs' && strongsOn ? tagData[`${content.chapter}:${verse.verse}`] : undefined}
                onStrongs={onStrongs}
                ranges={redLetter && versionId === 'web' ? redRanges(redData, content.book, content.chapter, verse.verse) : undefined}
              />
            )
        })}
      </Flex>

      <Flex position="fixed" bottom="calc(var(--player-offset, 96px) + env(safe-area-inset-bottom))" left={4} right={4} justify="center" pointerEvents="none" zIndex={20}>
           <Flex alignItems="center" gap={3} pointerEvents="auto" boxShadow="2xl" borderRadius="full" p={1} bg="var(--surface-color)" borderColor="var(--border-color)" borderWidth={1} className="glass-effect" transform="auto" _hover={{ scale: 1.05 }} transition="transform 0.2s">
                <Box as="button" onClick={onPrev} w={12} h={12} display="flex" alignItems="center" justifyContent="center" borderRadius="full" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} color="var(--text-color-muted)">
                    <Icon name="chevron-left" style={{width:'24px', height:'24px'}} />
                </Box>
                
                {!isChapterCompleted ? (
                    <Box as="button" onClick={handleMarkChapterComplete} display="flex" alignItems="center" gap={2} px={6} py={3} bg="var(--success-color)" color="white" fontWeight="bold" borderRadius="full" boxShadow="lg" _hover={{ opacity: 0.9 }} _active={{ scale: 0.95 }}>
                        <Icon name="check" style={{width:'20px', height:'20px'}} />
                        <Text>Mark Complete</Text>
                    </Box>
                ) : (
                    <Flex px={6} py={3} alignItems="center" gap={2} color="var(--success-color)" fontWeight="bold" bg="rgba(var(--success-color-rgb), 0.1)" borderRadius="full" border="1px solid" borderColor="rgba(var(--success-color-rgb), 0.2)" cursor="default">
                         <Icon name="check" style={{width:'20px', height:'20px'}} />
                         <Text>Read</Text>
                    </Flex>
                )}

                <Box as="button" onClick={onNext} w={12} h={12} display="flex" alignItems="center" justifyContent="center" borderRadius="full" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} color="var(--text-color-muted)">
                    <Icon name="chevron-right" style={{width:'24px', height:'24px'}} />
                </Box>
           </Flex>
      </Flex>

    </Box>
  );
};

export default React.memo(Reader);