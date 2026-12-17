const test = require("node:test");
const assert = require("node:assert/strict");
const study = require("../api/study.js");

function response() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.code = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

test("study endpoint rejects unauthenticated and oversized requests", async () => {
  process.env.MARGINALIA_SUPABASE_URL = "https://example.supabase.co";
  process.env.MARGINALIA_SUPABASE_ANON_KEY = "test-anon";
  process.env.GEMINI_API_KEY = "test-gemini";
  let res = response();
  await study({ method: "POST", headers: {}, body: { text: "notes" } }, res);
  assert.equal(res.code, 401);
  res = response();
  await study({ method: "POST", headers: { authorization: "Bearer token" }, body: { text: "x".repeat(12001) } }, res);
  assert.equal(res.code, 400);
});

test("study endpoint returns a user's cached guide without calling Gemini", async () => {
  const originalFetch = global.fetch;
  const calls = [];
  const cached = { summary: "Summary", questions: ["1", "2", "3", "4", "5"] };
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-1" }) };
    return { ok: true, json: async () => [{ result: cached }] };
  };
  try {
    const res = response();
    await study({ method: "POST", headers: { authorization: "Bearer token" }, body: { text: "My notes." } }, res);
    assert.equal(res.code, 200);
    assert.deepEqual(res.body, cached);
    assert.equal(calls.length, 2);
    assert.match(calls[1].url, /user_id=eq/);
    assert.equal(calls[1].options.headers.Authorization, "Bearer token");
  } finally {
    global.fetch = originalFetch;
  }
});

test("study endpoint refuses malformed generated guides", async () => {
  const originalFetch = global.fetch;
  global.fetch = async url => {
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-1" }) };
    if (String(url).includes("/rest/v1/study_cache")) return { ok: true, json: async () => [] };
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"summary":"x","questions":["only one"]}' }] } }] }) };
  };
  try {
    const res = response();
    await study({ method: "POST", headers: { authorization: "Bearer token" }, body: { text: "My notes." } }, res);
    assert.equal(res.code, 502);
  } finally {
    global.fetch = originalFetch;
  }
});

test("study endpoint caches a successful guide for the authenticated user", async () => {
  const originalFetch = global.fetch;
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-1" }) };
    if (String(url).includes("/rest/v1/study_cache") && options.method !== "POST") return { ok: true, json: async () => [] };
    if (String(url).includes("generativelanguage.googleapis.com")) {
      return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ summary: "Summary", questions: ["1", "2", "3", "4", "5"] }) }] } }] }) };
    }
    return { ok: true };
  };
  try {
    const res = response();
    await study({ method: "POST", headers: { authorization: "Bearer token" }, body: { text: "My notes." } }, res);
    assert.equal(res.code, 200);
    assert.equal(res.body.questions.length, 5);
    const write = calls.find(call => call.options.method === "POST" && call.url.includes("/rest/v1/study_cache"));
    assert.equal(JSON.parse(write.options.body).user_id, "user-1");
    assert.equal(write.options.headers.Authorization, "Bearer token");
  } finally {
    global.fetch = originalFetch;
  }
});
