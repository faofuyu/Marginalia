const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");

test("signup validates and sends the display name and normalized username", async () => {
  const code = source.slice(source.indexOf("async function submitAuth("), source.indexOf("async function signOut("));
  const messages = [];
  const button = { disabled: false };
  let request;
  const context = vm.createContext({
    FormData: class { constructor(form) { this.form = form; } get(name) { return this.form[name]; } },
    document: { getElementById: () => button },
    location: { origin: "https://example.test", pathname: "/" },
    console,
    showAuthMessage: message => messages.push(message),
    setAuthMode() {},
    authClient: { auth: { signUp: async data => {
      request = data;
      return { data: { session: null }, error: null };
    } } },
    authMode: "signup"
  });
  vm.runInContext(code, context);
  let prevented = false;
  await context.submitAuth({
    preventDefault() { prevented = true; },
    currentTarget: { email: " User@Example.test ", password: "password", name: " Study Reader ", username: " Reader_1 " }
  });
  assert.equal(prevented, true);
  assert.equal(request.email, "user@example.test");
  assert.equal(request.options.data.display_name, "Study Reader");
  assert.equal(request.options.data.username, "reader_1");
  assert.equal(button.disabled, false);

  request = null;
  await context.submitAuth({
    preventDefault() {},
    currentTarget: { email: "user@example.test", password: "password", name: "  ", username: "reader_1" }
  });
  assert.equal(request, null);
  assert.match(messages.at(-1), /display name/);
  assert.equal(button.disabled, false);
});

test("account identity displays a username and labels unsynced changes", () => {
  const code = source.slice(source.indexOf("function showAccountIdentity("), source.indexOf("async function setAuthenticatedUser("));
  const elements = Object.fromEntries(["user-name", "user-avatar", "user-username"].map(id => [id, { textContent: "" }]));
  const context = vm.createContext({ document: { getElementById: id => elements[id] } });
  vm.runInContext(code, context);
  context.showAccountIdentity({ display_name: "Reader", username: "reader_1" });
  assert.equal(elements["user-name"].textContent, "Reader");
  assert.equal(elements["user-username"].textContent, "@reader_1");
  context.showAccountIdentity({ display_name: "Reader", username: "new_name" }, "pending sync");
  assert.equal(elements["user-username"].textContent, "@new_name (pending sync)");
  context.showAccountIdentity({ display_name: "Reader", username: "" });
  assert.equal(elements["user-username"].textContent, "");
});
