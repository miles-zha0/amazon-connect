import { motion } from 'motion/react';
import { Bot, Mic, Zap } from 'lucide-react';
import type { VoiceMessage } from '../types/connect';

interface VoiceBubbleProps {
  message: VoiceMessage;
  isCallMuted: boolean;
}

function LiveSpeakingDots({
  isAi,
  muted,
}: {
  isAi: boolean;
  muted: boolean;
}) {
  const colorClass = muted
    ? 'bg-[#94A39B]'
    : isAi
      ? 'bg-[#2A8C9E]'
      : 'bg-[#27A66F]';

  const barConfigs = [
    { duration: '0.92s', delay: '0s' },
    { duration: '0.84s', delay: '-0.28s' },
    { duration: '1.02s', delay: '-0.56s' },
  ];

  return (
    <span className="inline-flex items-end gap-[2.5px] h-3.5 mt-1 shrink-0" aria-hidden="true">
      {barConfigs.map((cfg, idx) => (
        <span
          key={idx}
          className={`w-[2.5px] h-full rounded-full ${colorClass} ${
            muted ? 'scale-y-[0.28] transition-transform duration-200' : 'animate-daisy-wave-bar'
          }`}
          style={{
            transformOrigin: 'bottom',
            animationDuration: muted ? undefined : cfg.duration,
            animationDelay: muted ? undefined : cfg.delay,
          }}
        />
      ))}
    </span>
  );
}

export function VoiceBubble({ message, isCallMuted }: VoiceBubbleProps) {
  const isAi = message.role === 'ai';

  const recentlyFinalized =
    !message.isStreaming &&
    !message.interrupted &&
    typeof message.finalizedAt === 'number' &&
    Date.now() - message.finalizedAt < 1200;

  const isStreamingMuted = message.isStreaming && !isAi && isCallMuted;
  const showStatusMeta = message.isStreaming || message.interrupted;

  return (
    <motion.div
      initial={{
        opacity: 0,
        y: 12,
        x: isAi ? -14 : 14,
        scale: 0.98,
      }}
      animate={{
        opacity: 1,
        y: 0,
        x: message.interrupted ? [0, -7, 6, -4, 2, -1, 0] : 0,
        scale: 1,
      }}
      transition={
        message.interrupted
          ? { duration: 0.42, ease: 'easeInOut' }
          : { type: 'spring', stiffness: 400, damping: 30 }
      }
      className={`flex items-start gap-2.5 ${isAi ? 'flex-row' : 'flex-row-reverse'}`}
    >
      {/* Speaker Avatar with Smooth, Zero-Jitter CSS Acoustic Halo */}
      <div className="relative shrink-0 mt-0.5">
        {message.isStreaming && !isStreamingMuted && (
          <>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-1 rounded-full border-[1.5px] animate-daisy-halo-ripple ${
                isAi ? 'border-[#2A8C9E]' : 'border-[#27A66F]'
              }`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-0.5 rounded-full animate-daisy-halo-glow ${
                isAi ? 'bg-[#2A8C9E]' : 'bg-[#27A66F]'
              }`}
            />
          </>
        )}

        <div
          className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border ${
            isAi
              ? 'bg-[#E9F5F7] border-[#C6E2E8] text-[#227C8E]'
              : 'bg-[#E4F6EC] border-[#BCE3CE] text-[#1E8E5D]'
          }`}
        >
          {isAi ? <Bot className="w-4 h-4" /> : <Mic className="w-3.5 h-3.5" />}
        </div>
      </div>

      {/* Clean Pure IM Bubble with Live Real-Time Character Streaming */}
      <div
        className={`flex flex-col max-w-[78%] sm:max-w-[72%] ${
          isAi ? 'items-start' : 'items-end'
        }`}
      >
        <div
          className={`relative overflow-hidden px-4 py-2.5 text-[14.5px] leading-[1.6] text-[#102219] transition-colors ${
            isAi
              ? `rounded-2xl rounded-tl-md bg-white border ${
                  message.interrupted
                    ? 'border-[#F1C57B] bg-[#FFFDF8] shadow-[0_3px_14px_rgba(217,119,6,0.07)]'
                    : message.isStreaming
                      ? 'border-[#89C8D4] shadow-[0_5px_18px_rgba(42,140,158,0.08)]'
                      : 'border-[#E0EDE5]'
                }`
              : `rounded-2xl rounded-tr-md bg-[#E8F7EE] border ${
                  message.isStreaming
                    ? 'border-[#64C496] shadow-[0_5px_18px_rgba(39,166,111,0.11)]'
                    : 'border-[#C9E8D6]'
                }`
          }`}
        >
          {/* Delicate Settle Shimmer on Finalization */}
          {recentlyFinalized && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent animate-daisy-shimmer"
            />
          )}

          <div className="relative z-10 flex items-start gap-2.5">
            {message.isStreaming && (
              <LiveSpeakingDots isAi={isAi} muted={isStreamingMuted} />
            )}

            <p className="whitespace-pre-wrap break-words">
              {message.displayedText}
              {message.interrupted && (
                <span className="text-[#D97706] font-medium ml-0.5">——</span>
              )}
              {message.isStreaming && (
                <span
                  aria-hidden="true"
                  className={`inline-block w-[2px] h-3.5 align-middle ml-1 rounded-full animate-daisy-cursor ${
                    isAi ? 'bg-[#2A8C9E]' : 'bg-[#27A66F]'
                  }`}
                />
              )}
            </p>
          </div>
        </div>

        {/* Minimal Status Footnote (Only shown while live streaming or when interrupted) */}
        {showStatusMeta && (
          <div
            className={`mt-1 px-1 flex items-center gap-1.5 text-[11px] ${
              isAi ? 'justify-start' : 'justify-end'
            }`}
          >
            {message.isStreaming && (
              <span className={isAi ? 'text-[#2A8C9E] font-medium' : 'text-[#1E8E5D] font-medium'}>
                {isStreamingMuted ? '麦克风已静音' : '正在说话 · 实时转写中'}
              </span>
            )}
            {message.interrupted && (
              <span className="inline-flex items-center gap-0.5 font-medium text-[#B45309]">
                <Zap className="w-3 h-3" />
                <span>已被打断</span>
              </span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}


