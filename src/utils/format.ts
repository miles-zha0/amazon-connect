import type { ChatEntry } from '../types/connect';

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatVoiceSec(seconds: number): string {
  const safe = Math.max(0.1, seconds);
  return `${safe.toFixed(1)}"`;
}

export function formatClockTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function exportConversationMarkdown(
  entries: ChatEntry[],
  durationSec: number,
  bargeInCount: number
): void {
  const lines: string[] = [
    '# Daisybell-Amazon Lex测试台 — 通话转写记录',
    '',
    `- **导出时间**: ${new Date().toLocaleString('zh-CN', { hour12: false })}`,
    `- **通话时长**: ${formatDuration(durationSec)}`,
    `- **插话打断次数**: ${bargeInCount}`,
    '',
    '---',
    '',
  ];

  for (const entry of entries) {
    if (entry.kind === 'divider') {
      lines.push(`> ${entry.label} (${formatClockTime(entry.timestamp)})`);
      lines.push('');
    } else {
      const speaker = entry.role === 'ai' ? 'Daisybell · Amazon Lex' : '我（测试者）';
      const interruptedTag = entry.interrupted ? ' [已被打断]' : '';
      lines.push(
        `**[${formatClockTime(entry.timestamp)}] ${speaker}** (${formatVoiceSec(entry.durationSec)})${interruptedTag}`
      );
      lines.push(entry.displayedText);
      lines.push('');
    }
  }

  const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  a.href = url;
  a.download = `daisybell-lex-call-${stamp}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
