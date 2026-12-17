const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

test("editing a conflicting offline library never changes its expected revision", async () => {
  const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
  const localFunctions = source.slice(source.indexOf("function loadState("), source.indexOf("function setSyncStatus("));
  const loadFunction = source.slice(source.indexOf("async function loadAccountLibrary("), source.indexOf("function applyTheme("));
  const store = new Map([
    ["marginalia-v1:u", JSON.stringify({ subjects: [{ name: "Offline" }] })],
    ["marginalia-v1:sync:u", JSON.stringify({ revision: 2, dirty: true })]
  ]);
  const storage = {
    getItem: key => store.get(key) || null,
    setItem: (key, value) => store.set(key, value)
  };
  const query = { select() { return this; }, eq() { return this; }, async maybeSingle() {
    return { data: { revision: 3, data: { subjects: [{ name: "Cloud" }] } }, error: null };
  } };
  const context = vm.createContext({
    localStorage: storage, authClient: { from: () => query }, console,
    setSyncStatus() {}, notify() {}, clearTimeout() {}, setTimeout() {}, queueSync() {}
  });
  vm.runInContext(`
    const STORAGE_KEY = "marginalia-v1";
    const emptyState = () => ({ subjects: [], user: "" });
    let activeAuthUser = { id: "u" }, isGuest = false, syncRevision = null;
    let syncBlocked = false, syncLoadFailed = false, syncGeneration = 0, syncTimer = null, state;
    ${localFunctions}
    ${loadFunction}
  `, context);
  await vm.runInContext('loadAccountLibrary("u")', context).then(value => { context.loadedState = value; });
  vm.runInContext('state = loadedState; state.subjects[0].name = "Edited while blocked"; save()', context);
  assert.equal(JSON.parse(store.get("marginalia-v1:sync:u")).revision, 2);
  await vm.runInContext('loadAccountLibrary("u")', context);
  assert.equal(vm.runInContext("syncBlocked", context), true);
  assert.equal(JSON.parse(store.get("marginalia-v1:u")).subjects[0].name, "Edited while blocked");
});
