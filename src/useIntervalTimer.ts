// Timestamp-based interval engine. The clock is derived from Date.now(), so
// the timer stays accurate even if JS timers are throttled (screen dims,
// app backgrounded briefly) — it catches up on the next tick.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Segment } from './types';

export type RunStatus = 'ready' | 'running' | 'paused' | 'done';

export interface TimerEvents {
  /** A segment just began (also fires for the first one on start). */
  onSegmentStart?: (seg: Segment, index: number) => void;
  /** 3, 2, 1 seconds left in the current segment. */
  onCountdown?: (secondsLeft: number, seg: Segment) => void;
  /** Halfway point of a work interval of 30 s or more. */
  onHalfway?: (seg: Segment) => void;
  onDone?: () => void;
}

const TICK_MS = 100;

export function useIntervalTimer(segments: Segment[], events: TimerEvents) {
  const eventsRef = useRef(events);
  eventsRef.current = events;

  const [status, setStatus] = useState<RunStatus>('ready');
  const [index, setIndex] = useState(0);
  const [remainingMs, setRemainingMs] = useState((segments[0]?.duration ?? 0) * 1000);

  const s = useRef({ status: 'ready' as RunStatus, index: 0, endsAt: 0, pausedRemaining: (segments[0]?.duration ?? 0) * 1000, lastSec: -1 });

  const sync = useCallback(() => {
    setStatus(s.current.status);
    setIndex(s.current.index);
    const rem = s.current.status === 'running' ? s.current.endsAt - Date.now() : s.current.pausedRemaining;
    setRemainingMs(Math.max(0, rem));
  }, []);

  const finish = useCallback(() => {
    s.current.status = 'done';
    s.current.index = segments.length - 1;
    s.current.pausedRemaining = 0;
    sync();
    eventsRef.current.onDone?.();
  }, [segments.length, sync]);

  const enter = useCallback(
    (i: number, now: number) => {
      if (i >= segments.length) return finish();
      s.current.index = i;
      s.current.endsAt = now + segments[i].duration * 1000;
      s.current.pausedRemaining = segments[i].duration * 1000;
      s.current.lastSec = segments[i].duration;
      eventsRef.current.onSegmentStart?.(segments[i], i);
    },
    [segments, finish],
  );

  const tick = useCallback(() => {
    const st = s.current;
    if (st.status !== 'running') return;
    const now = Date.now();
    let rem = st.endsAt - now;
    if (rem <= 0) {
      // Advance — possibly over several segments if we were throttled.
      let i = st.index;
      let endsAt = st.endsAt;
      while (endsAt <= now) {
        i++;
        if (i >= segments.length) return finish();
        endsAt += segments[i].duration * 1000;
      }
      st.index = i;
      st.endsAt = endsAt;
      st.lastSec = Math.ceil((endsAt - now) / 1000);
      eventsRef.current.onSegmentStart?.(segments[i], i);
      rem = endsAt - now;
    }
    const seg = segments[st.index];
    const sec = Math.ceil(rem / 1000);
    if (sec !== st.lastSec) {
      st.lastSec = sec;
      if (sec >= 1 && sec <= 3 && seg.duration > 3) eventsRef.current.onCountdown?.(sec, seg);
      if (seg.kind === 'work' && seg.duration >= 30 && sec === Math.floor(seg.duration / 2)) eventsRef.current.onHalfway?.(seg);
    }
    sync();
  }, [segments, finish, sync]);

  useEffect(() => {
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, [tick]);

  const start = useCallback(() => {
    if (segments.length === 0) return;
    s.current.status = 'running';
    enter(0, Date.now());
    sync();
  }, [segments.length, enter, sync]);

  const pause = useCallback(() => {
    const st = s.current;
    if (st.status !== 'running') return;
    st.pausedRemaining = Math.max(0, st.endsAt - Date.now());
    st.status = 'paused';
    sync();
  }, [sync]);

  const resume = useCallback(() => {
    const st = s.current;
    if (st.status !== 'paused') return;
    st.endsAt = Date.now() + st.pausedRemaining;
    st.status = 'running';
    sync();
  }, [sync]);

  const toggle = useCallback(() => {
    const st = s.current.status;
    if (st === 'ready' || st === 'done') start();
    else if (st === 'running') pause();
    else resume();
  }, [start, pause, resume]);

  const jumpTo = useCallback(
    (i: number) => {
      const st = s.current;
      if (st.status === 'ready' || st.status === 'done') return;
      const clamped = Math.max(0, i);
      if (clamped >= segments.length) return finish();
      const wasPaused = st.status === 'paused';
      enter(clamped, Date.now());
      if (wasPaused) st.pausedRemaining = segments[clamped].duration * 1000;
      sync();
    },
    [segments, enter, finish, sync],
  );

  const next = useCallback(() => jumpTo(s.current.index + 1), [jumpTo]);

  /** Restart the current interval, or go back one if we're in its first 2 s. */
  const prev = useCallback(() => {
    const st = s.current;
    const seg = segments[st.index];
    if (!seg) return;
    const rem = st.status === 'running' ? st.endsAt - Date.now() : st.pausedRemaining;
    const elapsed = seg.duration * 1000 - rem;
    jumpTo(elapsed > 2000 ? st.index : st.index - 1);
  }, [segments, jumpTo]);

  const elapsedBefore = segments.slice(0, index).reduce((a, x) => a + x.duration, 0);
  const total = segments.reduce((a, x) => a + x.duration, 0);
  const segDur = segments[index]?.duration ?? 0;
  const elapsedTotal = status === 'done' ? total : elapsedBefore + segDur - remainingMs / 1000;

  return {
    status,
    index,
    segment: segments[index] as Segment | undefined,
    nextSegment: segments[index + 1] as Segment | undefined,
    remainingMs,
    total,
    elapsedTotal,
    start,
    pause,
    resume,
    toggle,
    next,
    prev,
  };
}
