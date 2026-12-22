import { useDialog } from '../hooks/useDialog';
import React, { useState, useEffect, useRef } from 'react';
import { Box, Flex, Input, Text, VStack } from '@chakra-ui/react';
import { parseQuery, matchesQuery, inScope, isEmptyQuery, Scope } from '../utils/searchQuery';
import { SearchResult, BibleVersion } from '../types';
import Icon from './Icon';
import * as db from '../utils/db';

const useDebounce = (value: string, delay: number) => {
    const [debouncedValue, setDebouncedValue] = useState(value);
    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);
        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);
    return debouncedValue;
};

interface SearchModalProps {
    currentVersionId?: string;
    isOpen: boolean;
    onClose: () => void;
    onSelectResult: (result: SearchResult) => void;
    availableVersions: BibleVersion[];
}

const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose, onSelectResult, availableVersions, currentVersionId }) => {
  useDialog(isOpen, onClose);
    const [query, setQuery] = useState('');
    const debouncedQuery = useDebounce(query, 300);
    const [results, setResults] = useState<SearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [progressMessage, setProgressMessage] = useState('');
    const [recent, setRecent] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('bible-reader-recent-searches') || '[]'); } catch { return []; } });
    const saveRecent = (q: string) => {
        const next = [q, ...recent.filter(r => r !== q)].slice(0, 6);
        setRecent(next);
        try { localStorage.setItem('bible-reader-recent-searches', JSON.stringify(next)); } catch { /* ignore */ }
    };
    const [scope, setScope] = useState<Scope>('all');
    const [onlyCurrent, setOnlyCurrent] = useState(false);
    const inputRef = React.useRef<HTMLInputElement>(null);
    const searchAbortControllerRef = useRef<AbortController | null>(null);

    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 100);
        } else {
            searchAbortControllerRef.current?.abort();
            setQuery('');
            setResults([]);
            setIsSearching(false);
            setProgressMessage('');
        }
    }, [isOpen]);

    useEffect(() => {
        searchAbortControllerRef.current?.abort();

        if (debouncedQuery.length < 3) {
            setResults([]);
            return;
        }

        const controller = new AbortController();
        searchAbortControllerRef.current = controller;
        const { signal } = controller;

        const performSearch = async () => {
            setIsSearching(true);
            setResults([]);
            
            try {
                const installedVersionsInfo = await db.getAllStoredVersionsInfo();
                const installedVersions = installedVersionsInfo.filter(v => v.processed);
                
                if (installedVersions.length === 0) {
                    setProgressMessage('No Bible versions are installed for searching.');
                    setIsSearching(false);
                    return;
                }

                const parsed = parseQuery(debouncedQuery);
                if (isEmptyQuery(parsed)) { setIsSearching(false); return; }
                const MAX = 200;
                let found: SearchResult[] = [];
                let lastFlush = 0;
                const flush = () => { setResults([...found]); lastFlush = found.length; };

                const versionsToSearch = onlyCurrent && currentVersionId ? installedVersions.filter(v => v.id === currentVersionId) : installedVersions;
                outer: for (const versionInfo of versionsToSearch) {
                    if (signal.aborted) break;
                    setProgressMessage(`Searching in ${versionInfo.name}...`);

                    for (const bookInfo of versionInfo.bookList) {
                        if (signal.aborted) break;
                        if (!inScope(bookInfo.name, scope)) continue;

                        const bookContent = await db.getStoredBook(versionInfo.id, bookInfo.name);
                        if (!bookContent) continue;

                        for (const chapter of bookContent.chapters) {
                            for (const verse of chapter.verses) {
                                if (matchesQuery(verse.text, parsed)) {
                                    found.push({ book: bookContent.name, chapter: chapter.chapter, verse: verse.verse, text: verse.text, versionId: versionInfo.id, versionName: versionInfo.name });
                                    if (found.length >= MAX) { flush(); setProgressMessage(`Showing the first ${MAX} results — refine your search to narrow them.`); break outer; }
                                }
                            }
                        }
                        if (found.length - lastFlush >= 10) flush();
                    }
                }
                flush();
            } catch (error) {
                if ((error as Error).name !== 'AbortError') {
                    console.error("Search worker error:", error);
                    setProgressMessage('An error occurred during search.');
                }
            } finally {
                if(!signal.aborted){
                    setIsSearching(false);
                    setProgressMessage('');
                }
            }
        };

        performSearch();
        
        return () => {
           controller.abort();
        }
    }, [debouncedQuery, availableVersions, scope, onlyCurrent, currentVersionId]);

    const highlightMatch = (text: string, highlight: string) => {
        if (!highlight) return text;
        const parts = text.split(new RegExp(`(${highlight})`, 'gi'));
        return (
            <span>
                {parts.map((part, i) =>
                    part.toLowerCase() === highlight.toLowerCase() ? (
                        <strong key={i} style={{ backgroundColor: 'rgba(var(--accent-color-rgb), 0.3)', borderRadius: '2px' }}>{part}</strong>
                    ) : ( part )
                )}
            </span>
        );
    };

    return (
        <Box data-dialog={isOpen ? "" : undefined} aria-hidden={!isOpen} role="dialog" aria-modal="true" aria-label="Search" position="fixed" inset={0} zIndex={40} className="glass-effect" transition="opacity 0.3s" opacity={isOpen ? 1 : 0} pointerEvents={isOpen ? 'auto' : 'none'} onClick={onClose}>
            <Flex direction="column" alignItems="center" w="full" h="full" transition="transform 0.3s" transform={isOpen ? 'translateY(0)' : 'translateY(-1rem)'} onClick={(e) => e.stopPropagation()}>
                <Box as="header" w="full" maxW="4xl" p={4} display="flex" alignItems="center" gap={4}>
                    <Box position="relative" flexGrow={1}>
                        <Box position="absolute" left={3} top="50%" transform="translateY(-50%)" color="var(--text-color-muted)">
                             <Icon name="search" style={{width:'20px', height:'20px'}} />
                        </Box>
                        <Input
                            ref={inputRef}
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search words or phrases…" aria-label="Search the Bible"
                            pl={10}
                            bg="var(--surface-color)"
                            border="1px solid var(--border-color)"
                            borderRadius="full"
                            _focus={{ ring: 2, ringColor: 'var(--accent-color)' }}
                        />
                    </Box>
                    <Box as="button" aria-label="Close search" onClick={onClose} p={2} minW="44px" minH="44px" display="flex" alignItems="center" justifyContent="center" borderRadius="full" transition="all 0.2s" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)', transform: 'scale(1.1)' }}>
                        <Icon name="close" style={{width:'28px', height:'28px'}} />
                    </Box>
                </Box>
                <Flex w="full" maxW="4xl" px={4} pb={2} gap={2} wrap="wrap" alignItems="center">
                    {([['all', 'Whole Bible'], ['ot', 'Old Testament'], ['nt', 'New Testament']] as const).map(([id, label]) => (
                        <Box as="button" key={id} onClick={() => setScope(id)} aria-pressed={scope === id} px={3} py={1} fontSize="sm" borderRadius="full" border="1px solid" borderColor={scope === id ? 'var(--accent-color)' : 'var(--border-color)'} bg={scope === id ? 'var(--accent-color)' : 'transparent'} color={scope === id ? 'var(--accent-text-color)' : 'inherit'}>{label}</Box>
                    ))}
                    <Box as="button" onClick={() => setOnlyCurrent(o => !o)} aria-pressed={onlyCurrent} px={3} py={1} fontSize="sm" borderRadius="full" border="1px solid" borderColor={onlyCurrent ? 'var(--accent-color)' : 'var(--border-color)'} bg={onlyCurrent ? 'var(--accent-color)' : 'transparent'} color={onlyCurrent ? 'var(--accent-text-color)' : 'inherit'}>This version only</Box>
                </Flex>
                <Box as="main" w="full" maxW="4xl" flexGrow={1} overflowY="auto" px={4} pb={4}>
                    {isSearching && <Text textAlign="center" fontSize="sm" color="var(--text-color-muted)" className="animate-pulse">{progressMessage}</Text>}
                    
                    {!isSearching && query.length < 3 && (
                        <Box pt={8} className="animate-fade-in" textAlign="center">
                            <Text color="var(--text-color-muted)" mb={4}>Type at least 3 characters. Use &quot;quotes&quot; for an exact phrase and -word to exclude. Works offline.</Text>
                            {recent.length > 0 && (
                                <Flex wrap="wrap" gap={2} justify="center">
                                    {recent.map(r => (
                                        <Box as="button" key={r} onClick={() => setQuery(r)} px={3} py={1} fontSize="sm" borderRadius="full" border="1px solid" borderColor="var(--border-color)" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }}>{r}</Box>
                                    ))}
                                </Flex>
                            )}
                        </Box>
                    )}
                    {!isSearching && debouncedQuery.length >= 3 && results.length === 0 && <Text textAlign="center" color="var(--text-color-muted)" pt={10} className="animate-fade-in">No results found for "{debouncedQuery}".</Text>}
                    
                    <VStack gap={3} mt={2} align="stretch">
                        {results.map((result, index) => (
                            <Box key={`${result.versionId}-${result.book}-${result.chapter}-${result.verse}-${index}`} style={{ animation: `slide-in-bottom 0.4s ${index * 0.03}s ease-out backwards` }}>
                                <Box as="button" onClick={() => { saveRecent(debouncedQuery); onSelectResult(result); }} w="full" textAlign="left" p={4} borderRadius="lg" bg="rgba(var(--accent-color-rgb), 0.05)" _hover={{ bg: 'rgba(var(--accent-color-rgb), 0.1)' }} transition="background-color 0.2s">
                                    <Flex justify="space-between" alignItems="baseline">
                                        <Text fontWeight="bold" fontSize="lg" color="var(--accent-color)">{result.book} {result.chapter}:{result.verse}</Text>
                                        <Text fontSize="xs" fontWeight="semibold" px={2} py={1} borderRadius="full" bg="rgba(var(--accent-color-rgb), 0.2)" color="var(--accent-color)">{result.versionName}</Text>
                                    </Flex>
                                    <Text color="var(--text-color)" mt={1}>{highlightMatch(result.text, debouncedQuery)}</Text>
                                </Box>
                            </Box>
                        ))}
                    </VStack>
                </Box>
            </Flex>
        </Box>
    );
};

export default SearchModal;