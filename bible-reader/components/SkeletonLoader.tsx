import React from 'react';
import { Box, VStack, Flex } from '@chakra-ui/react';

const SkeletonLine: React.FC<{ width: string, delay?: string }> = ({ width, delay = '0s' }) => (
    <Box 
        h={4} 
        bg="rgba(var(--accent-color-rgb), 0.1)" 
        borderRadius="md"
        w={width}
        style={{ animation: `fade-in 1.5s ${delay} ease-in-out infinite alternate` }}
    />
);

const SkeletonVerse: React.FC<{delay: number}> = ({delay}) => (
    <Flex gap={4} alignItems="flex-start" py={2} style={{ animation: `fade-in 0.5s ${delay * 0.05}s ease-out backwards`}}>
        <Box flexShrink={0} w={8}>
            <Box h={4} w={4} bg="rgba(var(--accent-color-rgb), 0.1)" borderRadius="full"></Box>
        </Box>
        <VStack flex={1} align="stretch" gap={2}>
            <SkeletonLine width="95%" />
            <SkeletonLine width="80%" />
        </VStack>
    </Flex>
);

const SkeletonLoader: React.FC = () => {
    return (
        <Box p={4} className="animate-fade-in" role="status" aria-label="Loading content">
             <Box h={10} w="75%" mx="auto" bg="rgba(var(--accent-color-rgb), 0.1)" borderRadius="md" mb={8} />
             <VStack gap={6} align="stretch">
                {Array.from({ length: 5 }).map((_, i) => (
                    <SkeletonVerse key={i} delay={i} />
                ))}
            </VStack>
        </Box>
    );
};

export default SkeletonLoader;