import { useDialog } from '../hooks/useDialog';
import React, { useState, useEffect, useRef } from 'react';
import { Box, Flex, Text, Button, Grid } from '@chakra-ui/react';
import { BibleBook, Book, Chapter } from '../types';
import Icon from './Icon';

interface VersePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  books: BibleBook[];
  currentBook: BibleBook | null;
  currentChapter: number;
  onNavigate: (bookName: string, chapter: number, verse: number) => void;
  versionId: string;
  getBookContent: (bookName: string) => Promise<Book | null>;
  mode: 'navigate' | 'journal';
}

const PickerColumn: React.FC<{title: string, children: React.ReactNode}> = ({ title, children }) => (
    <Flex flex={1} direction="column" bg="rgba(0,0,0,0.1)" borderRadius="lg" overflow="hidden">
        <Text textAlign="center" fontWeight="bold" p={2} bg="rgba(0,0,0,0.1)" flexShrink={0}>{title}</Text>
        <Box overflowY="auto" p={2}>
            {children}
        </Box>
    </Flex>
);

const PickerButton: React.FC<{onClick: () => void, isActive: boolean, children: React.ReactNode, refProp?: React.Ref<HTMLButtonElement>}> = ({onClick, isActive, children, refProp}) => (
    <Box 
        as="button"
        ref={refProp} 
        onClick={onClick} 
        w="full"
        textAlign="center"
        p={2}
        borderRadius="md"
        transition="colors 0.2s"
        bg={isActive ? 'var(--accent-color)' : 'transparent'}
        color={isActive ? 'white' : 'inherit'}
        _hover={!isActive ? { bg: 'rgba(var(--accent-color-rgb), 0.1)' } : {}}
    >
        {children}
    </Box>
);


const VersePickerModal: React.FC<VersePickerModalProps> = ({ isOpen, onClose, books, currentBook, currentChapter, onNavigate, versionId, getBookContent, mode }) => {
  useDialog(isOpen, onClose);
    const [selectedBook, setSelectedBook] = useState<BibleBook | null>(currentBook);
    const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
    const [bookContent, setBookContent] = useState<Book | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    
    const activeBookRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (isOpen) {
            setSelectedBook(currentBook);
            setSelectedChapter(null);
            setBookContent(null);
            setTimeout(() => {
              activeBookRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
            }, 100);
        }
    }, [isOpen, currentBook]);

    useEffect(() => {
        if (selectedBook) {
            const fetchContent = async () => {
                setIsLoading(true);
                const content = await getBookContent(selectedBook.name);
                setBookContent(content);
                if (content && currentBook && selectedBook.name === currentBook.name) {
                    const chapterData = content.chapters.find(c => c.chapter === currentChapter);
                    setSelectedChapter(chapterData || null);
                } else {
                    setSelectedChapter(null);
                }
                setIsLoading(false);
            };
            fetchContent();
        }
    }, [selectedBook, versionId, currentBook, currentChapter, getBookContent]);

    const handleSelectVerse = (verse: number) => {
        if (selectedBook && selectedChapter) {
            onNavigate(selectedBook.name, selectedChapter.chapter, verse);
        }
    };
    
    return (
        <Box data-dialog role="dialog" aria-modal="true" aria-label="Verse picker" position="fixed" inset={0} zIndex={50} display="flex" alignItems="center" justifyContent="center" p={4} transition="opacity 0.3s" opacity={isOpen ? 1 : 0} pointerEvents={isOpen ? 'auto' : 'none'} onClick={onClose}>
            <Box position="fixed" inset={0} bg="blackAlpha.600" backdropFilter="blur(4px)" />
            <Flex direction="column" gap={4} w="full" maxW="2xl" h="full" maxH="70vh" p={4} borderRadius="xl" className="glass-effect" color="var(--text-color)" transform={isOpen ? 'scale(1)' : 'scale(0.95)'} transition="all 0.3s" onClick={e => e.stopPropagation()}>
                <Flex flexShrink={0} alignItems="center" justify="space-between">
                     <Text fontSize="xl" fontWeight="bold">{mode === 'navigate' ? 'Go to Verse' : 'Add Verse Reference'}</Text>
                     <Box as="button" onClick={onClose} p={2} borderRadius="full" mr={-2} mt={-2} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)', transform: 'scale(1.1)' }} transition="all 0.2s">
                        <Icon name="close" style={{width:'24px', height:'24px'}} />
                    </Box>
                </Flex>
                <Flex flexGrow={1} gap={{base: 2, md: 4}} overflow="hidden">
                    {/* Books */}
                    <PickerColumn title="Book">
                        <Box css={{ '> * + *': { marginTop: '0.25rem' } }}>
                            {books.map(book => <PickerButton key={book.name} onClick={() => setSelectedBook(book)} isActive={selectedBook?.name === book.name} refProp={selectedBook?.name === book.name ? activeBookRef : null}>{book.name}</PickerButton>)}
                        </Box>
                    </PickerColumn>
                    
                    {/* Chapters */}
                    <PickerColumn title="Chapter">
                         {isLoading && <Text textAlign="center" fontSize="sm" p={4} className="animate-pulse">Loading...</Text>}
                         {!isLoading && bookContent && (
                            <Grid templateColumns="repeat(auto-fill, minmax(40px, 1fr))" gap={2}>
                                {bookContent.chapters.map(chap => (
                                     <Box as="button" key={chap.chapter} onClick={() => setSelectedChapter(chap)} aspectRatio="1" display="flex" alignItems="center" justifyContent="center" borderRadius="md" transition="colors 0.2s" bg={selectedChapter?.chapter === chap.chapter ? 'var(--accent-color)' : 'rgba(var(--accent-color-rgb), 0.05)'} color={selectedChapter?.chapter === chap.chapter ? 'white' : 'inherit'} _hover={selectedChapter?.chapter !== chap.chapter ? { bg: 'rgba(var(--accent-color-rgb), 0.1)' } : {}}>
                                        {chap.chapter}
                                    </Box>
                                ))}
                            </Grid>
                         )}
                    </PickerColumn>

                    {/* Verses */}
                    <PickerColumn title="Verse">
                        {selectedChapter && (
                             <Grid templateColumns="repeat(auto-fill, minmax(40px, 1fr))" gap={2}>
                                {selectedChapter.verses.map(v => (
                                     <Box as="button" key={v.verse} onClick={() => handleSelectVerse(v.verse)} aspectRatio="1" display="flex" alignItems="center" justifyContent="center" borderRadius="md" transition="colors 0.2s" bg="rgba(var(--accent-color-rgb), 0.05)" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}>
                                        {v.verse}
                                    </Box>
                                ))}
                            </Grid>
                        )}
                    </PickerColumn>
                </Flex>
            </Flex>
        </Box>
    );
};

export default VersePickerModal;