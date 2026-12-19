import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ANIMATIONS, MUSCLE_LABELS } from '../data/animations';
import { blendFront, blendSide, interpolateSide, ease, type FrontPose, type SidePose } from '../lib/animation';
import AnimationScene from './AnimationScene';
import Icon from './ui/Icon';

interface Props {
  /** Слаг упражнения — он же ключ в ANIMATIONS. */
  animationId: string;
  idPrefix?: string;
}

interface FrameState {
  pose: SidePose | FrontPose;
  phase: 0 | 1;
  /** Доля прохождения текущей фазы (0..1), для подсветки прогресса. */
  phaseProgress: number;
  moving: boolean;
}

function frameAt(slug: string, time: number): FrameState {
  const config = ANIMATIONS[slug];
  const [f0, f1] = config.frames as [SidePose & FrontPose, SidePose & FrontPose];
  const [d0, d1] = config.durations;
  const hold = config.hold ?? 450;
  const total = d0 + hold + d1 + hold;
  const t = ((time % total) + total) % total;

  const mix = (a: typeof f0, b: typeof f0, k: number) => {
    const e = ease(k);
    const pinned = config.view === 'side' && config.pinFeet !== false;
    const pose = config.view === 'side' ? (pinned ? interpolateSide(a, b, e) : blendSide(a, b, e)) : blendFront(a, b, e);
    return pose as SidePose | FrontPose;
  };

  if (t < d0) {
    return { pose: mix(f0, f1, t / d0), phase: 0, phaseProgress: t / d0, moving: true };
  }
  if (t < d0 + hold) {
    return { pose: f1 as SidePose | FrontPose, phase: 0, phaseProgress: 1, moving: false };
  }
  if (t < d0 + hold + d1) {
    const local = (t - d0 - hold) / d1;
    return { pose: mix(f1, f0, local), phase: 1, phaseProgress: local, moving: true };
  }
  return { pose: f0 as SidePose | FrontPose, phase: 1, phaseProgress: 1, moving: false };
}

function totalDuration(slug: string): number {
  const config = ANIMATIONS[slug];
  return config.durations[0] + config.durations[1] + (config.hold ?? 450) * 2;
}

export default function ExerciseAnimation({ animationId, idPrefix = 'live' }: Props) {
  const config = ANIMATIONS[animationId];
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [hydrated, setHydrated] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number>(0);
  const autoRef = useRef(true);
  const reducedRef = useRef(false);

  const total = useMemo(() => (config ? totalDuration(animationId) : 1), [animationId, config]);

  useEffect(() => {
    setHydrated(true);
    if (!config) return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedRef.current = mql.matches;
    if (!mql.matches) setPlaying(true);
    const onChange = (event: MediaQueryListEvent) => {
      reducedRef.current = event.matches;
      if (event.matches) setPlaying(false);
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [config]);

  // Пауза, когда сцена вне экрана; автозапуск при появлении.
  useEffect(() => {
    if (!hydrated || !config || !rootRef.current) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          if (autoRef.current && !reducedRef.current) setPlaying(true);
        } else {
          setPlaying(false);
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(rootRef.current);
    return () => observer.disconnect();
  }, [hydrated, config]);

  useEffect(() => {
    if (!playing || !config) return;
    lastRef.current = 0;
    const tick = (now: number) => {
      if (!lastRef.current) lastRef.current = now;
      const dt = Math.min(120, now - lastRef.current);
      lastRef.current = now;
      setTime((prev) => (prev + dt * speed) % total);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastRef.current = 0;
    };
  }, [playing, speed, total, config]);

  const togglePlay = useCallback(() => {
    if (playing) {
      autoRef.current = false;
      setPlaying(false);
    } else {
      autoRef.current = true;
      setPlaying(true);
    }
  }, [playing]);

  const restart = useCallback(() => {
    autoRef.current = true;
    setTime(0);
    if (!reducedRef.current) setPlaying(true);
  }, []);

  const showPhase = useCallback(
    (index: 0 | 1) => {
      const [d0, d1] = config.durations;
      const hold = config.hold ?? 450;
      autoRef.current = false;
      setPlaying(false);
      setTime(index === 0 ? d0 + hold * 0.45 : d0 + hold + d1 + hold * 0.45);
    },
    [config],
  );

  if (!config) return null;

  const state = frameAt(animationId, time);
  const [d0] = config.durations;
  const hold = config.hold ?? 450;
  const progress = Math.min(100, Math.max(0, (time / total) * 100));

  return (
    <div
      className={`exanim${playing ? ' is-playing' : ''}`}
      ref={rootRef}
      data-animation={animationId}
      data-phase={state.phase + 1}
      data-hydrated={hydrated ? 'true' : 'false'}
    >
      <div className="exanim__stage">
        <AnimationScene config={config} pose={state.pose} playing={playing} idPrefix={idPrefix} />
      </div>

      <div className="exanim__controls">
        <button type="button" className="exanim__btn exanim__btn--play" onClick={togglePlay} aria-label={playing ? 'Пауза' : 'Воспроизвести анимацию'}>
          <Icon name={playing ? 'pause' : 'play'} size={16} />
        </button>
        <button type="button" className="exanim__btn" onClick={restart} aria-label="Начать с начала">
          <Icon name="reset" size={15} />
        </button>

        <div className="exanim__progress" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
          <i style={{ left: `${((d0 + hold) / total) * 100}%` }} />
        </div>

        <label className="exanim__speed">
          <span className="visually-hidden">Скорость анимации</span>
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Скорость анимации">
            <option value={0.5}>0.5×</option>
            <option value={0.75}>0.75×</option>
            <option value={1}>1×</option>
            <option value={1.5}>1.5×</option>
          </select>
        </label>
      </div>

      <div className="exanim__phases" role="group" aria-label="Фазы движения">
        {config.phases.map((phase, index) => (
          <button
            key={phase.title}
            type="button"
            className={`exanim__phase${state.phase === index ? ' is-active' : ''}`}
            aria-pressed={state.phase === index}
            onClick={() => showPhase(index as 0 | 1)}
          >
            <span className="exanim__phase-num">{String(index + 1).padStart(2, '0')}</span>
            <span className="exanim__phase-text">
              <strong>{phase.title}</strong>
              <em>{phase.cue}</em>
            </span>
          </button>
        ))}
      </div>

      <div className="exanim__legend">
        <span className="exanim__legend-label">Работают</span>
        {config.muscles.map((muscle) => (
          <span className="exanim__muscle" key={muscle}>
            <i aria-hidden="true" />
            {MUSCLE_LABELS[muscle]}
          </span>
        ))}
      </div>
    </div>
  );
}
