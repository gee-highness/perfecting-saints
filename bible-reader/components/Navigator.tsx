import { useDialog } from '../hooks/useDialog';
import React, { useState, useMemo, useEffect } from 'react';
import { Box, Flex, Text, Input, Grid } from '@chakra-ui/react';
import { BibleBook } from '../types';
import Icon from './Icon';

interface NavigatorProps {
  isOpen: boolean;
  onClose: () => void;
  books: BibleBook[];
  onSelectChapter: (book: BibleBook, chapter: number) => void;
  currentBookName?: string;
  recent?: { book: string; chapter: number }[];
  onSelectRecent?: (book: string, chapter: number) => void;
  getChapterProgress: (bookName: string, chapterCount: number) => number;
}

const Navigator: React.FC<NavigatorProps> = ({ isOpen, onClose, books, onSelectChapter, currentBookName, getChapterProgress, recent, onSelectRecent }) => {
  useDialog(isOpen, onClose);
  const [selectedBook, setSelectedBook] = useState<BibleBook | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen && currentBookName) {
      const found = books.find(b => b.name === currentBookName);
      if (found) setSelectedBook(found);
    } else if (!isOpen) {
        setSearchQuery('');
    }
  }, [isOpen, currentBookName, books]);

  const filteredBooks = useMemo(() => {
    if (!searchQuery) return books;
    return books.filter(book => book.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [books, searchQuery]);

  return (
    <>
      <Box
        position="fixed"
        inset={0}
        bg="blackAlpha.600"
        zIndex={40}
        opacity={isOpen ? 1 : 0}
        pointerEvents={isOpen ? 'auto' : 'none'}
        transition="opacity 0.3s"
        onClick={onClose}
      />
      <Box
        as="aside"
        data-dialog={isOpen ? "" : undefined}
        aria-hidden={!isOpen}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        visibility={isOpen ? 'visible' : 'hidden'}
        position="fixed"
        top={0}
        left={0}
        h="100%"
        w={{ base: '100%', md: '450px' }}
        zIndex={50}
        transform={isOpen ? 'translateX(0)' : 'translateX(-100%)'}
        transition={`transform 0.3s ease-in-out, visibility 0s linear ${isOpen ? '0s' : '0.3s'}`}
        className="glass-effect"
        display="flex"
        flexDirection="column"
        boxShadow="2xl"
        borderRight="1px solid"
        borderColor="var(--border-color)"
      >
        {/* Header */}
        <Flex flexShrink={0} alignItems="center" justify="space-between" p={5} borderBottom="1px solid" borderColor="var(--border-color)" bg="var(--bg-color)">
          <Box>
             <Text fontSize="2xl" fontWeight="bold" fontFamily="serif">Scripture</Text>
             <Text fontSize="xs" color="var(--text-color-muted)" textTransform="uppercase" letterSpacing="wider" fontWeight="semibold" mt={1}>Select Book & Chapter</Text>
          </Box>
          <Box as="button" onClick={onClose} p={3} borderRadius="full" transition="transform 0.2s" _hover={{ transform: 'rotate(90deg)', bg: 'rgba(var(--accent-color-rgb), 0.1)' }} _active={{ transform: 'scale(0.9)' }}>
            <Icon name="close" style={{width:'24px', height:'24px'}} />
          </Box>
        </Flex>
        
        {/* Search */}
        <Box flexShrink={0} p={4} borderBottom="1px solid" borderColor="var(--border-color)">
          <Box position="relative" role="group">
            <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color="var(--text-color-muted)">
                <Icon name="search" style={{width:'20px', height:'20px'}} />
            </Box>
            <Input
              type="text"
              placeholder="Search books..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              w="100%"
              p={3}
              pl={10}
              bg="var(--bg-color)"
              border="1px solid"
              borderColor="var(--border-color)"
              borderRadius="xl"
              _focus={{ ring: 2, ringColor: 'var(--accent-color)', outline: 'none' }}
            />
          </Box>
        </Box>

        {!selectedBook && !searchQuery && recent && recent.length > 0 && (
          <Box flexShrink={0} px={4} py={3} borderBottom="1px solid" borderColor="var(--border-color)">
            <Text fontSize="xs" fontWeight="bold" letterSpacing="wider" textTransform="uppercase" color="var(--text-color-muted)" mb={2}>Recent</Text>
            <Flex gap={2} overflowX="auto" className="no-scrollbar">
              {recent.map(r => (
                <Box as="button" key={`${r.book}${r.chapter}`} flexShrink={0} px={3} py={1} fontSize="sm" borderRadius="full" border="1px solid" borderColor="var(--border-color)" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}
                  onClick={() => onSelectRecent?.(r.book, r.chapter)}>{r.book} {r.chapter}</Box>
              ))}
            </Flex>
          </Box>
        )}

        {/* Content Area */}
        <Box flexGrow={1} overflow="hidden" display="flex" flexDirection="column">
            {selectedBook ? (
                 <Flex direction="column" h="100%" className="animate-slide-in-right">
                    <Box 
                        as="button"
                        onClick={() => setSelectedBook(null)} 
                        display="flex"
                        alignItems="center"
                        gap={2}
                        p={5}
                        color="var(--text-color-muted)"
                        borderBottom="1px solid"
                        borderColor="var(--border-color)"
                        transition="colors 0.2s"
                        fontWeight="bold"
                        _hover={{ color: 'var(--accent-color)' }}
                    >
                        <Icon name="chevron-left" style={{width:'20px', height:'20px'}} />
                        Back to Books
                    </Box>
                    <Box p={4} flexGrow={1} overflowY="auto" className="custom-scrollbar">
                         <Text fontSize="2xl" fontWeight="bold" mb={6} textAlign="center">{selectedBook.name}</Text>
                         <Grid templateColumns="repeat(5, 1fr)" gap={3}>
                            {Array.from({ length: selectedBook.chapters }, (_, i) => i + 1).map((chapter, index) => (
                                <Box
                                    as="button"
                                    key={chapter}
                                    onClick={() => onSelectChapter(selectedBook, chapter)}
                                    display="flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    aspectRatio="1"
                                    borderRadius="xl"
                                    border="1px solid"
                                    borderColor="var(--border-color)"
                                    fontSize="lg"
                                    fontWeight="medium"
                                    transition="all 0.2s"
                                    _hover={{ bg: 'var(--accent-color)', color: 'white', borderColor: 'transparent', boxShadow: 'lg' }}
                                    _active={{ transform: 'scale(0.9)' }}
                                    style={{ animation: `scale-in 0.3s ${index * 0.005}s ease-out backwards` }}
                                >
                                    {chapter}
                                </Box>
                            ))}
                        </Grid>
                    </Box>
                 </Flex>
            ) : (
                <Box flexGrow={1} overflowY="auto" p={2} className="animate-slide-in-left custom-scrollbar">
                    {filteredBooks.length > 0 ? (
                        <Grid gap={1}>
                            {filteredBooks.map((book) => {
                            const progressPercent = getChapterProgress(book.name, book.chapters);
                            return (
                                <Box
                                    as="button"
                                    key={book.name}
                                    onClick={() => { setSearchQuery(''); setSelectedBook(book); }}
                                    w="100%"
                                    textAlign="left"
                                    p={4}
                                    display="flex"
                                    justifyContent="space-between"
                                    alignItems="center"
                                    borderRadius="xl"
                                    border="1px solid transparent"
                                    transition="all 0.2s"
                                    role="group"
                                    _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.05)', borderColor: 'var(--border-color)' }}
                                    _active={{ transform: 'scale(0.99)' }}
                                >
                                    <Flex direction="column">
                                        <Text fontSize="lg" fontWeight="bold" _groupHover={{ color: 'var(--accent-color)' }} transition="colors 0.2s">{book.name}</Text>
                                        <Flex alignItems="center" gap={2} mt={1}>
                                            <Text fontSize="xs" color="var(--text-color-muted)">{book.chapters} Chapters</Text>
                                            {progressPercent > 0 && (
                                                <Text fontSize="10px" fontWeight="bold" px={1.5} py={0.5} borderRadius="full" bg="rgba(var(--success-color-rgb), 0.1)" color="var(--success-color)">
                                                    {progressPercent}% Read
                                                </Text>
                                            )}
                                        </Flex>
                                    </Flex>
                                    <Box as="span" color="var(--text-color-muted)" opacity={0.5} _groupHover={{ opacity: 1, transform: 'translateX(4px)' }} transition="all 0.2s">
                                        <Icon name="chevron-right" style={{width:'20px', height:'20px'}} />
                                    </Box>
                                </Box>
                            )
                            })}
                        </Grid>
                    ) : (
                        <Text p={10} textAlign="center" color="var(--text-color-muted)">No books found.</Text>
                    )}
                </Box>
            )}
        </Box>
      </Box>
    </>
  );
};

export default React.memo(Navigator);