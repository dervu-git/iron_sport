import { useCallback, useEffect, useRef, useState } from 'react';
import { formatTime } from '../../lib/calc';
import Icon from '../ui/Icon';

const PRESETS = [45, 60, 90, 120, 180, 240];

function beep() {
  try {
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [0, 0.28, 0.56].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.22);
    });
    setTimeout(() => void ctx.close().catch(() => undefined), 1400);
  } catch {
    // Звук недоступен — сработают визуальный сигнал и вибрация.
  }
}

export default function RestTimer() {
  const [duration, setDuration] = useState(90);
  const [durationText, setDurationText] = useState('90');
  const [remainingMs, setRemainingMs] = useState(90_000);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [sound, setSound] = useState(true);
  const [vibration, setVibration] = useState(true);
  const endAtRef = useRef<number | null>(null);

  const complete = useCallback(() => {
    setRunning(false);
    setFinished(true);
    endAtRef.current = null;
    if (sound) beep();
    if (vibration && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([220, 120, 220]);
      } catch {
        // игнорируем
      }
    }
  }, [sound, vibration]);

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      if (endAtRef.current == null) return;
      const left = endAtRef.current - Date.now();
      if (left <= 0) {
        setRemainingMs(0);
        complete();
      } else {
        setRemainingMs(left);
      }
    };
    tick();
    const id = window.setInterval(tick, 200);
    const onVisibility = () => tick();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [running, complete]);

  useEffect(() => {
    if (finished) document.title = `Отдых завершён — ${formatTime(0)} | IRON.SPORT`;
  }, [finished]);

  const selectDuration = (seconds: number) => {
    const safe = Math.min(1800, Math.max(5, Math.round(seconds)));
    setDuration(safe);
    setDurationText(String(safe));
    setRunning(false);
    setFinished(false);
    endAtRef.current = null;
    setRemainingMs(safe * 1000);
  };

  const commitDuration = () => {
    const value = Number(durationText);
    if (durationText.trim() === '' || !Number.isFinite(value)) {
      setDurationText(String(duration));
      return;
    }
    selectDuration(value);
  };

  const toggle = () => {
    if (finished) {
      setFinished(false);
      setRemainingMs(duration * 1000);
      endAtRef.current = Date.now() + duration * 1000;
      setRunning(true);
      return;
    }
    if (running) {
      const left = endAtRef.current != null ? Math.max(0, endAtRef.current - Date.now()) : remainingMs;
      endAtRef.current = null;
      setRemainingMs(left);
      setRunning(false);
    } else {
      const left = remainingMs > 0 ? remainingMs : duration * 1000;
      endAtRef.current = Date.now() + left;
      setRemainingMs(left);
      setFinished(false);
      setRunning(true);
    }
  };

  const reset = () => {
    setRunning(false);
    setFinished(false);
    endAtRef.current = null;
    setRemainingMs(duration * 1000);
  };

  const adjust = (delta: number) => {
    setFinished(false);
    if (running && endAtRef.current != null) {
      endAtRef.current = Math.max(Date.now() + 1000, endAtRef.current + delta * 1000);
      setRemainingMs(Math.max(0, endAtRef.current - Date.now()));
    } else {
      setRemainingMs((prev) => Math.max(1000, prev + delta * 1000));
    }
  };

  const totalMs = Math.max(duration * 1000, remainingMs, 1000);
  const progress = Math.min(1, Math.max(0, remainingMs / totalMs));
  const secondsLeft = Math.ceil(remainingMs / 1000);

  return (
    <div className="tool tool--timer">
      <div className="tool__panel timer-panel">
        <div className={`timer-display${finished ? ' is-finished' : ''}`} role="timer" aria-live="off" aria-label={`Осталось ${formatTime(secondsLeft)}`}>
          <svg viewBox="0 0 220 220" className="timer-display__ring" aria-hidden="true">
            <circle cx="110" cy="110" r="100" fill="none" stroke="var(--line)" strokeWidth="6" />
            <circle
              cx="110"
              cy="110"
              r="100"
              fill="none"
              stroke={finished ? 'var(--yellow)' : 'var(--red)'}
              strokeWidth="6"
              strokeDasharray={2 * Math.PI * 100}
              strokeDashoffset={2 * Math.PI * 100 * (1 - progress)}
              strokeLinecap="butt"
              transform="rotate(-90 110 110)"
              style={{ transition: 'stroke-dashoffset 0.2s linear' }}
            />
          </svg>
          <div className="timer-display__time">{formatTime(secondsLeft)}</div>
          <div className="timer-display__status" aria-live="polite">
            {finished ? 'Отдых завершён — следующий подход' : running ? 'Идёт отсчёт' : 'Пауза'}
          </div>
        </div>

        <div className="timer-controls">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => adjust(-15)} aria-label="Минус 15 секунд">−15 с</button>
          <button type="button" className="btn btn--lg" onClick={toggle}>
            <Icon name={running ? 'pause' : 'play'} size={18} /> {running ? 'Пауза' : finished ? 'Ещё раз' : remainingMs === duration * 1000 ? 'Старт' : 'Продолжить'}
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => adjust(15)} aria-label="Плюс 15 секунд">+15 с</button>
        </div>
        <div className="btn-row" style={{ justifyContent: 'center' }}>
          <button type="button" className="btn btn--ghost btn--sm" onClick={reset}><Icon name="reset" size={14} /> Сбросить</button>
        </div>

        <div className="timer-options">
          <label className="checkbox">
            <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />
            <span>Звуковой сигнал</span>
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={vibration} onChange={(e) => setVibration(e.target.checked)} />
            <span>Вибрация (если поддерживается)</span>
          </label>
        </div>
      </div>

      <div className="tool__panel">
        <h2 className="tool__h">Длительность отдыха</h2>
        <div className="chip-row" role="group" aria-label="Пресеты таймера">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className="filter-btn"
              aria-pressed={duration === preset}
              onClick={() => selectDuration(preset)}
            >
              {formatTime(preset)}
            </button>
          ))}
        </div>
        <div className="field" style={{ marginTop: 16, maxWidth: 240 }}>
          <label htmlFor="timer-custom">Своё время, секунд (5–1800)</label>
          <input
            id="timer-custom"
            className="input"
            type="number"
            min={5}
            max={1800}
            step={5}
            inputMode="numeric"
            placeholder="например, 90"
            value={durationText}
            onChange={(e) => {
              const raw = e.target.value;
              setDurationText(raw);
              const value = Number(raw);
              if (raw.trim() !== '' && Number.isFinite(value) && value >= 5 && value <= 1800) selectDuration(value);
            }}
            onBlur={commitDuration}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitDuration();
            }}
          />
        </div>

        <div className="callout callout--blue" style={{ marginTop: 20 }}>
          <div className="callout__title">Как пользоваться</div>
          <p>
            Таймер считает по системным часам, поэтому отсчёт не сбивается, если вы переключились на
            другое приложение или экран погас. Звук и вибрация сработают, когда вкладка снова
            станет активной или останется открытой. Ориентиры отдыха: 2–4 минуты на тяжёлых
            базовых движениях, 60–90 секунд на изоляции.
          </p>
        </div>
      </div>
    </div>
  );
}
