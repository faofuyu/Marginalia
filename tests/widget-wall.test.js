const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
const helpers = source.slice(source.indexOf("const WALL_WIDGETS ="), source.indexOf("function currentExcerpt()"));
const renderers = source.slice(source.indexOf("function renderWidgetCalendar()"), source.indexOf("function renderCheckoutFace()"));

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

test("stamp card shows ten completed sessions until the next session", () => {
  const context = setup({ sessions: Array(10).fill({}), assignments: [] });
  assert.match(context.renderWidgetWall(), /10 of 10 sessions stamped/);
  assert.match(context.renderWidgetWall(), /Reward earned!/);
  context.state.sessions.push({});
  assert.match(context.renderWidgetWall(), /1 of 10 sessions stamped/);
});
