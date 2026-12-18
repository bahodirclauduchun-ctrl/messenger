import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Pause, Play } from 'lucide-react';
import { waveform } from '../lib/waveform';
import { formatDuration } from '../lib/time';
import { t } from '../locales';

interface VoiceMessageProps {
  id: string;
  duration: number;
  isMine?: boolean;
}

const BAR_COUNT = 40;

/** Ovozli xabar (demo: haqiqiy audio yo'q, ijro simulyatsiya qilinadi) */
export function VoiceMessage({ id, duration, isMine = false }: VoiceMessageProps) {
  const bars = useMemo(() => waveform(id, BAR_COUNT), [id]);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);

  const seek = (value: number) => {
    const v = Math.min(0.999, Math.max(0, value));
    progressRef.current = v;
    setProgress(v);
  };

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const next = progressRef.current + (now - prev) / 1000 / duration;
      prev = now;
      if (next >= 1) {
        progressRef.current = 0;
        setProgress(0);
        setPlaying(false);
        return;
      }
      progressRef.current = next;
      setProgress(next);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration]);

  const onWaveClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    seek((e.clientX - rect.left) / rect.width);
  };

  const onWaveKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = 5 / duration;
    if (e.key === 'ArrowRight') seek(progress + step);
    else if (e.key === 'ArrowLeft') seek(progress - step);
    else if (e.key === 'Home') seek(0);
    else if (e.key === ' ' || e.key === 'Enter') setPlaying((p) => !p);
    else return;
    e.preventDefault();
  };

  const playedIndex = progress * BAR_COUNT;
  const elapsed = progress * duration;
  const showElapsed = playing || progress > 0;

  return (
    <div
      className={`flex min-w-[250px] items-center gap-3 rounded-xl px-2.5 py-2 ${
        isMine ? 'rounded-tr-md bg-accent' : 'rounded-tl-md bg-field'
      }`}
    >
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? t.voice.pause : t.voice.play}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-app shadow-md transition-transform duration-150 hover:scale-105 active:scale-95"
      >
        {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" className="ml-0.5" />}
      </button>

      <div
        role="slider"
        tabIndex={0}
        aria-label={t.voice.progress}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(elapsed)}
        aria-valuetext={`${formatDuration(elapsed)} / ${formatDuration(duration)}`}
        onClick={onWaveClick}
        onKeyDown={onWaveKey}
        className="flex h-8 flex-1 cursor-pointer items-center gap-[2px] rounded-md"
      >
        {bars.map((h, i) => {
          const played = i < playedIndex;
          const isHead = playing && Math.floor(playedIndex) === i;
          return (
            <span
              key={i}
              className={`w-[3px] shrink-0 rounded-full transition-[background-color,transform] duration-150 ${
                isMine ? (played ? 'bg-white' : 'bg-white/40') : played ? 'bg-accent' : 'bg-accent-soft/35'
              } ${isHead ? 'scale-y-125' : ''} ${playing && played ? 'animate-[pulse_1.4s_ease-in-out_infinite]' : ''}`}
              style={{ height: `${Math.round(h * 100)}%`, animationDelay: `${(i % 6) * 90}ms` }}
            />
          );
        })}
      </div>

      <span className={`w-9 shrink-0 text-right text-xs tabular-nums ${isMine ? 'text-white/85' : 'text-muted'}`}>
        {formatDuration(showElapsed ? elapsed : duration)}
      </span>
    </div>
  );
}
