import { describe, expect, it } from "vitest";
import {
  buildEvent,
  decideIncoming,
  eventIdFor,
  eventSummary,
  payloadHash,
  retryDelayMinutes,
  sessionIdFromEvent,
  type SessionForEvent,
} from "@/server/google/events";

const id = "6f1c1a8e-8d1a-4a43-9a52-0c8a8e1f2b3c";
const session: SessionForEvent = {
  id,
  starts_at: "2026-12-28T14:00:00+00:00",
  ends_at: "2026-12-28T15:00:00+00:00",
  time_zone: "Asia/Hebron",
  status: "scheduled",
  session_type: "lesson",
  title: null,
  location: "Room 1",
  meeting_url: null,
  student_name: "Test student 1",
  group_code: null,
  group_name: null,
  category_name_en: "Conversation",
};

describe("event ids", () => {
  it("are fixed per session and valid for Google (base32hex)", () => {
    const e = eventIdFor(id);
    expect(e).toMatch(/^[a-v0-9]{5,1024}$/);
    expect(eventIdFor(id)).toBe(e);
    expect(sessionIdFromEvent({ id: e })).toBe(id);
    expect(sessionIdFromEvent({ id: "abc123" })).toBeNull();
  });
});

describe("event content", () => {
  it("names the student and course, with no notes, phones or invitations", () => {
    const body = buildEvent(session, "http://localhost:3000");
    expect(body.summary).toBe("English · Test student 1 (Conversation)");
    expect(body.description).toContain(`/sessions/${id}`);
    expect(JSON.stringify(body)).not.toMatch(/attendees|phone/i);
    expect(body.start).toEqual({ dateTime: "2026-12-28T14:00:00.000Z", timeZone: "Asia/Hebron" });
  });

  it("uses the group for group sessions and hides assessment details", () => {
    expect(eventSummary({ ...session, student_name: null, group_code: "G1", group_name: "Evening" })).toBe(
      "English · G1 Evening (Conversation)",
    );
    expect(eventSummary({ ...session, session_type: "assessment" })).toBe("English assessment · Test student 1");
  });

  it("changes its fingerprint only when what Google shows changes", () => {
    const a = payloadHash(buildEvent(session, "http://x"));
    expect(payloadHash(buildEvent({ ...session }, "http://x"))).toBe(a);
    expect(payloadHash(buildEvent({ ...session, location: "Room 2" }, "http://x"))).not.toBe(a);
  });
});

describe("retries", () => {
  it("back off 1, 5, 15, 60 minutes, then hourly, then stop", () => {
    expect([1, 2, 3, 4, 5].map(retryDelayMinutes)).toEqual([1, 5, 15, 60, 60]);
    expect(retryDelayMinutes(28)).toBeNull();
  });
});

describe("changes coming from Google", () => {
  const base = {
    storedEtag: '"1"',
    session: { status: "scheduled", starts_at: session.starts_at, ends_at: session.ends_at },
    locked: false,
    appChangePending: false,
  };
  const event = (over: object) => ({ id: eventIdFor(id), etag: '"2"', status: "confirmed", start: { dateTime: "2026-12-28T14:00:00Z" }, end: { dateTime: "2026-12-28T15:00:00Z" }, ...over });

  it("ignores the app's own change coming back", () => {
    expect(decideIncoming({ ...base, event: event({ etag: '"1"' }) }).kind).toBe("ignore");
  });

  it("accepts a time moved in Google", () => {
    const d = decideIncoming({ ...base, event: event({ start: { dateTime: "2026-12-29T15:00:00Z" }, end: { dateTime: "2026-12-29T16:00:00Z" } }) });
    expect(d).toEqual({ kind: "accept_time", starts_at: "2026-12-29T15:00:00.000Z", ends_at: "2026-12-29T16:00:00.000Z" });
  });

  it("puts back the app's title or place when only those changed", () => {
    expect(decideIncoming({ ...base, event: event({ summary: "Renamed" }) }).kind).toBe("repush");
  });

  it("cancels a session deleted in Google, unless attendance is recorded", () => {
    expect(decideIncoming({ ...base, event: event({ status: "cancelled" }) }).kind).toBe("cancel_session");
    expect(decideIncoming({ ...base, locked: true, event: event({ status: "cancelled" }) })).toEqual({
      kind: "conflict",
      conflict: "deleted_completed_session",
      repush: true,
    });
  });

  it("keeps the app's version when both sides changed", () => {
    const d = decideIncoming({ ...base, appChangePending: true, event: event({ start: { dateTime: "2026-12-29T15:00:00Z" }, end: { dateTime: "2026-12-29T16:00:00Z" } }) });
    expect(d).toEqual({ kind: "conflict", conflict: "both_changed", repush: true });
  });

  it("never moves a completed session", () => {
    const d = decideIncoming({ ...base, locked: true, event: event({ start: { dateTime: "2026-12-29T15:00:00Z" }, end: { dateTime: "2026-12-29T16:00:00Z" } }) });
    expect(d).toMatchObject({ kind: "conflict", conflict: "locked_session_changed" });
  });

  it("removes an event again if the session is cancelled in the app", () => {
    expect(decideIncoming({ ...base, session: { ...base.session, status: "cancelled" }, event: event({}) }).kind).toBe("repush");
  });
});
