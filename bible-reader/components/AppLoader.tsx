import React from 'react';
import { Flex, Text, Box, VStack } from '@chakra-ui/react';
import { LogEntry } from '../types';

interface AppLoaderProps {
  progress: number;
  message: string;
  logs: LogEntry[];
}

const AppLoader: React.FC<AppLoaderProps> = ({ progress, message, logs }) => {
  return (
    <Flex position="fixed" inset={0} zIndex={50} direction="column" alignItems="center" justifyContent="center" bg="var(--bg-color)" px={4}>
      <Box className="initial-loader-icon" w={24} h={24} mb={6}>
        <svg viewBox="0 0 24 24" fill="none" stroke="var(--accent-color)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '100%', height: '100%' }}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20v2H6.5A2.5 2.5 0 0 1 4 19.5v-11A2.5 2.5 0 0 1 6.5 3H20v14H6.5A2.5 2.5 0 0 1 4 14.5v-5zM19 5H7.5M19 7H7.5"></path>
          <path d="M4 5.5A2.5 2.5 0 0 1 1.5 3H4v14h-2.5A2.5 2.5 0 0 1 4 14.5v-9z"></path>
        </svg>
      </Box>
      <Text fontSize="lg" fontFamily="serif" fontWeight="medium" color="var(--text-color)" mb={6} className="animate-pulse">{message}</Text>
      <Box w={48} h={1} bg="var(--border-color)" borderRadius="full" overflow="hidden">
        <Box
          bg="var(--accent-color)"
          h="full"
          transition="width 0.3s ease-out"
          w={`${progress}%`}
        ></Box>
      </Box>
      <Box mt={4} h={20} w="full" maxW="xs" overflow="hidden" textAlign="center">
        <VStack gap={1} fontSize="xs" fontFamily="mono" color="var(--text-color-muted)" opacity={0.7}>
          {[...logs].reverse().slice(0, 3).map((log, index) => (
            <Box key={index} noOfLines={1}>
              {log.message}
            </Box>
          ))}
        </VStack>
      </Box>
    </Flex>
  );
};

export default AppLoader;