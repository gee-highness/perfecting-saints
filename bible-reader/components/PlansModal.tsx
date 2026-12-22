import React, { useState } from 'react';
import { Box, Flex, Text, Button } from '@chakra-ui/react';
import Modal from './Modal';
import { PLANS, PlanChapter, formatReading } from '../utils/plans';
import { useReadingPlan } from '../hooks/useReadingPlan';

type PlanApi = ReturnType<typeof useReadingPlan>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  plan: PlanApi;
  onOpenChapter: (book: string, chapter: number) => void;
  onListen?: (chapters: PlanChapter[]) => void;
}

const PlansModal: React.FC<Props> = ({ isOpen, onClose, plan, onOpenChapter, onListen }) => {
  const { active, plan: def, days, today, completedDays, behind, streak } = plan;
  const [choosing, setChoosing] = useState(false);
  const [showDay, setShowDay] = useState<number | null>(null);
  const dayIdx = (showDay ?? today) - 1;
  const reading: PlanChapter[] = days[dayIdx] || [];
  const pct = def ? Math.round((completedDays / def.days) * 100) : 0;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Reading plans" size="lg">
      {(!active || choosing) ? (
        <Box css={{ '> * + *': { marginTop: '0.75rem' } }}>
          <Text fontSize="sm" color="var(--text-color-muted)">Pick a plan. Progress is saved on this device and works offline.</Text>
          {PLANS.map(p => (
            <Flex key={p.id} p={4} borderRadius="xl" border="1px solid" borderColor="var(--border-color)" alignItems="center" gap={3} justify="space-between">
              <Box>
                <Text fontWeight="semibold">{p.name}</Text>
                <Text fontSize="sm" color="var(--text-color-muted)">{p.description}</Text>
                <Text fontSize="xs" color="var(--accent-color)" mt={1}>{p.days} days</Text>
              </Box>
              <Button size="sm" bg="var(--accent-color)" color="var(--accent-text-color)" borderRadius="full" flexShrink={0}
                onClick={() => { plan.start(p.id); setChoosing(false); setShowDay(null); }}>Start</Button>
            </Flex>
          ))}
          {active && <Button variant="ghost" size="sm" onClick={() => setChoosing(false)}>Back to my plan</Button>}
        </Box>
      ) : (
        <Box>
          <Text fontSize="sm" color="var(--text-color-muted)">{def!.name}</Text>
          <Flex alignItems="baseline" gap={2} mt={1}>
            <Text fontSize="3xl" fontWeight="bold" fontFamily="serif">Day {today}</Text>
            <Text color="var(--text-color-muted)">of {def!.days}</Text>
          </Flex>
          <Box mt={2} h="8px" borderRadius="full" bg="var(--border-color)" overflow="hidden" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Plan progress">
            <Box h="full" w={`${pct}%`} bg="var(--accent-color)" transition="width .4s" />
          </Box>
          <Flex mt={2} gap={4} fontSize="sm" color="var(--text-color-muted)" wrap="wrap">
            <Text>{completedDays} days complete ({pct}%)</Text>
            <Text>🔥 {streak}-day streak</Text>
            {behind > 0 && <Text color="var(--danger-color)">{behind} day{behind > 1 ? 's' : ''} behind</Text>}
          </Flex>

          <Flex mt={5} mb={2} alignItems="center" justify="space-between">
            <Text fontWeight="bold">{showDay && showDay !== today ? `Day ${showDay}` : "Today's reading"}</Text>
            <Text fontSize="sm" color="var(--text-color-muted)">{formatReading(reading)}</Text>
          </Flex>
          <Box css={{ '> * + *': { marginTop: '0.5rem' } }}>
            {reading.map(c => {
              const done = plan.isChapterDone(c);
              return (
                <Flex key={`${c.book}${c.chapter}`} p={3} borderRadius="lg" border="1px solid" borderColor="var(--border-color)" alignItems="center" gap={3}>
                  <input type="checkbox" checked={done} aria-label={`${c.book} ${c.chapter} done`} onChange={(e) => plan.setChapterDone(c, e.target.checked)} style={{ width: 22, height: 22, accentColor: 'var(--accent-color)' }} />
                  <Text flex={1} textDecoration={done ? 'line-through' : 'none'} opacity={done ? 0.6 : 1}>{c.book} {c.chapter}</Text>
                  <Button size="sm" variant="outline" borderColor="var(--accent-color)" color="var(--accent-color)" borderRadius="full" onClick={() => { onOpenChapter(c.book, c.chapter); onClose(); }}>Read</Button>
                </Flex>
              );
            })}
          </Box>

          {onListen && reading.length > 0 && <Button mt={3} w="full" bg="var(--accent-color)" color="var(--accent-text-color)" onClick={() => onListen(reading.filter(c => !plan.isChapterDone(c)).length ? reading.filter(c => !plan.isChapterDone(c)) : reading)}>🎧 Listen to this reading</Button>}
          <Flex mt={4} gap={2} wrap="wrap">
            <Button size="sm" variant="ghost" isDisabled={dayIdx <= 0} onClick={() => setShowDay(Math.max(1, (showDay ?? today) - 1))}>← Previous day</Button>
            <Button size="sm" variant="ghost" isDisabled={dayIdx >= days.length - 1} onClick={() => setShowDay(Math.min(days.length, (showDay ?? today) + 1))}>Next day →</Button>
            {showDay && showDay !== today && <Button size="sm" variant="ghost" onClick={() => setShowDay(null)}>Back to today</Button>}
          </Flex>
          <Flex mt={6} gap={2} borderTop="1px solid" borderColor="var(--border-color)" pt={4}>
            <Button size="sm" variant="outline" borderColor="var(--border-color)" onClick={() => setChoosing(true)}>Change plan</Button>
            <Button size="sm" variant="ghost" color="var(--danger-color)" onClick={() => { if (window.confirm('Stop this plan and clear its progress?')) plan.stop(); }}>Stop plan</Button>
          </Flex>
        </Box>
      )}
    </Modal>
  );
};

export default PlansModal;
