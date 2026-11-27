import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, Download, RotateCcw } from 'lucide-react';
import { formatDuration } from '../utils/format';
import { VoiceBubble } from './VoiceBubble';
import type { CallStatus, ChatEntry } from '../types/connect';

interface TranscriptTimelineProps {
  entries: ChatEntry[];
  callStatus: CallStatus;
  durationSec: number;
  bargeInCount: number;
  isMuted: boolean;
  onExport: () => void;
  onRestart: () => void;
}

export function TranscriptTimeline({
  entries,
  callStatus,
  durationSec,
  bargeInCount,
  isMuted,
  onExport,
  onRestart,
}: TranscriptTimelineProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setIsAtBottom(distance < 80);
  };

  const scrollToBottom = (smooth = true) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
  };

  // Auto-follow live character streaming cleanly
  useEffect(() => {
    if (isAtBottom) {
      scrollToBottom(true);
    }
  }, [entries, isAtBottom]);

  const voiceCount = entries.filter((e) => e.kind === 'voice').length;

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-gradient-to-b from-[#FAFDFA] via-white to-[#FAFDFA] overflow-hidden">
      {/* Hold Wave Banner */}
      <AnimatePresence>
        {callStatus === 'on_hold' && (
          <motion.div
            initial={{ opacity: 0, y: -24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="shrink-0 bg-[#FEF9EC] border-b border-[#F4DFB0] px-6 py-2.5 flex items-center justify-between text-[12.5px] text-[#9A5B13]"
          >
            <span className="font-medium">通话保持中 · 实时语音流与转录已暂停，点击底部可随时恢复</span>
            <svg
              aria-hidden="true"
              className="w-24 h-4 text-[#D97706]/50 shrink-0"
              viewBox="0 0 120 20"
              fill="none"
            >
              <path
                d="M0 10 Q15 2 30 10 T60 10 T90 10 T120 10"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scrollable IM Chat Flow */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-5 sm:px-7 py-4"
      >
        <div className="max-w-3xl mx-auto">
          {entries.length === 0 && callStatus === 'idle' ? (
            /* Serene Idle Welcome Canvas */
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="min-h-[420px] flex flex-col items-center justify-center text-center py-10"
            >
              <div className="relative w-28 h-28 flex items-center justify-center mb-7">
                <motion.div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[#E5F6EC]"
                  animate={{ scale: [1, 1.24, 1], opacity: [0.7, 0.16, 0.7] }}
                  transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.div
                  aria-hidden="true"
                  className="absolute inset-3 rounded-full border border-[#B7E3CA]"
                  animate={{ scale: [1, 1.12, 1], opacity: [0.85, 0.35, 0.85] }}
                  transition={{ duration: 3.6, delay: 0.45, repeat: Infinity, ease: 'easeInOut' }}
                />
                <div className="relative z-10 w-16 h-16 rounded-[22px] bg-white border border-[#C8E6D5] shadow-[0_10px_30px_rgba(39,166,111,0.14)] flex items-center justify-center">
                  <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="text-[#27A66F]"
                  >
                    <path
                      d="M3 12C5.4 12 6.2 5.5 8.8 5.5C11.4 5.5 12.2 18.5 14.8 18.5C17.2 18.5 17.8 9 20 9C21 9 21.5 12 22 12"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>

              <h1 className="text-[22px] font-semibold text-[#102219] tracking-tight text-balance">
                点击下方「开始通话」，体验实时语音对话
              </h1>
              <p className="mt-3 text-[14px] text-[#546B5E] max-w-md leading-relaxed">
                左侧为 Amazon Lex 实时转写回复，右侧为我的实时语音转写输入。通话中将自动呈现完整多轮对话与打断交互，AI 说话时您也可随时点击「插话打断」。
              </p>
            </motion.div>
          ) : (
            <div className="space-y-3.5 pb-3">
              {/* Connecting State Placeholder in Chat Canvas */}
              {entries.length === 0 && callStatus === 'connecting' && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="py-20 flex flex-col items-center text-center"
                >
                  <div className="relative w-16 h-16 flex items-center justify-center mb-4">
                    {[0, 0.4, 0.8].map((delay) => (
                      <motion.span
                        key={delay}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border-2 border-[#27A66F]/55"
                        initial={{ scale: 0.75, opacity: 0.85 }}
                        animate={{ scale: 2.1, opacity: 0 }}
                        transition={{ duration: 1.5, delay, repeat: Infinity, ease: 'easeOut' }}
                      />
                    ))}
                    <div className="relative z-10 w-12 h-12 rounded-full bg-[#E6F6ED] text-[#27A66F] flex items-center justify-center font-semibold text-[13px]">
                      Lex
                    </div>
                  </div>
                  <p className="text-[14px] font-medium text-[#102219]">
                    正在连接 Daisybell · Amazon Lex 语音通道...
                  </p>
                </motion.div>
              )}

              {/* Chat Entries (Voice Bubbles + Lifecycle Dividers) */}
              <AnimatePresence initial={false}>
                {entries.map((entry) => {
                  if (entry.kind === 'divider') {
                    return (
                      <motion.div
                        key={entry.id}
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.24 }}
                        className="flex items-center justify-center gap-3 py-1"
                      >
                        <span className="h-px flex-1 bg-[#E6F0EA]" />
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#6B8275] whitespace-nowrap">
                          <span>{entry.label}</span>
                        </span>
                        <span className="h-px flex-1 bg-[#E6F0EA]" />
                      </motion.div>
                    );
                  }

                  return (
                    <VoiceBubble
                      key={entry.id}
                      message={entry}
                      isCallMuted={isMuted}
                    />
                  );
                })}
              </AnimatePresence>

              {/* Call Ended Summary Footer Card */}
              <AnimatePresence>
                {callStatus === 'ended' && voiceCount > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 16, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                    className="mt-6 rounded-2xl bg-[#F4FAF6] border border-[#D4E8DC] px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="text-[13.5px] font-semibold text-[#102219]">
                        本次通话测试已完成
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[12.5px] text-[#546B5E] font-mono tabular-nums">
                        <span>时长 {formatDuration(durationSec)}</span>
                        <span aria-hidden="true">·</span>
                        <span>共 {voiceCount} 条语音</span>
                        <span aria-hidden="true">·</span>
                        <span>打断 {bargeInCount} 次</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={onExport}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#D2E4D9] hover:border-[#27A66F] text-[12.5px] font-medium text-[#102219] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5 text-[#27A66F]" />
                        <span>导出转写</span>
                      </button>
                      <button
                        type="button"
                        onClick={onRestart}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#27A66F] hover:bg-[#1E8E5D] text-white text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>再测一次</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Floating Scroll-to-Bottom Button */}
      <AnimatePresence>
        {!isAtBottom && entries.length > 0 && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
            onClick={() => scrollToBottom(true)}
            className="absolute bottom-5 right-6 z-20 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#CBE4D5] shadow-[0_6px_20px_rgba(16,34,25,0.09)] text-[12.5px] font-medium text-[#1E8E5D] hover:bg-[#F3FAF6] cursor-pointer"
          >
            <ArrowDown className="w-3.5 h-3.5" />
            <span>回到最新语音</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
