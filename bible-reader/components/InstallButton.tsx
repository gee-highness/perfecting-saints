import React, { useState } from 'react';
import { Button, Box, Text } from '@chakra-ui/react';
import Icon from './Icon';

interface InstallButtonProps {
    onInstall: () => void;
}

const InstallButton: React.FC<InstallButtonProps> = ({ onInstall }) => {
    const [showIosInstructions, setShowIosInstructions] = useState(false);
    
    // Detect iOS and not in standalone mode
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window.navigator as any).standalone;

    const handleInstallClick = () => {
        if (isIOS) {
            setShowIosInstructions(true);
        } else {
            onInstall();
        }
    };
    
    if (showIosInstructions) {
        return (
            <Box p={3} borderRadius="lg" bg="rgba(var(--accent-color-rgb), 0.1)" border="1px solid var(--border-color)" textAlign="center" fontSize="sm">
                <Text>To install, tap the <Box as="span" display="inline-block"><Icon name="share" style={{height: '1em', width: '1em'}} /></Box> button in your browser's toolbar, then find and tap 'Add to Home Screen'.</Text>
                <Button variant="plain" size="xs" onClick={() => setShowIosInstructions(false)} color="var(--accent-color)" mt={2}>Dismiss</Button>
            </Box>
        )
    }

    return (
        <Button
            onClick={handleInstallClick}
            w="full"
            bg="var(--accent-color)"
            color="white"
            _hover={{ opacity: 0.9 }}
            _active={{ transform: 'scale(0.95)' }}
        >
            <Icon name="download" style={{width: '20px', height: '20px', marginRight: '8px'}} />
            Install App
        </Button>
    );
};

export default InstallButton;