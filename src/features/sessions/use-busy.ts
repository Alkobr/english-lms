"use client";

import { useEffect, useMemo, useState } from "react";
import { minutesToClock, overlapAt, type BusySpan } from "@/lib/schedule";
import { busyOnDate } from "./actions";

/**
 * Sessions already booked on the chosen day, refreshed when the day changes.
 * Gives the time picker a way to grey out taken start times for the chosen length,
 * and the clash (if any) for the time currently chosen.
 */
export function useBusyTimes({ date, start, duration, exclude }: { date: unknown; start: unknown; duration: unknown; exclude?: string }) {
  const [loaded, setLoaded] = useState<{ day: string; spans: BusySpan[] } | null>(null);
  const day = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;

  useEffect(() => {
    let live = true;
    if (!day) return;
    void busyOnDate({ date: day, exclude: exclude ?? null }).then((r) => {
      if (live && r.ok) setLoaded({ day, spans: r.data?.spans ?? [] });
    });
    return () => {
      live = false;
    };
  }, [day, exclude]);

  const minutes = Number(duration) || 1;
  return useMemo(() => {
    // Only the day on screen counts; while another day loads nothing is greyed out.
    const visible = loaded && loaded.day === day ? loaded.spans : [];
    const label = (b: BusySpan) => `${b.label} ${minutesToClock(b.start)}–${minutesToClock(b.end)}`;
    const takenBy = (t: string) => {
      const b = overlapAt(t, minutes, visible);
      return b ? label(b) : undefined;
    };
    const clash = typeof start === "string" ? overlapAt(start.slice(0, 5), minutes, visible) : undefined;
    return { takenBy, clash: clash ? label(clash) : undefined };
  }, [loaded, day, minutes, start]);
}
