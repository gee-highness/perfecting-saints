import React, { useState, useEffect, useRef } from 'react';
import { Flex, Box, Text } from '@chakra-ui/react';
import Icon from './Icon';
import { Theme } from '../types';

interface HeaderProps {
  onOpenNav: () => void;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
  onOpenProfile: () => void;
  onOpenVersePicker: () => void;
  title: string;
  isFocusMode: boolean;
  onToggleFocusMode: () => void;
  theme: Theme;
  onShareApp: () => void;
  onOpenPlans: () => void;
  onOpenCompare: () => void;
  onOpenStudy: () => void;
  onPrint: () => void;
  onExportAudio: () => void;
  onOpenCommentary: () => void;
  hideTitle?: boolean;
  hideProfile?: boolean;
}

const HeaderButton: React.FC<{onClick: () => void, children: React.ReactNode, ariaLabel: string, isActive?: boolean}> = ({ onClick, children, ariaLabel, isActive }) => (
    <Box
        as="button"
        onClick={onClick}
        aria-label={ariaLabel}
        title={ariaLabel}
        minW="44px"
        minH="44px"
        display="flex"
        alignItems="center"
        justifyContent="center"
        borderRadius="full"
        transition="all 0.2s"
        _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.14)', color: 'var(--accent-color)' }}
        _active={{ transform: 'scale(0.94)' }}
        bg={isActive ? 'rgba(var(--accent-color-rgb), 0.2)' : 'transparent'}
        color={isActive ? 'var(--accent-color)' : 'inherit'}
    >
        {children}
    </Box>
);

const Header: React.FC<HeaderProps> = ({ onOpenNav, onOpenSettings, onOpenSearch, onOpenProfile, onOpenVersePicker, title, isFocusMode, onToggleFocusMode, onShareApp, onOpenPlans, onOpenCompare, onOpenStudy, onPrint, onExportAudio, onOpenCommentary, hideTitle, hideProfile }) => {
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!moreOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) { if (e.key === 'Escape') setMoreOpen(false); return; }
      if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false);
    };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [moreOpen]);
  return (
    <Flex
      as="header"
      position="fixed"
      top={0}
      left={0}
      right={0}
      zIndex={20}
      alignItems="center"
      justifyContent="space-between"
      px={4}
      py={2}
      pt="calc(0.5rem + env(safe-area-inset-top))"
      className="glass-effect"
      transition="background-color 0.5s"
    >
      <Flex alignItems="center" gap={{base: 1, sm: 2}}>
        <HeaderButton onClick={onOpenNav} ariaLabel="Open navigation">
          <Icon name="menu" style={{width:'24px', height:'24px'}} />
        </HeaderButton>
        <Flex 
            as="button" 
            onClick={onOpenVersePicker} 
            alignItems="center" 
            gap={2} 
            p={2} 
            ml={-2}
            borderRadius="md" 
            _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}
            transition="background-color 0.2s"
        >
            <Box display={{base: 'none', sm: 'block'}}>
                <Icon name="bible" style={{width:'28px', height:'28px', color: 'var(--accent-color)' }} />
            </Box>
            {!hideTitle && <Text 
                fontSize="xl" 
                fontWeight="bold" 
                letterSpacing="tight" 
                whiteSpace="nowrap" 
                overflow="hidden" 
                textOverflow="ellipsis" 
                maxW={{base: "130px", sm: "xs"}}
            >
                {title}
            </Text>}
        </Flex>
      </Flex>
      <Flex alignItems="center" gap={{base: 0, sm: 1}}>
        <HeaderButton onClick={onOpenSearch} ariaLabel="Search">
          <Icon name="search" style={{width:'24px', height:'24px'}} />
        </HeaderButton>
        {!hideProfile && (
          <HeaderButton onClick={onOpenProfile} ariaLabel="Profile and progress">
            <Icon name="user" style={{width:'24px', height:'24px'}} />
          </HeaderButton>
        )}
        <HeaderButton onClick={onOpenSettings} ariaLabel="Settings">
          <Icon name="settings" style={{width:'24px', height:'24px'}} />
        </HeaderButton>
        <Box ref={moreRef} position="relative">
          <HeaderButton onClick={() => setMoreOpen(o => !o)} ariaLabel="More options" isActive={moreOpen || isFocusMode}>
            <Icon name="more" style={{width:'24px', height:'24px'}} />
          </HeaderButton>
          {moreOpen && (
            <Flex role="menu" direction="column" position="absolute" right={0} top="100%" mt={1} minW="230px" className="glass-effect animate-scale-in" borderRadius="xl" boxShadow="2xl" overflow="hidden" zIndex={50}>
              <Box as="button" role="menuitem" textAlign="left" px={4} py={3} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} onClick={() => { onOpenPlans(); setMoreOpen(false); }}>Reading plans</Box>
              <Box as="button" role="menuitem" textAlign="left" px={4} py={3} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} onClick={() => { onOpenCompare(); setMoreOpen(false); }}>Compare versions</Box>
              <Box as="button" role="menuitem" textAlign="left" px={4} py={3} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} onClick={() => { onOpenCommentary(); setMoreOpen(false); }}>Commentary</Box>
              <Box as="button" role="menuitem" textAlign="left" px={4} py={3} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} onClick={() => { onOpenStudy(); setMoreOpen(false); }}>Study: notes, memorize, prayer</Box>
              <Box as="button" role="menuitem" textAlign="left" px={4} py={3} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} onClick={() => { onExportAudio(); setMoreOpen(false); }}>Save chapter as audio</Box>
              <Box as="button" role="menuitem" textAlign="left" px={4} py={3} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} onClick={() => { onPrint(); setMoreOpen(false); }}>Print / save as PDF</Box>
              <Box as="button" role="menuitemcheckbox" aria-checked={isFocusMode} textAlign="left" px={4} py={3} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} onClick={() => { onToggleFocusMode(); setMoreOpen(false); }}>
                {isFocusMode ? 'Exit focus mode' : 'Focus mode'}
              </Box>
              <Box as="button" role="menuitem" textAlign="left" px={4} py={3} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} onClick={() => { onShareApp(); setMoreOpen(false); }}>
                Share app
              </Box>
            </Flex>
          )}
        </Box>
      </Flex>
    </Flex>
  );
};

export default React.memo(Header);