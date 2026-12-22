import React from 'react';
import { Box, Text, Button } from '@chakra-ui/react';
import { VerseOfTheDay as VerseOfTheDayType } from '../types';
import Icon from './Icon';

interface VerseOfTheDayProps {
    verse: VerseOfTheDayType | null;
    loading: boolean;
    onShare: (verse: VerseOfTheDayType) => void;
}

const VerseOfTheDay: React.FC<VerseOfTheDayProps> = ({ verse, loading, onShare }) => {
    if (loading) {
        return (
            <Box mb={8} p={6} borderRadius="lg" bg="rgba(var(--accent-color-rgb), 0.05)" border="1px solid var(--border-color)" className="animate-pulse">
                <Box h={4} w="75%" bg="rgba(var(--accent-color-rgb), 0.2)" borderRadius="md" mb={4} />
                <Box h={4} w="50%" bg="rgba(var(--accent-color-rgb), 0.2)" borderRadius="md" mb={6} />
                <Box h={4} w="25%" ml="auto" bg="rgba(var(--accent-color-rgb), 0.2)" borderRadius="md" />
            </Box>
        );
    }

    if (!verse) return null;

    return (
        <Box position="relative" mb={8} p={6} borderRadius="lg" bg="rgba(var(--accent-color-rgb), 0.05)" border="1px solid var(--border-color)" className="animate-fade-in" role="group">
            <Text fontSize="sm" fontWeight="semibold" textAlign="center" color="var(--accent-color)" mb={4} letterSpacing="widest" textTransform="uppercase">Verse of the Day</Text>
            <Box as="blockquote" textAlign="center">
                <Text fontSize={{base: "lg", sm: "xl"}} fontStyle="italic" lineHeight="relaxed">"{verse.text}"</Text>
                <Text as="footer" mt={4} textAlign="right" fontWeight="semibold">
                    — {verse.reference}
                </Text>
            </Box>
             <Box
                as="button"
                onClick={() => onShare(verse)}
                aria-label="Share Verse of the Day"
                position="absolute" top={4} right={4} p={2} borderRadius="full"
                opacity={0}
                _groupHover={{ opacity: 1 }}
                _focus={{ opacity: 1 }}
                transition="all 0.2s"
                _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}
            >
                <Icon name="share" style={{width:'20px', height:'20px'}} />
            </Box>
        </Box>
    );
};

export default VerseOfTheDay;