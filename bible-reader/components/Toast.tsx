import React, { useState, useEffect } from 'react';
import { Box } from '@chakra-ui/react';

interface ToastProps {
  message: string;
}

const Toast: React.FC<ToastProps> = ({ message }) => {
  const [visible, setVisible] = useState(false);
  const [currentMessage, setCurrentMessage] = useState('');

  useEffect(() => {
    if (message) {
      setCurrentMessage(message);
      setVisible(true);
      const timer = setTimeout(() => {
        setVisible(false);
      }, 2500); 
      return () => clearTimeout(timer);
    }
  }, [message]);

  return (
    <Box
      position="fixed"
      bottom="6rem"
      left="50%"
      transform={`translateX(-50%) translateY(${visible ? 0 : '1rem'})`}
      px={6}
      py={3}
      borderRadius="full"
      boxShadow="lg"
      transition="all 0.3s ease-in-out"
      zIndex={50}
      bg="var(--accent-color)"
      color="var(--accent-text-color)"
      opacity={visible ? 1 : 0}
      pointerEvents="none"
    >
      {currentMessage}
    </Box>
  );
};

export default Toast;