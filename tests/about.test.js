const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");

test("About page displays the student's mission statement and retains study science", () => {
  const mission = source.slice(source.indexOf("function renderAboutMission()"), source.indexOf("function renderAbout()"));
  const page = source.slice(source.indexOf("function renderAbout()"), source.indexOf("function openReaderSurvey()"));
  const html = vm.runInNewContext(`${mission}\n${page}; renderAbout()`);
  assert.match(html, /For years, I tried countless study methods and websites, but many of them fell short\./);
  assert.match(html, /-Built by a student, for students\./);
  assert.match(html, /<h3>Testing effect<\/h3>/);
  assert.doesNotMatch(html, /Marginalia is a quieter place to learn/);
});

test("About / Why I Built dialog uses the same student-authored mission", () => {
  assert.match(source, /openDialog\("About \/ Why I Built Marginalia", `\$\{renderAboutMission\(\)\}/);
});
