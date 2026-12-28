const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
const timingSource = source.slice(source.indexOf("function sessionTiming("), source.indexOf("function startSession("));
const context = vm.createContext({});
vm.runInContext(timingSource, context);

test("timed sessions alternate focus and break without counting breaks as study time", () => {
  const timer = { focus: 10, breakMinutes: 3 };
  for (const [seconds, phase, cycle, display, focus] of [
    [0, "focus", 0, 600, 0],
    [599, "focus", 0, 1, 599],
    [600, "break", 0, 180, 600],
    [779, "break", 0, 1, 600],
    [780, "focus", 1, 600, 600],
    [810, "focus", 1, 570, 630]
  ]) {
    const result = context.sessionTiming(seconds, timer);
    assert.equal(result.phase, phase);
    assert.equal(result.cycle, cycle);
    assert.equal(result.displaySeconds, display);
    assert.equal(result.focusSeconds, focus);
  }
});

test("open-ended sessions count upward and include all elapsed time", () => {
  const result = context.sessionTiming(3700, { focus: 0, breakMinutes: 0 });
  assert.equal(result.phase, "focus");
  assert.equal(result.displaySeconds, 3700);
  assert.equal(result.focusSeconds, 3700);
});
