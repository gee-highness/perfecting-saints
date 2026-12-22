import React, { useEffect, useRef, useState, useId } from 'react';
import { Box, Flex, Text } from '@chakra-ui/react';
import Icon from './Icon';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  children: React.ReactNode;
  headerExtra?: React.ReactNode;
  /** Remove default body padding (for lists/tabs that manage their own). */
  flush?: boolean;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const widths = { sm: 'sm', md: 'md', lg: 'lg', xl: '2xl', full: '4xl' } as const;

/** Accessible dialog: focus trap, Esc to close, scroll lock, bottom-sheet on phones with swipe-down to dismiss. */
const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, size = 'md', children, headerExtra, flush }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [dragY, setDragY] = useState(0);
  const dragStart = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    const t = setTimeout(() => {
      const first = panel?.querySelector<HTMLElement>('[data-autofocus]') || panel?.querySelector<HTMLElement>(FOCUSABLE);
      (first || panel)?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab' || !panel) return;
      const items = (Array.from(panel.querySelectorAll(FOCUSABLE)) as HTMLElement[]).filter(el => el.offsetParent !== null);
      if (!items.length) { e.preventDefault(); return; }
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      clearTimeout(t);
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const onPointerDown = (e: React.PointerEvent) => { dragStart.current = e.clientY; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); };
  const onPointerMove = (e: React.PointerEvent) => { if (dragStart.current !== null) setDragY(Math.max(0, e.clientY - dragStart.current)); };
  const onPointerUp = () => {
    if (dragY > 120) onClose();
    setDragY(0); dragStart.current = null;
  };

  return (
    <Box position="fixed" inset={0} zIndex={40} display="flex" alignItems={{ base: 'flex-end', md: 'center' }} justifyContent="center" p={{ base: 0, md: 4 }} className="modal-backdrop-in" onClick={onClose}>
      <Box position="fixed" inset={0} bg="blackAlpha.600" style={{ backdropFilter: 'blur(2px)' }} />
      <Flex
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        direction="column"
        className="glass-effect modal-panel-in"
        position="relative"
        w="full"
        maxW={widths[size]}
        maxH={{ base: '92dvh', md: '88vh' }}
        h={size === 'full' ? { base: '92dvh', md: '88vh' } : undefined}
        borderTopRadius="2xl"
        borderBottomRadius={{ base: 0, md: '2xl' }}
        outline="none"
        overflow="hidden"
        style={{ transform: dragY ? `translateY(${dragY}px)` : undefined, transition: dragStart.current === null ? 'transform .2s' : 'none' }}
        onClick={(e) => e.stopPropagation()}
        sx={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Box display={{ base: 'block', md: 'none' }} pt={2} pb={1} cursor="grab" style={{ touchAction: 'none' }} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <Box w={10} h="4px" mx="auto" borderRadius="full" bg="var(--border-color)" />
        </Box>
        {(title || headerExtra) && (
          <Flex alignItems="center" justify="space-between" px={5} pt={{ base: 1, md: 5 }} pb={3} flexShrink={0}>
            <Text id={titleId} fontSize="xl" fontWeight="bold" fontFamily="serif">{title}</Text>
            <Flex alignItems="center" gap={1}>
              {headerExtra}
              <Box as="button" onClick={onClose} aria-label="Close" minW="44px" minH="44px" display="flex" alignItems="center" justifyContent="center" borderRadius="full" mr={-2} _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}>
                <Icon name="close" style={{ width: '22px', height: '22px' }} />
              </Box>
            </Flex>
          </Flex>
        )}
        <Box flex={1} overflowY="auto" px={flush ? 0 : 5} pb={flush ? 0 : 5} className="custom-scrollbar">
          {children}
        </Box>
      </Flex>
    </Box>
  );
};

export default Modal;
