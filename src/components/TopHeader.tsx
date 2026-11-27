import { motion } from 'motion/react';
import { Download, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { formatDuration } from '../utils/format';
import type { CallStatus, VoiceRole } from '../types/connect';

interface TopHeaderProps {
  callStatus: CallStatus;
  durationSec: number;
  activeSpeakerRole: VoiceRole | null;
  soundEnabled: boolean;
  hasMessages: boolean;
  onToggleSound: () => void;
  onExport: () => void;
  onReset: () => void;
}

function getStatusCopy(status: CallStatus, speakerRole: VoiceRole | null): string {
  if (status === 'connecting') return '正在接通中...';
  if (status === 'on_hold') return '通话保持中';
  if (status === 'ending') return '正在挂断...';
  if (status === 'ended') return '通话已结束';
  if (status === 'connected') {
    if (speakerRole === 'ai') return 'AI 正在说话';
    if (speakerRole === 'user') return '我正在说话';
    return '实时通话中';
  }
  return '待命 · 点击开始通话';
}

export function TopHeader({
  callStatus,
  durationSec,
  activeSpeakerRole,
  soundEnabled,
  hasMessages,
  onToggleSound,
  onExport,
  onReset,
}: TopHeaderProps) {
  const isLive =
    callStatus === 'connecting' || callStatus === 'connected' || callStatus === 'on_hold';
  const isAiSpeaking = callStatus === 'connected' && activeSpeakerRole === 'ai';

  return (
    <header className="h-[68px] shrink-0 bg-white/95 backdrop-blur-md border-b border-[#E1ECE5] px-6 flex items-center justify-between gap-6 z-20">
      {/* Zone 1: Brand Wordmark & Subtle Live Avatar Ring */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <div className="relative w-9 h-9 rounded-2xl bg-[#E6F6ED] border border-[#C4E7D4] flex items-center justify-center shrink-0">
          {isAiSpeaking && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-0.5 rounded-2xl border-[1.5px] border-[#27A66F] animate-daisy-halo-ripple"
            />
          )}
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            className="text-[#27A66F]"
          >
            <path
              d="M3.5 12C5.8 12 6.5 6 8.8 6C11.1 6 11.9 18 14.2 18C16.5 18 17.2 9 19.3 9C20.4 9 21 12 22 12"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <span className="text-[15.5px] font-semibold tracking-tight text-[#102219] whitespace-nowrap shrink-0">
          Daisybell-Amazon Lex测试台
        </span>
      </div>

      {/* Zone 2: Clean Unboxed Live Status & Tabular Timer (Zero-Pill) */}
      <div className="hidden sm:flex items-center gap-2.5 text-[13px] text-[#546B5E] min-w-0">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
          {isLive && (
            <motion.span
              className={`w-1.5 h-1.5 rounded-full ${
                callStatus === 'on_hold'
                  ? 'bg-[#D97706]'
                  : activeSpeakerRole === 'ai'
                    ? 'bg-[#2A8C9E]'
                    : 'bg-[#27A66F]'
              }`}
              animate={{ scale: [1, 1.45, 1], opacity: [1, 0.45, 1] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
          <span
            className={
              callStatus === 'on_hold'
                ? 'text-[#B45309] font-medium'
                : isLive
                  ? 'text-[#1B8A5A] font-medium'
                  : 'text-[#546B5E]'
            }
          >
            {getStatusCopy(callStatus, activeSpeakerRole)}
          </span>
        </span>

        {(isLive || durationSec > 0) && (
          <>
            <span aria-hidden="true" className="text-[#BDD0C5]">
              ·
            </span>
            <span className="font-mono tabular-nums font-medium text-[#102219] whitespace-nowrap shrink-0">
              {formatDuration(durationSec)}
            </span>
          </>
        )}
      </div>

      {/* Zone 3: Quiet Utility Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={onToggleSound}
          title={soundEnabled ? '关闭通话提示音' : '开启通话提示音'}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[#546B5E] hover:text-[#102219] hover:bg-[#EFF6F2] transition-colors cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4 text-[#27A66F]" /> : <VolumeX className="w-4 h-4" />}
        </motion.button>

        {hasMessages && !isLive && (
          <>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onReset}
              title="清空当前对话"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#546B5E] hover:text-[#102219] hover:bg-[#EFF6F2] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={onExport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EDF6F1] hover:bg-[#DFF0E6] text-[#143524] text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-[#27A66F]" />
              <span>导出记录</span>
            </motion.button>
          </>
        )}
      </div>
    </header>
  );
}
