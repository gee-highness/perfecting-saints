import React, { useState } from 'react';
import { Box, Flex, Text, Grid, Button, Input } from '@chakra-ui/react';
import Icon from './Icon';

interface Mood {
  id: string;
  label: string;
  icon: string; // Emoji or Icon name
  verses: { book: string; chapter: number; verse: number }[];
}

const MOODS: Mood[] = [
  { id: 'anxious', label: 'Anxious', icon: '😰', verses: [{book: 'Philippians', chapter: 4, verse: 6}, {book: 'Matthew', chapter: 6, verse: 25}, {book: '1 Peter', chapter: 5, verse: 7}] },
  { id: 'joyful', label: 'Joyful', icon: '😊', verses: [{book: 'Psalms', chapter: 118, verse: 24}, {book: 'Philippians', chapter: 4, verse: 4}, {book: '1 Thessalonians', chapter: 5, verse: 16}] },
  { id: 'lonely', label: 'Lonely', icon: '😔', verses: [{book: 'Psalms', chapter: 23, verse: 4}, {book: 'Matthew', chapter: 28, verse: 20}, {book: 'Deuteronomy', chapter: 31, verse: 6}] },
  { id: 'angry', label: 'Angry', icon: '😠', verses: [{book: 'Ephesians', chapter: 4, verse: 26}, {book: 'James', chapter: 1, verse: 19}, {book: 'Proverbs', chapter: 15, verse: 1}] },
  { id: 'hopeful', label: 'Need Hope', icon: '🙏', verses: [{book: 'Jeremiah', chapter: 29, verse: 11}, {book: 'Romans', chapter: 15, verse: 13}, {book: 'Isaiah', chapter: 40, verse: 31}] },
  { id: 'grateful', label: 'Grateful', icon: '🥰', verses: [{book: 'Psalms', chapter: 107, verse: 1}, {book: '1 Thessalonians', chapter: 5, verse: 18}, {book: 'Colossians', chapter: 3, verse: 17}] },
  { id: 'stressed', label: 'Stressed', icon: '😫', verses: [{book: 'Matthew', chapter: 11, verse: 28}, {book: 'Psalms', chapter: 55, verse: 22}] },
  { id: 'confused', label: 'Confused', icon: '😕', verses: [{book: 'Proverbs', chapter: 3, verse: 5}, {book: 'James', chapter: 1, verse: 5}] },
  { id: 'loved', label: 'Loved', icon: '❤️', verses: [{book: 'John', chapter: 3, verse: 16}, {book: 'Romans', chapter: 8, verse: 38}] },
];

interface MoodSelectorProps {
  onSelectVerse: (book: string, chapter: number, verse: number) => void;
}

const MoodSelector: React.FC<MoodSelectorProps> = ({ onSelectVerse }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleMoodClick = (mood: Mood) => {
    const randomVerse = mood.verses[Math.floor(Math.random() * mood.verses.length)];
    onSelectVerse(randomVerse.book, randomVerse.chapter, randomVerse.verse);
    setIsOpen(false);
  };

  const filteredMoods = MOODS.filter(m => 
      m.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <Box w="full" mb={6} className="animate-fade-in">
        <Box 
            borderRadius="xl" 
            overflow="hidden" 
            transition="all 0.5s ease-in-out" 
            bg={isOpen ? 'rgba(var(--accent-color-rgb), 0.05)' : 'transparent'}
            border={isOpen ? '1px solid var(--border-color)' : 'none'}
            p={isOpen ? 4 : 0}
            boxShadow={isOpen ? 'lg' : 'none'}
        >
            <Box 
                as="button"
                onClick={() => setIsOpen(!isOpen)}
                w="full" 
                display="flex" 
                alignItems="center" 
                justifyContent="space-between" 
                p={4} 
                bgGradient="linear(to-r, rgba(var(--accent-color-rgb), 0.1), transparent)"
                borderRadius="xl" 
                _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.2)' }}
                transition="background-color 0.2s"
                border="1px solid var(--border-color)"
            >
                <Flex alignItems="center" gap={3}>
                    <Text fontSize="2xl">✨</Text>
                    <Box textAlign="left">
                        <Text fontWeight="bold" fontSize={{base: "sm", sm: "md"}}>How are you feeling?</Text>
                        <Text fontSize="xs" color="var(--text-color-muted)">Find guidance & comfort</Text>
                    </Box>
                </Flex>
                <Box transform={isOpen ? 'rotate(180deg)' : 'rotate(0deg)'} transition="transform 0.3s">
                    <Icon name="chevron-down" style={{width:'20px', height:'20px'}} />
                </Box>
            </Box>

            {isOpen && (
                <Box mt={4} className="animate-slide-in-bottom">
                     <Box mb={4} position="relative">
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color="var(--text-color-muted)">
                            <Icon name="search" style={{width:'16px', height:'16px'}} />
                        </Box>
                        <Input 
                            type="text" 
                            placeholder="Search emotion or topic (e.g. Hope)..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            pl={10}
                            bg="var(--bg-color)"
                            border="1px solid var(--border-color)"
                            _focus={{ ring: 2, ringColor: 'var(--accent-color)' }}
                        />
                     </Box>

                    <Grid templateColumns={{base: "repeat(2, 1fr)", sm: "repeat(3, 1fr)"}} gap={3}>
                        {filteredMoods.length > 0 ? filteredMoods.map((mood) => (
                            <Box
                                as="button"
                                key={mood.id}
                                onClick={() => handleMoodClick(mood)}
                                display="flex"
                                flexDirection="column"
                                alignItems="center"
                                justifyContent="center"
                                p={3}
                                borderRadius="lg"
                                bg="var(--bg-color)"
                                border="1px solid var(--border-color)"
                                transition="all 0.2s"
                                _hover={{ borderColor: 'var(--accent-color)', transform: 'scale(1.05)', boxShadow: 'md' }}
                                _active={{ transform: 'scale(0.95)' }}
                            >
                                <Text fontSize="2xl" mb={1}>{mood.icon}</Text>
                                <Text fontSize="xs" fontWeight="semibold">{mood.label}</Text>
                            </Box>
                        )) : (
                             <Text gridColumn="1 / -1" textAlign="center" fontSize="xs" color="var(--text-color-muted)" py={2}>No moods found. Try searching for "Joy" or "Peace".</Text>
                        )}
                    </Grid>
                    
                    {searchTerm === '' && (
                        <Button 
                            onClick={() => {
                                const randomMood = MOODS[Math.floor(Math.random() * MOODS.length)];
                                handleMoodClick(randomMood);
                            }}
                            w="full" 
                            mt={4} 
                            size="sm"
                            color="var(--accent-color)" 
                            bg="rgba(var(--accent-color-rgb), 0.1)" 
                            _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.2)' }}
                        >
                            🎲 I'm Feeling Lucky
                        </Button>
                    )}
                </Box>
            )}
        </Box>
    </Box>
  );
};

export default MoodSelector;