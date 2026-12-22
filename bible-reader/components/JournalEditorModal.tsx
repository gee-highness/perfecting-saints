import { useDialog } from '../hooks/useDialog';
import React, { useState, useEffect } from 'react';
import { Flex, Box, Text, Input, Textarea, Button } from '@chakra-ui/react';
import { JournalEntry } from '../types';
import Icon from './Icon';

interface JournalEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  entry: JournalEntry | null;
  onSave: (entry: JournalEntry) => void;
  onDelete: (entryId: string) => void;
  onAddVerseReference: (entry: JournalEntry) => void;
}

const JournalEditorModal: React.FC<JournalEditorModalProps> = ({ isOpen, onClose, entry, onSave, onDelete, onAddVerseReference }) => {
  useDialog(isOpen, onClose);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (isOpen && entry) {
      setTitle(entry.title);
      setContent(entry.content);
    }
  }, [isOpen, entry]);

  const handleSave = () => {
    if (entry) {
      onSave({ ...entry, title, content });
    }
    onClose();
  };
  
  const handleDelete = () => {
    if(entry && entry.id !== 'new' && window.confirm("Are you sure you want to delete this journal entry?")) {
        onDelete(entry.id);
        onClose();
    }
  }

  if (!isOpen || !entry) return null;

  return (
    <Box data-dialog role="dialog" aria-modal="true" aria-label="Journal editor" position="fixed" inset={0} zIndex={50} className="glass-effect" transition="transform 0.3s" transform={isOpen ? 'translateY(0)' : 'translateY(100%)'}>
      <Flex direction="column" h="full">
        <Flex flexShrink={0} alignItems="center" justify="space-between" p={4} borderBottom="1px solid var(--border-color)">
          <Box as="button" onClick={onClose} p={2} borderRadius="full" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}>
            <Icon name="chevron-left" style={{width:'24px', height:'24px'}} />
          </Box>
          <Text fontSize="lg" fontWeight="bold">Journal Entry</Text>
          <Button onClick={handleSave} colorScheme="orange" variant="ghost" color="var(--accent-color)" borderRadius="full" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}>
            Save
          </Button>
        </Flex>
        <Box flexGrow={1} p={6} overflowY="auto">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Entry Title"
            variant="flushed"
            fontSize="3xl"
            fontWeight="bold"
            mb={4}
            pb={2}
            borderBottom="2px solid var(--border-color)"
            _focus={{ borderBottomColor: 'var(--accent-color)' }}
          />
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Start writing your thoughts..."
            variant="outline"
            border="none"
            fontSize="lg"
            h="calc(100% - 150px)"
            resize="none"
            css={{ fontSize: '18px', lineHeight: 1.8 }}
          />
        </Box>
        <Box flexShrink={0} p={4} borderTop="1px solid var(--border-color)">
            <Flex justify="space-between" alignItems="center" mb={3}>
                <Text fontWeight="semibold">References</Text>
                <Flex gap={2}>
                    <Button size="sm" variant="outline" borderColor="var(--accent-color)" color="var(--accent-color)" borderRadius="full" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} onClick={() => onAddVerseReference({ ...entry, title, content })}>
                        Add Verse Reference
                    </Button>
                     {entry.id !== 'new' && (
                        <Button size="sm" variant="outline" colorScheme="red" borderRadius="full" onClick={handleDelete}>
                            Delete Entry
                        </Button>
                    )}
                </Flex>
            </Flex>
          <Flex flexWrap="wrap" gap={2}>
            {entry.references.map((ref, index) => (
              <Box key={index} bg="rgba(var(--accent-color-rgb), 0.1)" px={3} py={1} borderRadius="full" fontSize="sm">
                {ref.book} {ref.chapter}:{ref.verse}
                <Box as="span" ml={1.5} fontSize="xs" fontFamily="mono" opacity={0.6}>({ref.versionId.toUpperCase()})</Box>
              </Box>
            ))}
          </Flex>
        </Box>
      </Flex>
    </Box>
  );
};

export default JournalEditorModal;