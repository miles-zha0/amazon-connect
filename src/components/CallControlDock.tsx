import { AnimatePresence, motion } from 'motion/react';
import {
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneOff,
  Play,
  Zap,
} from 'lucide-react';
import type { CallStatus, VoiceRole } from '../types/connect';

interface CallControlDockProps {
  callStatus: CallStatus;
  activeSpeakerRole: VoiceRole | null;
  isMuted: boolean;
  isHeld: boolean;
  canManualBargeIn: boolean;
  onStartCall: () => void;
  onHangUp: () => void;
  onToggleMute: () => void;
  onToggleHold: () => void;
  onManualBargeIn: () => void;
}

function LiveEnergyBars({
  role,
  isMuted,
  isHeld,
}: {
  role: VoiceRole | null;
  isMuted: boolean;
  isHeld: boolean;
}) {
  const isAi = role === 'ai';
  const isUser = role === 'user';
  const colorClass = isHeld
    ? 'bg-[#D97706]/55'
    : isMuted && isUser
      ? 'bg-[#E11D48]/45'
      : isAi
        ? 'bg-[#2A8C9E]'
        : isUser
          ? 'bg-[#27A66F]'
          : 'bg-[#9CB5A7]';

  const barConfigs = [
    { duration: '1.05s', delay: '-0.1s' },
    { duration: '0.88s', delay: '-0.38s' },
    { duration: '0.82s', delay: '-0.62s' },
    { duration: '0.96s', delay: '-0.22s' },
    { duration: '1.08s', delay: '-0.5s' },
  ];

  const active = !isHeld && !(isMuted && isUser) && role !== null;

  return (
    <div className="flex items-center gap-[3px] h-5 w-8 justify-center shrink-0" aria-hidden="true">
      {barConfigs.map((cfg, idx) => (
        <span
          key={idx}
          className={`w-[3px] h-full rounded-full transition-colors duration-200 ${colorClass} ${
            active ? 'animate-daisy-wave-bar' : 'scale-y-[0.22] transition-transform duration-300'
          }`}
          style={{
            transformOrigin: 'center',
            animationDuration: active ? cfg.duration : undefined,
            animationDelay: active ? cfg.delay : undefined,
          }}
        />
      ))}
    </div>
  );
}

export function CallControlDock({
  callStatus,
  activeSpeakerRole,
  isMuted,
  isHeld,
  canManualBargeIn,
  onStartCall,
  onHangUp,
  onToggleMute,
  onToggleHold,
  onManualBargeIn,
}: CallControlDockProps) {
  const isIdle = callStatus === 'idle' || callStatus === 'ended';
  const isConnecting = callStatus === 'connecting';
  const isEnding = callStatus === 'ending';
  const isConnected = callStatus === 'connected' || callStatus === 'on_hold';

  const statusText = isHeld
    ? '通话保持中'
    : isMuted && activeSpeakerRole === 'user'
      ? '我方已静音'
      : activeSpeakerRole === 'ai'
        ? 'AI 正在语音回复...'
        : activeSpeakerRole === 'user'
          ? '我正在语音输入...'
          : '实时语音通话中...';

  return (
    <div className="shrink-0 bg-white border-t border-[#E1ECE5] px-5 sm:px-6 py-4 z-20">
      <div className="max-w-3xl mx-auto flex items-center justify-center min-h-[54px]">
        <AnimatePresence mode="wait">
          {/* IDLE / ENDED STATE: Prominent Light-Green Start Call Button */}
          {isIdle && (
            <motion.div
              key="bar-idle"
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -6 }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              className="relative"
            >
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1.5 rounded-[22px] bg-[#27A66F]/16"
                animate={{ scale: [1, 1.07, 1], opacity: [0.55, 0.14, 0.55] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              />

              <motion.button
                type="button"
                onClick={onStartCall}
                whileHover={{ y: -2, scale: 1.015 }}
                whileTap={{ scale: 0.96 }}
                className="relative overflow-hidden group inline-flex items-center gap-2.5 px-9 py-3.5 rounded-2xl bg-[#27A66F] hover:bg-[#1E8E5D] text-white text-[15px] font-semibold shadow-[0_10px_28px_rgba(39,166,111,0.28)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent skew-x-[-18deg] transition-transform duration-700 group-hover:translate-x-[320%]"
                />
                <Phone className="w-4.5 h-4.5" />
                <span>{callStatus === 'ended' ? '再次开始通话' : '开始通话'}</span>
              </motion.button>
            </motion.div>
          )}

          {/* CONNECTING STATE: Concentric Expanding Green Ripples + Oscillating Handset */}
          {isConnecting && (
            <motion.div
              key="bar-connecting"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="w-full flex items-center justify-between gap-4 px-4 py-2 rounded-2xl bg-[#F4FAF6] border border-[#CBE5D6]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                  {[0, 0.45, 0.9].map((delay) => (
                    <motion.span
                      key={delay}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full border-2 border-[#27A66F]/55"
                      initial={{ scale: 0.85, opacity: 0.8 }}
                      animate={{ scale: 1.95, opacity: 0 }}
                      transition={{
                        duration: 1.5,
                        delay,
                        repeat: Infinity,
                        ease: 'easeOut',
                      }}
                    />
                  ))}
                  <motion.div
                    animate={{ rotate: [-13, 13, -10, 10, 0] }}
                    transition={{ duration: 0.85, repeat: Infinity, repeatDelay: 0.3 }}
                    className="relative z-10 w-10 h-10 rounded-full bg-[#27A66F] text-white flex items-center justify-center"
                  >
                    <Phone className="w-4 h-4" />
                  </motion.div>
                </div>

                <div className="min-w-0">
                  <div className="text-[13.5px] font-semibold text-[#102219] truncate">
                    正在呼叫 Daisybell · Amazon Lex...
                  </div>
                  <div className="text-[12px] text-[#546B5E] truncate">
                    正在建立双向实时音频与转写流
                  </div>
                </div>
              </div>

              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                onClick={onHangUp}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <PhoneOff className="w-4 h-4" />
                <span>取消呼叫</span>
              </motion.button>
            </motion.div>
          )}

          {/* CONNECTED / ON HOLD STATE: Unified IM Live Voice Bar */}
          {isConnected && (
            <motion.div
              key="bar-connected"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              className="w-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-[#F5FAF7] border border-[#D4E7DC]"
            >
              {/* Live Voice Status Indicator */}
              <div className="flex items-center gap-3 min-w-0">
                <LiveEnergyBars
                  role={activeSpeakerRole}
                  isMuted={isMuted}
                  isHeld={isHeld}
                />
                <span className="text-[13.5px] font-medium text-[#102219] truncate">
                  {statusText}
                </span>
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-2 shrink-0 ml-auto">
                {/* Interactive Live Barge-In Button whenever AI is speaking */}
                <AnimatePresence>
                  {canManualBargeIn && !isHeld && (
                    <motion.button
                      key="barge-in-btn"
                      type="button"
                      initial={{ opacity: 0, scale: 0.85, x: 8 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.85, x: 8 }}
                      transition={{ type: 'spring', stiffness: 440, damping: 26 }}
                      whileHover={{ y: -1, scale: 1.02 }}
                      whileTap={{ scale: 0.93 }}
                      onClick={onManualBargeIn}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#F4CE74] text-[#92400E] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Zap className="w-3.5 h-3.5 text-[#D97706]" />
                      <span>插话打断</span>
                    </motion.button>
                  )}
                </AnimatePresence>

                {/* Mute */}
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.93 }}
                  onClick={onToggleMute}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isMuted
                      ? 'bg-[#FCE8EE] text-[#BE123C] border border-[#F7C3D2]'
                      : 'bg-white border border-[#D4E7DC] text-[#102219] hover:bg-[#EAF5EE]'
                  }`}
                >
                  <motion.span
                    key={isMuted ? 'm-off' : 'm-on'}
                    initial={{ scale: 0.75, rotate: -15 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 480, damping: 22 }}
                  >
                    {isMuted ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4 text-[#27A66F]" />
                    )}
                  </motion.span>
                  <span>{isMuted ? '取消静音' : '静音'}</span>
                </motion.button>

                {/* Hold */}
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.93 }}
                  onClick={onToggleHold}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isHeld
                      ? 'bg-[#FEF3C7] text-[#92400E] border border-[#F4CE74]'
                      : 'bg-white border border-[#D4E7DC] text-[#102219] hover:bg-[#EAF5EE]'
                  }`}
                >
                  {isHeld ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4 text-[#546B5E]" />}
                  <span>{isHeld ? '恢复' : '保持'}</span>
                </motion.button>

                {/* Hang Up */}
                <motion.button
                  type="button"
                  whileHover={{ y: -1, scale: 1.02 }}
                  whileTap={{ scale: 0.93 }}
                  onClick={onHangUp}
                  className="inline-flex items-center gap-1.5 px-4.5 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-[13px] font-semibold shadow-[0_6px_16px_rgba(225,29,72,0.24)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PhoneOff className="w-4 h-4" />
                  <span>挂断</span>
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* ENDING STATE */}
          {isEnding && (
            <motion.div
              key="bar-ending"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="px-6 py-2.5 rounded-2xl bg-[#F4FAF6] border border-[#DAE7DF] text-[13.5px] font-medium text-[#546B5E] whitespace-nowrap"
            >
              正在结束通话...
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
