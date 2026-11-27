import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { CallControlDock } from './components/CallControlDock';
import { TopHeader } from './components/TopHeader';
import { TranscriptTimeline } from './components/TranscriptTimeline';
import { callSfx } from './services/callSoundEffects';
import {
  COMPLETE_CALL_SCRIPT,
  MANUAL_BARGE_IN_LINES,
  generateOrganicWaveform,
  type ScriptedTurn,
} from './services/mockCallScript';
import type { CallStatus, ChatEntry, VoiceRole } from './types/connect';
import { exportConversationMarkdown } from './utils/format';

interface PlaybackRuntime {
  queue: ScriptedTurn[];
  turnIndex: number;
  charIndex: number;
  activeMessageId: string | null;
  phase: 'idle' | 'connecting' | 'streaming' | 'pausing';
  manualBargeIndex: number;
}

export default function App() {
  const [callStatus, setCallStatus] = useState<CallStatus>('idle');
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [durationSec, setDurationSec] = useState(0);
  const [bargeInCount, setBargeInCount] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isHeld, setIsHeld] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeSpeakerRole, setActiveSpeakerRole] = useState<VoiceRole | null>(null);

  const runtimeRef = useRef<PlaybackRuntime>({
    queue: [],
    turnIndex: 0,
    charIndex: 0,
    activeMessageId: null,
    phase: 'idle',
    manualBargeIndex: 0,
  });

  const stepTimerRef = useRef<number | null>(null);
  const callStatusRef = useRef<CallStatus>(callStatus);
  const isHeldRef = useRef(isHeld);
  const isMutedRef = useRef(isMuted);

  callStatusRef.current = callStatus;
  isHeldRef.current = isHeld;
  isMutedRef.current = isMuted;

  const clearStepTimer = useCallback(() => {
    if (stepTimerRef.current !== null) {
      window.clearTimeout(stepTimerRef.current);
      stepTimerRef.current = null;
    }
  }, []);

  // Call duration timer (pauses cleanly when on hold)
  useEffect(() => {
    if (callStatus !== 'connected') return;
    const id = window.setInterval(() => {
      setDurationSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [callStatus]);

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      clearStepTimer();
    };
  }, [clearStepTimer]);

  const finishCallGracefully = useCallback(
    (canceledBeforeConnect = false) => {
      clearStepTimer();
      runtimeRef.current.phase = 'idle';
      runtimeRef.current.activeMessageId = null;
      setActiveSpeakerRole(null);
      setIsHeld(false);
      setIsMuted(false);

      if (canceledBeforeConnect) {
        setCallStatus('idle');
        return;
      }

      setCallStatus('ending');
      callSfx.playHangUpTone();

      // Freeze any currently streaming bubble smoothly
      const now = Date.now();
      setEntries((prev) =>
        prev.map((entry) =>
          entry.kind === 'voice' && entry.isStreaming
            ? { ...entry, isStreaming: false, finalizedAt: now }
            : entry
        )
      );

      stepTimerRef.current = window.setTimeout(() => {
        setEntries((prev) => [
          ...prev,
          {
            kind: 'divider',
            id: `div-end-${Date.now()}`,
            variant: 'ended',
            label: '通话已结束',
            timestamp: Date.now(),
          },
        ]);
        setCallStatus('ended');
      }, 420);
    },
    [clearStepTimer]
  );

  // Core turn & character-by-character streaming scheduler
  const scheduleNextTick = useCallback(
    (delayMs: number) => {
      clearStepTimer();
      stepTimerRef.current = window.setTimeout(() => {
        if (callStatusRef.current !== 'connected' || isHeldRef.current) {
          return;
        }

        const rt = runtimeRef.current;
        const currentTurn = rt.queue[rt.turnIndex];
        if (!currentTurn) {
          finishCallGracefully(false);
          return;
        }

        // Pause user turn cleanly while muted
        if (currentTurn.role === 'user' && isMutedRef.current) {
          setActiveSpeakerRole('user');
          scheduleNextTick(260);
          return;
        }

        // Start a brand-new IM voice bubble if not yet created for this turn
        if (rt.phase !== 'streaming' || !rt.activeMessageId) {
          const msgId = `voice-${Date.now()}-${rt.turnIndex}`;
          const targetDurationSec = Math.max(
            1.4,
            Number(((currentTurn.text.length * currentTurn.charDelayMs) / 1000).toFixed(1))
          );

          rt.activeMessageId = msgId;
          rt.charIndex = 0;
          rt.phase = 'streaming';

          setActiveSpeakerRole(currentTurn.role);
          setEntries((prev) => [
            ...prev,
            {
              kind: 'voice',
              id: msgId,
              role: currentTurn.role,
              fullText: currentTurn.text,
              displayedText: '',
              isStreaming: true,
              interrupted: false,
              durationSec: 0.1,
              targetDurationSec,
              waveform: generateOrganicWaveform(28),
              timestamp: Date.now(),
              intentTag: currentTurn.intentTag,
            },
          ]);
        }

        const nextCharIndex = rt.charIndex + 1;
        const nextText = currentTurn.text.slice(0, nextCharIndex);
        const progress = nextCharIndex / Math.max(1, currentTurn.text.length);
        const targetDuration = Math.max(
          1.4,
          (currentTurn.text.length * currentTurn.charDelayMs) / 1000
        );
        const liveDuration = Math.max(0.2, Number((targetDuration * progress).toFixed(1)));

        rt.charIndex = nextCharIndex;

        // Check scripted natural Barge-In moment (mark directly on the interrupted bubble only)
        if (
          currentTurn.role === 'ai' &&
          typeof currentTurn.interruptAtChar === 'number' &&
          nextCharIndex >= currentTurn.interruptAtChar
        ) {
          const interruptedId = rt.activeMessageId;
          rt.activeMessageId = null;
          rt.turnIndex += 1;
          rt.charIndex = 0;
          rt.phase = 'pausing';

          callSfx.playBargeInTick();
          setBargeInCount((c) => c + 1);
          setActiveSpeakerRole('user');

          setEntries((prev) =>
            prev.map((item) =>
              item.kind === 'voice' && item.id === interruptedId
                ? {
                    ...item,
                    displayedText: nextText,
                    durationSec: liveDuration,
                    isStreaming: false,
                    interrupted: true,
                  }
                : item
            )
          );

          scheduleNextTick(220);
          return;
        }

        // Check if current turn finished naturally
        const reachedEnd = nextCharIndex >= currentTurn.text.length;
        const activeId = rt.activeMessageId;
        const now = Date.now();

        setEntries((prev) =>
          prev.map((item) =>
            item.kind === 'voice' && item.id === activeId
              ? {
                  ...item,
                  displayedText: nextText,
                  durationSec: liveDuration,
                  isStreaming: !reachedEnd,
                  finalizedAt: reachedEnd ? now : undefined,
                }
              : item
          )
        );

        if (reachedEnd) {
          rt.activeMessageId = null;
          rt.turnIndex += 1;
          rt.charIndex = 0;
          rt.phase = 'pausing';
          setActiveSpeakerRole(null);
          scheduleNextTick(currentTurn.pauseAfterMs);
        } else {
          // Natural cadence: slight pause on Chinese punctuation
          const lastChar = nextText.slice(-1);
          const punctuationBonus = /[，。？！、：]/.test(lastChar) ? 130 : 0;
          const jitter = Math.round((Math.random() - 0.5) * 26);
          scheduleNextTick(Math.max(35, currentTurn.charDelayMs + jitter + punctuationBonus));
        }
      }, delayMs);
    },
    [clearStepTimer, finishCallGracefully]
  );

  // Start complete mock call
  const handleStartCall = useCallback(() => {
    clearStepTimer();
    setEntries([]);
    setDurationSec(0);
    setBargeInCount(0);
    setIsMuted(false);
    setIsHeld(false);
    setActiveSpeakerRole(null);
    setCallStatus('connecting');

    runtimeRef.current = {
      queue: COMPLETE_CALL_SCRIPT.map((turn) => ({ ...turn })),
      turnIndex: 0,
      charIndex: 0,
      activeMessageId: null,
      phase: 'connecting',
      manualBargeIndex: 0,
    };

    stepTimerRef.current = window.setTimeout(() => {
      callSfx.playConnectChime();
      setCallStatus('connected');
      callStatusRef.current = 'connected';
      runtimeRef.current.phase = 'pausing';
      setEntries([
        {
          kind: 'divider',
          id: `div-conn-${Date.now()}`,
          variant: 'connected',
          label: '通话已接通',
          timestamp: Date.now(),
        },
      ]);
      scheduleNextTick(420);
    }, 1500);
  }, [clearStepTimer, scheduleNextTick]);

  // Hang up active or connecting call
  const handleHangUp = useCallback(() => {
    const wasConnecting = callStatusRef.current === 'connecting';
    finishCallGracefully(wasConnecting);
  }, [finishCallGracefully]);

  // Toggle mute
  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  // Toggle hold & cleanly resume right where character streaming paused
  const handleToggleHold = useCallback(() => {
    setIsHeld((prevHeld) => {
      const nextHeld = !prevHeld;
      isHeldRef.current = nextHeld;
      if (nextHeld) {
        clearStepTimer();
        setCallStatus('on_hold');
        setActiveSpeakerRole(null);
      } else {
        setCallStatus('connected');
        callStatusRef.current = 'connected';
        scheduleNextTick(260);
      }
      return nextHeld;
    });
  }, [clearStepTimer, scheduleNextTick]);

  // Interactive manual Barge-In whenever AI is currently speaking
  const handleManualBargeIn = useCallback(() => {
    const rt = runtimeRef.current;
    const currentTurn = rt.queue[rt.turnIndex];
    if (
      callStatusRef.current !== 'connected' ||
      isHeldRef.current ||
      !currentTurn ||
      currentTurn.role !== 'ai' ||
      !rt.activeMessageId
    ) {
      return;
    }

    clearStepTimer();
    const interruptedId = rt.activeMessageId;
    const template =
      MANUAL_BARGE_IN_LINES[rt.manualBargeIndex % MANUAL_BARGE_IN_LINES.length];
    rt.manualBargeIndex += 1;

    callSfx.playBargeInTick();
    setBargeInCount((c) => c + 1);
    setActiveSpeakerRole('user');

    setEntries((prev) =>
      prev.map((item) =>
        item.kind === 'voice' && item.id === interruptedId
          ? { ...item, isStreaming: false, interrupted: true }
          : item
      )
    );

    // Inject immediate user barge-in turn + AI natural acknowledgement right after current turn
    const insertedTurns: ScriptedTurn[] = [
      {
        id: `manual-user-${Date.now()}`,
        role: 'user',
        text: template.user,
        charDelayMs: 62,
        pauseAfterMs: 520,
      },
      {
        id: `manual-ai-${Date.now()}`,
        role: 'ai',
        text: template.ai,
        charDelayMs: 66,
        pauseAfterMs: 680,
        intentTag: 'BargeInHandled',
      },
    ];

    const insertPosition = rt.turnIndex + 1;
    rt.queue.splice(insertPosition, 0, ...insertedTurns);
    rt.turnIndex = insertPosition;
    rt.charIndex = 0;
    rt.activeMessageId = null;
    rt.phase = 'pausing';

    scheduleNextTick(200);
  }, [clearStepTimer, scheduleNextTick]);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      callSfx.setEnabled(next);
      return next;
    });
  }, []);

  const handleExport = useCallback(() => {
    exportConversationMarkdown(entries, durationSec, bargeInCount);
  }, [bargeInCount, durationSec, entries]);

  const handleReset = useCallback(() => {
    clearStepTimer();
    runtimeRef.current.phase = 'idle';
    setEntries([]);
    setDurationSec(0);
    setBargeInCount(0);
    setCallStatus('idle');
    setActiveSpeakerRole(null);
  }, [clearStepTimer]);

  const canManualBargeIn =
    callStatus === 'connected' &&
    activeSpeakerRole === 'ai' &&
    entries.some((e) => e.kind === 'voice' && e.role === 'ai' && e.isStreaming && e.displayedText.length >= 6);

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-screen w-screen overflow-hidden bg-[#EFF6F2] flex items-center justify-center md:p-4">
        {/* Centered Luminous Light-Green IM Voice Window */}
        <div className="w-full h-full max-w-[960px] bg-white md:rounded-[26px] md:border md:border-[#D6E6DD] md:shadow-[0_20px_60px_rgba(16,42,28,0.07)] flex flex-col overflow-hidden">
          <TopHeader
            callStatus={callStatus}
            durationSec={durationSec}
            activeSpeakerRole={activeSpeakerRole}
            soundEnabled={soundEnabled}
            hasMessages={entries.length > 0}
            onToggleSound={handleToggleSound}
            onExport={handleExport}
            onReset={handleReset}
          />

          <TranscriptTimeline
            entries={entries}
            callStatus={callStatus}
            durationSec={durationSec}
            bargeInCount={bargeInCount}
            isMuted={isMuted}
            onExport={handleExport}
            onRestart={handleStartCall}
          />

          <CallControlDock
            callStatus={callStatus}
            activeSpeakerRole={activeSpeakerRole}
            isMuted={isMuted}
            isHeld={isHeld}
            canManualBargeIn={canManualBargeIn}
            onStartCall={handleStartCall}
            onHangUp={handleHangUp}
            onToggleMute={handleToggleMute}
            onToggleHold={handleToggleHold}
            onManualBargeIn={handleManualBargeIn}
          />
        </div>
      </div>
    </MotionConfig>
  );
}
