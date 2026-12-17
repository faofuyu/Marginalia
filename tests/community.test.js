const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");

test("the private room shows honest friends and presence empty states", () => {
  const code = source.slice(source.indexOf("function renderCommunity()"), source.indexOf("function renderResources()"));
  const context = vm.createContext({
    state: { room: {}, subjects: [] },
    recentSessions: () => [],
    escapeHtml: value => value
  });
  const html = vm.runInContext(`${code}; renderCommunity()`, context);
  assert.match(html, /No study friends added yet\. Invite a classmate or connect in the Community Room\./);
  assert.match(html, /The library reading room is quiet right now\. Start a study session to take a seat at the table\./);
  assert.match(html, /Live presence is not connected yet/);
  assert.match(html, /Friend connections and invitations are not available yet/);
});

function shelfContext(query) {
  const loading = { textContent: "" };
  const dialog = {
    open: true,
    innerHTML: "",
    querySelector(selector) {
      if (selector === "#community-loading") return loading;
      return { addEventListener() {} };
    },
    querySelectorAll: () => []
  };
  const context = vm.createContext({
    dialog, loading, console: { error() {} },
    openDialog: () => dialog,
    notify(message) { context.notification = message; },
    escapeHtml: value => String(value).replaceAll("<", "&lt;"),
    authClient: { from: () => ({ select: () => ({ order: () => ({ limit: query }) }) }) }
  });
  const code = source.slice(source.indexOf("async function browseCommunityShelf()"), source.indexOf("function addFlashcard()"));
  vm.runInContext(`let isGuest = false, activeAuthUser = { id: "reader" }, syncEpoch = 1; ${code}`, context);
  return context;
}

test("the shelf only reports empty after a successful empty query", async () => {
  const context = shelfContext(async () => ({ data: [], error: null }));
  await vm.runInContext("browseCommunityShelf()", context);
  assert.match(context.dialog.innerHTML, /No shared study guides on this shelf yet—be the first to publish a simplified note or quiz!/);
  assert.match(context.dialog.innerHTML, /only Class Notes pages can be shared/);

  const failed = shelfContext(async () => ({ data: null, error: new Error("offline") }));
  await vm.runInContext("browseCommunityShelf()", failed);
  assert.match(failed.loading.textContent, /Couldn't load shared pages/);
  assert.doesNotMatch(failed.dialog.innerHTML, /No shared study guides/);
});

test("a guest or a changed session never displays a stale shelf response", async () => {
  const guest = shelfContext(async () => { throw new Error("Guests must not query"); });
  vm.runInContext("isGuest = true", guest);
  await vm.runInContext("browseCommunityShelf()", guest);
  assert.match(guest.notification, /Sign in/);
  assert.equal(guest.dialog.innerHTML, "");

  let resolveQuery;
  const context = shelfContext(() => new Promise(resolve => { resolveQuery = resolve; }));
  const pending = vm.runInContext("browseCommunityShelf()", context);
  vm.runInContext('activeAuthUser = { id: "other-reader" }; syncEpoch++', context);
  resolveQuery({ data: [], error: null });
  await pending;
  assert.equal(context.dialog.innerHTML, "");
});
