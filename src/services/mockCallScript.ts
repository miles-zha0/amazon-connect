import type { VoiceRole } from '../types/connect';

export interface ScriptedTurn {
  id: string;
  role: VoiceRole;
  text: string;
  charDelayMs: number;
  pauseAfterMs: number;
  intentTag?: string;
  /**
   * When set, this AI turn will be naturally interrupted by the next user turn
   * right after `interruptAtChar` characters have streamed in.
   */
  interruptAtChar?: number;
}

export const COMPLETE_CALL_SCRIPT: ScriptedTurn[] = [
  {
    id: 'turn-1',
    role: 'ai',
    text: '您好，欢迎致电 Daisybell 智能语音服务，我是 Amazon Lex 助理。请问今天有什么可以帮您的？',
    charDelayMs: 72,
    pauseAfterMs: 750,
    intentTag: 'WelcomeGreeting',
  },
  {
    id: 'turn-2',
    role: 'user',
    text: '你好，我明天早上八点从上海飞北京的航班临时有事赶不上，想帮我改签一下。',
    charDelayMs: 68,
    pauseAfterMs: 650,
  },
  {
    id: 'turn-3',
    role: 'ai',
    text: '好的，已经定位到您尾号 8421 的订单，原航班为明日 08:15 虹桥至首都机场。根据客票退改规则，经济舱在起飞前四小时以外办理变更可免收基础手续费，但如新航班存在舱位差价则需要补齐差额，同时您的随行托运行李额将自动平移至新客票……',
    charDelayMs: 66,
    pauseAfterMs: 220,
    intentTag: 'CheckFlightPolicy',
    interruptAtChar: 62, // Natural real-time Barge-In moment!
  },
  {
    id: 'turn-4',
    role: 'user',
    text: '等一下，条款就不用念了，你直接帮我改到明天上午十点半左右那班就行，有靠窗位置吗？',
    charDelayMs: 64,
    pauseAfterMs: 700,
  },
  {
    id: 'turn-5',
    role: 'ai',
    text: '明白，已跳过条款播报。为您查到明日 10:35 起飞的 CA1518 航班目前有余票，且无需补差价，还剩 16A 靠窗座位，是否现在为您锁定并出票？',
    charDelayMs: 68,
    pauseAfterMs: 750,
    intentTag: 'RebookFlight · SlotFilled',
  },
  {
    id: 'turn-6',
    role: 'user',
    text: '太好了，就帮我定 16A 吧，顺便把电子行程单发到我手机短信里。',
    charDelayMs: 66,
    pauseAfterMs: 680,
  },
  {
    id: 'turn-7',
    role: 'ai',
    text: '已经为您改签至明日 10:35 的 CA1518 次航班，座位 16A 已锁定，新的电子行程单短信也已发送至您的预留手机号。请问还有其他需要帮忙的吗？',
    charDelayMs: 66,
    pauseAfterMs: 720,
    intentTag: 'ConfirmAndNotify',
  },
  {
    id: 'turn-8',
    role: 'user',
    text: '没有了，非常清楚，谢谢你，再见。',
    charDelayMs: 72,
    pauseAfterMs: 550,
  },
  {
    id: 'turn-9',
    role: 'ai',
    text: '不客气，祝您明天旅途顺利，再见！',
    charDelayMs: 75,
    pauseAfterMs: 900,
    intentTag: 'EndConversation',
  },
];

export const MANUAL_BARGE_IN_LINES = [
  {
    user: '不好意思打断一下，我这边直接说核心需求吧，帮我加快办理。',
    ai: '没问题，已立即停止刚才的播报，马上直接为您处理当前步骤。',
  },
  {
    user: '先停一下，我想先确认改签之后原来选的餐食还会保留吗？',
    ai: '好的，已经停下为您核实：您的特殊餐食偏好会自动同步至新航班，无需重新申请。',
  },
  {
    user: '等一下，这个我清楚了，直接进入下一步确认吧。',
    ai: '收到，已跳过说明，直接为您推进下一步确认。',
  },
];

/**
 * Generates an organic multi-bar speech envelope (28 bars) seeded by text length & role.
 */
export function generateOrganicWaveform(barCount = 28): number[] {
  const bars: number[] = [];
  for (let i = 0; i < barCount; i += 1) {
    const pos = i / (barCount - 1);
    const envelope = Math.sin(pos * Math.PI); // Taper naturally at start & end
    const cadence = 0.45 + 0.55 * Math.abs(Math.sin(i * 0.72 + Math.random() * 1.4));
    const height = Math.max(0.16, Math.min(1, 0.16 + envelope * cadence * 0.84));
    bars.push(Number(height.toFixed(2)));
  }
  return bars;
}
