import { useEffect, useRef, useState } from 'react';
import styles from './pomodoro.module.css';
import { advance, DEFAULT_SETTINGS, durationMs, reconcile, type Mode, type Settings, type TimerState } from './timer';
import { isShortcutTarget } from '../shortcuts';

const KEY = 'v3.pomodoro.state';
// The live timer is stored separately so a running session survives a reload or leaving the page:
// endAt is an absolute timestamp, so the remaining time is recomputed on return.
const TIMER_KEY = 'v3.pomodoro.timer';
const MODES: readonly Mode[] = ['focus', 'short', 'long'];
interface Stored { settings: Settings; today: string; count: number }
const todayKey = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
const maxSetting = (key: keyof Settings) => key === 'longEvery' ? 12 : 90;

/** Saved settings, each field kept only if the settings inputs could have produced it (a whole number in range). */
function readSettings(value: object): Settings {
  const saved = value as Partial<Record<keyof Settings, unknown>>;
  const settings = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    const field = saved[key];
    if (typeof field === 'number' && Number.isInteger(field) && field >= 1 && field <= maxSetting(key)) settings[key] = field;
  }
  return settings;
}

function loadStored(): Stored {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (value && typeof value === 'object') {
      const stored = value as Partial<Stored>;
      if (stored.settings && typeof stored.settings === 'object') {
        const settings = readSettings(stored.settings);
        if (stored.today === todayKey() && Number.isInteger(stored.count) && stored.count! >= 0) return { settings, today: stored.today, count: stored.count! };
        return { settings, today: todayKey(), count: 0 };
      }
    }
  } catch { /* Ignore malformed local storage. */ }
  return { settings: DEFAULT_SETTINGS, today: todayKey(), count: 0 };
}

function loadTimer(settings: Settings): TimerState {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(TIMER_KEY) ?? 'null');
    if (value && typeof value === 'object') {
      const saved = value as Partial<TimerState>;
      if (MODES.includes(saved.mode as Mode) && Number.isFinite(saved.remainingMs) && saved.remainingMs! >= 0
        && Number.isInteger(saved.completedFocus) && saved.completedFocus! >= 0
        && (saved.endAt === null || Number.isFinite(saved.endAt))) {
        // Timers saved before the phase length was kept count down from the current setting.
        const totalMs = Number.isFinite(saved.totalMs) && saved.totalMs! > 0 ? saved.totalMs! : durationMs(saved.mode as Mode, settings);
        return { mode: saved.mode as Mode, remainingMs: saved.remainingMs!, totalMs, endAt: saved.endAt ?? null, completedFocus: saved.completedFocus! };
      }
    }
  } catch { /* Ignore malformed local storage. */ }
  const totalMs = durationMs('focus', settings);
  return { mode: 'focus', remainingMs: totalMs, totalMs, endAt: null, completedFocus: 0 };
}

export default function Pomodoro() {
  const [stored, setStored] = useState<Stored>(() => loadStored());
  const [timer, setTimer] = useState<TimerState>(() => loadTimer(loadStored().settings));
  const [now, setNow] = useState(Date.now());
  const [notification, setNotification] = useState(false);
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'granted') setNotification(true);
  }, []);
  const previousTitle = useRef('');
  const timerRef = useRef(timer);
  timerRef.current = timer;
  const settings = stored.settings;
  const current = timer.endAt === null ? timer : { ...timer, remainingMs: Math.max(0, timer.endAt - now) };
  const seconds = Math.ceil(current.remainingMs / 1000);
  const label = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(stored)); } catch { /* Storage is optional. */ }
  }, [stored]);

  useEffect(() => {
    try { localStorage.setItem(TIMER_KEY, JSON.stringify(timer)); } catch { /* Storage is optional. */ }
  }, [timer]);

  useEffect(() => {
    if (timer.endAt === null) return;
    const tick = () => {
      const at = Date.now();
      setNow(at);
      const value = timerRef.current;
      if (value.endAt === null || at < value.endAt) return;
      const result = reconcile(value, settings, at);
      timerRef.current = result.state;
      setTimer(result.state);
      if (result.completed > 0) {
        if (value.mode === 'focus') setStored((old) => ({ ...old, today: todayKey(), count: old.today === todayKey() ? old.count + 1 : 1 }));
        new Audio('/sounds/notification.mp3').play().catch(() => undefined);
        if ('Notification' in window && Notification.permission === 'granted') new Notification('Pomodoro complete', { body: 'Time for your next session.' });
      }
    };
    const interval = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => { window.clearInterval(interval); document.removeEventListener('visibilitychange', tick); };
  }, [timer.endAt, settings]);

  useEffect(() => {
    if (!previousTitle.current) previousTitle.current = document.title;
    document.title = timer.endAt === null ? previousTitle.current : `${label} · ${timer.mode} · Matsu`;
    return () => { document.title = previousTitle.current; };
  }, [timer.endAt, timer.mode, label]);

  const start = () => { const at = Date.now(); setNow(at); setTimer((value) => ({ ...value, endAt: at + value.remainingMs })); };
  const pause = () => setTimer((value) => value.endAt === null ? value : ({ ...value, remainingMs: Math.max(0, value.endAt - Date.now()), endAt: null }));
  const reset = () => setTimer((value) => { const totalMs = durationMs(value.mode, settings); return { ...value, remainingMs: totalMs, totalMs, endAt: null }; });
  const skip = () => setTimer((value) => advance(value, settings));
  const changeMode = (mode: Mode) => { const totalMs = durationMs(mode, settings); setTimer({ mode, remainingMs: totalMs, totalMs, endAt: null, completedFocus: timer.completedFocus }); };

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (!isShortcutTarget(event)) return;
      if (event.code === 'Space') { event.preventDefault(); if (timer.endAt === null) start(); else pause(); }
      else if (event.key.toLowerCase() === 'r') reset();
      else if (event.key.toLowerCase() === 's') skip();
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  });

  // Inputs keep the typed text as a draft so clearing a field or typing a new value isn't clamped
  // mid-edit; in-range values apply live, anything else is clamped on blur or Enter.
  const [drafts, setDrafts] = useState<Partial<Record<keyof Settings, string>>>({});
  const applySetting = (key: keyof Settings, value: number) => {
    if (value === settings[key]) return;
    const next = { ...settings, [key]: value };
    setStored((old) => ({ ...old, settings: next }));
    if (timer.endAt === null) setTimer((old) => { const totalMs = durationMs(old.mode, next); return { ...old, remainingMs: totalMs, totalMs }; });
  };
  const editSetting = (key: keyof Settings, raw: string) => {
    setDrafts((old) => ({ ...old, [key]: raw }));
    const value = Number(raw);
    if (raw.trim() && Number.isInteger(value) && value >= 1 && value <= maxSetting(key)) applySetting(key, value);
  };
  const commitSetting = (key: keyof Settings) => {
    const raw = drafts[key];
    if (raw === undefined) return;
    setDrafts((old) => { const next = { ...old }; delete next[key]; return next; });
    const value = Number(raw);
    if (raw.trim() && Number.isFinite(value)) applySetting(key, Math.max(1, Math.min(maxSetting(key), Math.round(value))));
  };
  const requestNotification = async () => {
    if (!('Notification' in window)) return;
    const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    setNotification(permission === 'granted');
  };
  const progress = Math.min(1, Math.max(0, current.remainingMs / timer.totalMs));
  const radius = 96;
  const circumference = 2 * Math.PI * radius;

  return <section className={styles.widget} aria-label="Pomodoro timer">
    <div className={styles.timer}>
      <svg className={styles.ring} viewBox="0 0 220 220" aria-hidden="true">
        <circle className={styles.track} cx="110" cy="110" r={radius} />
        <circle className={styles.progress} cx="110" cy="110" r={radius} strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)} />
      </svg>
      <div className={styles.readout}><span className={styles.mode}>{timer.mode === 'focus' ? 'FOCUS' : timer.mode === 'short' ? 'SHORT BREAK' : 'LONG BREAK'}</span><span className={styles.time} aria-live="off">{label}</span></div>
    </div>
    <div className={styles.dots} role="img" aria-label={`${timer.completedFocus % settings.longEvery} of ${settings.longEvery} focus sessions`}>
      {Array.from({ length: settings.longEvery }, (_, index) => <span key={index} className={index < timer.completedFocus % settings.longEvery ? styles.dotDone : styles.dot} />)}
    </div>
    <div className={styles.controls}>
      <button className={styles.primary} onClick={timer.endAt === null ? start : pause}>{timer.endAt === null ? 'Start' : 'Pause'}</button>
      <button onClick={reset}>Reset</button><button onClick={skip}>Skip</button>
    </div>
    <div className={styles.modes}>
      {(['focus', 'short', 'long'] as const).map((mode) => <button key={mode} aria-pressed={timer.mode === mode} onClick={() => changeMode(mode)}>{mode === 'focus' ? 'Focus' : mode === 'short' ? 'Short break' : 'Long break'}</button>)}
    </div>
    <p className={styles.count}>Today: <strong>{stored.count}</strong> focus sessions completed</p>
    <div className={styles.settings}>
      {(['focus', 'short', 'long', 'longEvery'] as const).map((key) => <label key={key}>{key === 'focus' ? 'Focus (min)' : key === 'short' ? 'Short break (min)' : key === 'long' ? 'Long break (min)' : 'Long break every'}<input type="number" min="1" max={maxSetting(key)} value={drafts[key] ?? settings[key]} onChange={(event) => editSetting(key, event.target.value)} onBlur={() => commitSetting(key)} onKeyDown={(event) => { if (event.key === 'Enter') commitSetting(key); }} /></label>)}
    </div>
    <button className={styles.notify} onClick={requestNotification}>{notification ? 'Notifications enabled' : 'Enable notifications'}</button>
    <p className={styles.hint}>Space start/pause · R reset · S skip</p>
  </section>;
}
