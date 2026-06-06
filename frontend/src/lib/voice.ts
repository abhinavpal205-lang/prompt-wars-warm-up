// RealtimeSession setup + transcript capture (GA WebRTC flow, ephemeral token).

import { RealtimeAgent, RealtimeSession } from '@openai/agents-realtime';
import { fetchRealtimeToken } from '../api/client';

export interface CaptionLine {
  role: 'user' | 'assistant';
  text: string;
}

export interface VoiceHandle {
  end: () => Promise<string>; // resolves with the full transcript text
}

interface HistoryItem {
  type: string;
  role?: 'user' | 'assistant' | 'system';
  content?: Array<{ type: string; text?: string; transcript?: string }>;
}

function extractText(item: HistoryItem): string {
  return (item.content ?? [])
    .map((part) => part.transcript ?? part.text ?? '')
    .join(' ')
    .trim();
}

export async function startVoiceSession(
  onCaptions: (lines: CaptionLine[]) => void,
  onStatus: (status: string) => void,
): Promise<VoiceHandle> {
  onStatus('Fetching session token…');
  const token = await fetchRealtimeToken();

  // Instructions are configured server-side when the ephemeral secret is minted.
  const agent = new RealtimeAgent({ name: 'Sous', instructions: '' });
  const session = new RealtimeSession(agent, { model: token.model });

  let transcript: CaptionLine[] = [];
  session.on('history_updated', (history) => {
    transcript = (history as HistoryItem[])
      .filter((item) => item.type === 'message' && item.role !== 'system')
      .map((item) => ({ role: item.role as 'user' | 'assistant', text: extractText(item) }))
      .filter((line) => line.text.length > 0);
    onCaptions(transcript);
  });

  onStatus('Connecting…');
  await session.connect({ apiKey: token.value });
  onStatus('Connected — Sous is listening');

  return {
    end: async () => {
      try {
        session.close();
      } finally {
        onStatus('Session ended');
      }
      return transcript.map((l) => `${l.role}: ${l.text}`).join('\n');
    },
  };
}
