const test = require("node:test");
const assert = require("node:assert/strict");
const study = require("../api/study.js");

process.env.MARGINALIA_SUPABASE_URL = "https://example.supabase.co";
process.env.MARGINALIA_SUPABASE_ANON_KEY = "test-anon";
process.env.GEMINI_API_KEY = "test-gemini";

function response() {
  return {
    setHeader() {},
    status(code) { this.code = code; return this; },
    json(value) { this.body = value; return this; }
  };
}
const request = (action, text = "My notes.") => ({ method: "POST", headers: { authorization: "Bearer token" }, body: { action, text } });
const quiz = { questions: [
  { type: "choice", prompt: "Choose", answer: "A", options: ["A", "B"] },
  { type: "blank", prompt: "Fill in", answer: "B" }
] };

test("study endpoint rejects unauthenticated, malformed and oversized requests", async () => {
  let res = response();
  await study({ ...request("quiz"), headers: {} }, res);
  assert.equal(res.code, 401);
  for (const body of [{ action: "wrong", text: "notes" }, { action: "quiz", text: "x".repeat(12001) }]) {
    res = response();
    await study({ ...request("quiz"), body }, res);
    assert.equal(res.code, 400);
  }
});

test("study endpoint returns a valid user-scoped cached result", async () => {
  const originalFetch = global.fetch;
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-1" }) };
    return { ok: true, json: async () => [{ result: quiz }] };
  };
  try {
    const res = response();
    await study(request("quiz"), res);
    assert.equal(res.code, 200);
    assert.deepEqual(res.body, quiz);
    assert.equal(calls.length, 2);
    assert.match(calls[1].url, /user_id=eq/);
    assert.equal(calls[1].options.headers.Authorization, "Bearer token");
  } finally { global.fetch = originalFetch; }
});

test("study endpoint validates and caches each kind of generated result", async () => {
  const originalFetch = global.fetch;
  for (const [action, result] of [["quiz", quiz], ["simplify", { bullets: ["An idea"], analogy: "Like a map." }]]) {
    const calls = [];
    global.fetch = async (url, options) => {
      calls.push({ url: String(url), options });
      if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-1" }) };
      if (String(url).includes("/rest/v1/study_cache") && options.method !== "POST") return { ok: true, json: async () => [] };
      if (String(url).includes("generativelanguage.googleapis.com")) return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }] }) };
      return { ok: true };
    };
    try {
      const res = response();
      await study(request(action), res);
      assert.equal(res.code, 200);
      const write = calls.find(call => call.options.method === "POST" && call.url.includes("/rest/v1/study_cache"));
      assert.equal(JSON.parse(write.options.body).user_id, "user-1");
    } finally { global.fetch = originalFetch; }
  }
});

test("study endpoint rejects malformed quiz output and reports rate limits", async () => {
  const originalFetch = global.fetch;
  let limited = false;
  global.fetch = async url => {
    if (String(url).endsWith("/auth/v1/user")) return { ok: true, json: async () => ({ id: "user-1" }) };
    if (String(url).includes("/rest/v1/study_cache")) return { ok: true, json: async () => [] };
    if (limited) return { ok: false, status: 429 };
    return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ questions: [{ type: "choice", prompt: "Choose", answer: "A", options: ["B", "C"] }] }) }] } }] }) };
  };
  try {
    let res = response();
    await study(request("quiz"), res);
    assert.equal(res.code, 502);
    limited = true;
    res = response();
    await study(request("quiz"), res);
    assert.equal(res.code, 429);
  } finally { global.fetch = originalFetch; }
});
