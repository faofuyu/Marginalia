const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
const helpers = source.slice(source.indexOf("const WALL_WIDGETS ="), source.indexOf("function currentExcerpt()"));
const renderers = source.slice(source.indexOf("function renderWidgetCalendar()"), source.indexOf("function renderCheckoutFace("));

function setup(state) {
  const context = vm.createContext({
    state, widgetCalendarOffset: 0, Date, VOCAB: [["Word", "Meaning"]],
    escapeHtml: value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"),
    renderCheckoutFace: () => "<section>Quiet Hours Slip</section>",
    renderSoundControls: () => "<section>Sound</section>"
  });
  vm.runInContext(helpers + renderers, context);
  return context;
}

test("widget preferences preserve the required slip and restore missing widgets", () => {
  const context = setup({ widgetWall: { order: ["photo", "photo", "unknown", "checkout"], hidden: ["checkout", "photo", "unknown"] }, sessions: [], assignments: [] });
  const settings = context.wallSettings();
  assert.deepEqual(Array.from(settings.order).slice(0, 3), ["photo", "checkout", "calendar"]);
  assert.deepEqual(Array.from(settings.hidden), ["photo"]);
  const html = context.renderWidgetWall();
  assert.match(html, /data-widget="checkout"/);
  assert.doesNotMatch(html, /data-widget="photo"/);
});

test("calendar shows manual and imported reminders on the correct dates and escapes titles", () => {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const context = setup({ sessions: [], assignments: [
    { title: "<Exam>", due: `${month}-05` },
    { title: "Meeting", due: `${month}-07 09:00 (UTC)` },
    { title: "Other", due: "1900-01-01" }
  ] });
  const html = context.renderWidgetCalendar();
  assert.match(html, /&lt;Exam&gt;/);
  assert.match(html, /7<\/strong> · Meeting/);
  assert.doesNotMatch(html, /<Exam>|Other/);
  assert.equal(context.reminderDateKey("2/3/2025", "en-US"), "2025-02-03");
  assert.equal(context.reminderDateKey("2/3/2025", "en-GB"), "2025-03-02");
});

test("calendar changes color for consecutive months, including year boundaries", () => {
  const context = setup({ sessions: [], assignments: [] });
  const colors = new Set();
  for (let offset = 0; offset < 13; offset++) {
    context.widgetCalendarOffset = offset;
    colors.add(context.renderWidgetCalendar().match(/--calendar-color:(#[0-9a-f]+)/)[1]);
  }
  assert.equal(colors.size, 13);
});

test("stamp card shows ten completed sessions until the next session", () => {
  const context = setup({ sessions: Array(10).fill({}), assignments: [] });
  assert.match(context.renderWidgetWall(), /10 of 10 sessions stamped/);
  assert.match(context.renderWidgetWall(), /Reward earned!/);
  context.state.sessions.push({});
  assert.match(context.renderWidgetWall(), /1 of 10 sessions stamped/);
});

test("daily slips retain previous sessions and notes while separating the current day", () => {
  const context = setup({ sessions: [], assignments: [] });
  const slips = context.dailySlips([
    { date: "1/2/2025", dayKey: "2025-01-02", subjectName: "Math", reflection: "Review fractions" },
    { date: "1/3/2025", dayKey: "2025-01-03", subjectName: "Science" },
    { date: "unknown", subjectName: "History" }
  ], [
    { date: "1/2/2025", dayKey: "2025-01-02", subject: "Math", text: "Review fractions" },
    { date: "1/2/2025", dayKey: "2025-01-02", subject: "Math", text: "Practice again" }
  ]);
  const old = slips.find(day => day.key === "2025-01-02");
  assert.equal(old.sessions.length, 1);
  assert.equal(old.reflections.length, 2);
  assert.equal(slips.find(day => day.key === "2025-01-03").sessions.length, 1);
  assert.equal(slips.find(day => day.key === "legacy:unknown").sessions.length, 1);
});

test("midnight refresh updates the dashboard without modifying saved history", () => {
  const context = setup({ sessions: [{ dayKey: "2025-01-02", date: "1/2/2025" }], assignments: [] });
  let time = new Date(2025, 0, 2, 23, 59, 59, 500).getTime();
  let delay;
  let renders = 0;
  context.Date = class extends Date {
    constructor(...args) { super(...(args.length ? args : [time])); }
  };
  Object.assign(context, {
    activeAuthUser: { id: "guest" }, activeView: "library", activeSubjectId: null,
    document: { getElementById: () => ({ textContent: "" }) },
    dateLabel: () => "Today",
    render: () => { renders++; },
    clearTimeout: () => {},
    setTimeout: (_, ms) => { delay = ms; return 1; }
  });
  vm.runInContext('displayedDay = "2025-01-02"; refreshDailySlips()', context);
  assert.equal(delay, 600);
  time = new Date(2025, 0, 3, 0, 0, 0, 100).getTime();
  context.refreshDailySlips();
  assert.equal(renders, 1);
  assert.equal(context.state.sessions[0].dayKey, "2025-01-02");
});
