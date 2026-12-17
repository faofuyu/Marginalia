const test = require("node:test");
const assert = require("node:assert/strict");
const { parseCalendar } = require("../calendar.js");

test("imports unfolded event and dated task fields without shifting their timezone", () => {
  const result = parseCalendar([
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "UID:event-1",
    "DTSTART;TZID=America/New_York:20261231T143000",
    "SUMMARY:Bio\\, chapter",
    "  two",
    "DESCRIPTION:Read pages\\n12\\; 13",
    "BEGIN:VALARM",
    "DESCRIPTION:Ignore this alarm",
    "END:VALARM",
    "END:VEVENT",
    "BEGIN:VTODO",
    "UID:todo-1",
    "DUE;VALUE=DATE:20270102",
    "SUMMARY:Finish project",
    "END:VTODO",
    "END:VCALENDAR"
  ].join("\r\n"));
  assert.equal(result.skipped, 0);
  assert.equal(result.events.length, 2);
  assert.equal(result.events[0].title, "Bio, chapter two");
  assert.equal(result.events[0].due, "2026-12-31 14:30 (America/New_York)");
  assert.equal(result.events[0].detail, "Read pages\n12; 13");
  assert.equal(result.events[0].sourceId, "ics:event-1");
  assert.equal(result.events[1].due, "2027-01-02");
});

test("reports unsupported repeating, cancelled, and invalid entries rather than importing them", () => {
  const result = parseCalendar(`BEGIN:VCALENDAR
BEGIN:VEVENT
UID:repeat
DTSTART:20270101T120000Z
SUMMARY:Repeat
RRULE:FREQ=WEEKLY
END:VEVENT
BEGIN:VEVENT
DTSTART:20260230
SUMMARY:Invalid date
END:VEVENT
BEGIN:VEVENT
DTSTART:20270101
SUMMARY:Cancelled
STATUS:CANCELLED
END:VEVENT
END:VCALENDAR`);
  assert.equal(result.events.length, 0);
  assert.equal(result.skipped, 3);
});

test("rejects non-calendar and oversized files", () => {
  assert.throws(() => parseCalendar("not a calendar"), /valid .ics/);
  assert.throws(() => parseCalendar("x".repeat(2 * 1024 * 1024 + 1)), /2 MB/);
});
