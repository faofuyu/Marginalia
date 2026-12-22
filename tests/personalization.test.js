const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
const surveyDefinition = source.slice(source.indexOf("const PERSONALIZATION_SURVEY ="), source.indexOf("const emptyState ="));
const saveFunction = source.slice(source.indexOf("async function savePersonalizationSurvey("), source.indexOf("function openWelcomeTour("));

function createContext(response) {
  let updatePayload;
  let requestCount = 0;
  const query = {
    update(payload) { updatePayload = payload; return this; },
    eq(column, value) { assert.equal(column, "id"); assert.equal(value, "reader-1"); return this; },
    select(columns) { assert.equal(columns, "personalization"); return this; },
    async single() { requestCount++; return response(updatePayload); }
  };
  const context = vm.createContext({
    authClient: { from: table => { assert.equal(table, "profiles"); return query; } },
    localStorage: { setItem() {} },
    STORAGE_KEY: "marginalia-v1",
    activeAuthUser: { id: "reader-1" },
    currentProfile: { username: "reader_1", display_name: "Reader" }
  });
  vm.runInContext(`${surveyDefinition}${saveFunction}`, context);
  return { context, get requestCount() { return requestCount; } };
}

test("personalization survey follows the order shown in the signup reference", () => {
  const setup = createContext(async () => ({ data: null, error: null }));
  assert.deepEqual(Array.from(vm.runInContext("PERSONALIZATION_SURVEY.map(question => question.id)", setup.context)), [
    "ap_honors_load",
    "school_level",
    "student_type",
    "favorite_pastime",
    "study_method"
  ]);
});

test("personalization survey saves the five validated answers to the signed-in Supabase profile", async () => {
  let received;
  const setup = createContext(async payload => {
    received = payload;
    return { data: payload, error: null };
  });
  const answers = {
    school_level: "high_school",
    ap_honors_load: "steady_challenge",
    student_type: "busy_balancer",
    favorite_pastime: "gaming",
    study_method: "active_recall"
  };

  const saved = await setup.context.savePersonalizationSurvey(answers);
  assert.deepEqual(JSON.parse(JSON.stringify(received.personalization)), {
    survey_version: 1,
    responses: answers
  });
  assert.deepEqual(JSON.parse(JSON.stringify(saved.responses)), answers);
  assert.equal(setup.context.currentProfile.personalization.survey_version, 1);
});

test("personalization survey rejects incomplete answers before contacting Supabase", async () => {
  const setup = createContext(async () => ({ data: null, error: null }));
  await assert.rejects(setup.context.savePersonalizationSurvey({ school_level: "high_school" }), /answer every survey question/i);
  assert.equal(setup.requestCount, 0);
});

test("personalization survey reports Supabase failures without marking the profile complete", async () => {
  const setup = createContext(async () => ({ data: null, error: new Error("database unavailable") }));
  await assert.rejects(setup.context.savePersonalizationSurvey({
    school_level: "high_school",
    ap_honors_load: "steady_challenge",
    student_type: "busy_balancer",
    favorite_pastime: "gaming",
    study_method: "active_recall"
  }), /database unavailable/);
  assert.equal(setup.context.currentProfile.personalization, undefined);
});
