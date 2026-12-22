const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");

test("About page displays the student's mission statement and retains study science", () => {
  const mission = source.slice(source.indexOf("function renderAboutMission()"), source.indexOf("function renderAbout()"));
  const page = source.slice(source.indexOf("function renderAbout()"), source.indexOf("function openReaderSurvey()"));
  const html = vm.runInNewContext(`${mission}\n${page}; renderAbout()`);
  assert.match(html, /one-size-fits-all approach/);
  assert.match(html, /struggle with burnout, spent time helping them work through tough homework/);
  assert.match(html, /"studying was never for them,"/);
  assert.match(html, /scale that same supportive, step-by-step help/);
  assert.match(html, /succeed on their own terms—completely for free\./);
  assert.match(html, /-Build by a student, for students\./);
  assert.match(html, /<h3>Testing effect<\/h3>/);
  assert.doesNotMatch(html, /Marginalia is a quieter place to learn/);
});

test("About / Why I Built dialog uses the same student-authored mission", () => {
  assert.match(source, /openDialog\("About \/ Why I Built Marginalia", `\$\{renderAboutMission\(\)\}/);
});
