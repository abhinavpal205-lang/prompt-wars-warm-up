import { useRef, useState } from 'react';
import { startVoiceSession, type CaptionLine, type VoiceHandle } from '../lib/voice';

interface Props {
  onTranscriptReady: (transcript: string) => void;
}

export default function VoiceIntake({ onTranscriptReady }: Props) {
  const [status, setStatus] = useState('Not connected');
  const [captions, setCaptions] = useState<CaptionLine[]>([]);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleRef = useRef<VoiceHandle | null>(null);

  const start = async () => {
    setError(null);
    setCaptions([]);
    try {
      handleRef.current = await startVoiceSession(setCaptions, setStatus);
      setActive(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the voice session.');
      setStatus('Not connected');
    }
  };

  const done = async () => {
    if (!handleRef.current) return;
    const transcript = await handleRef.current.end();
    handleRef.current = null;
    setActive(false);
    if (transcript.trim()) onTranscriptReady(transcript);
    else setError('No speech was captured — try again or use the text form below.');
  };

  return (
    <section aria-labelledby="voice-heading">
      <h2 id="voice-heading">Plan by voice</h2>
      <p className="muted">
        Sous will ask about your meals, servings, budget, pantry and — always — allergies.
      </p>
      <div className="row">
        {!active ? (
          <button className="primary" onClick={start}>
            Start voice planning
          </button>
        ) : (
          <button className="primary" onClick={done}>
            Done — build my plan
          </button>
        )}
        <span role="status" aria-live="polite" className="muted">
          {status}
        </span>
      </div>
      {error && (
        <p role="alert" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      )}
      <div
        aria-live="polite"
        aria-label="Live conversation captions"
        style={{ maxHeight: 220, overflowY: 'auto', marginTop: 'var(--space-3)' }}
      >
        {captions.map((line, i) => (
          <p key={i} style={{ margin: '4px 0' }}>
            <strong>{line.role === 'user' ? 'You' : 'Sous'}:</strong> {line.text}
          </p>
        ))}
      </div>
    </section>
  );
}
