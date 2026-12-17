const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
const organizer = source.slice(source.indexOf("function openOrganizeShelves("), source.indexOf("function openSubjectForm("));
const shelfHelper = source.slice(source.indexOf("function availableShelves("), source.indexOf("function safeColor("));
const escaping = source.slice(source.indexOf("function escapeHtml("), source.indexOf("function sanitizeNotes("));

function setup(state) {
  let submit;
  const context = vm.createContext({
    state, SHELVES: ["Math & Science", "Electives"],
    FormData: class { constructor(values) { this.values = values; } get(name) { return this.values[name] ?? null; } },
    openDialog(title, html) {
      context.title = title;
      context.html = html;
      return {
        close() { context.closed = true; },
        querySelector() { return { addEventListener(event, callback) { submit = callback; } }; }
      };
    },
    save() { context.saves = (context.saves || 0) + 1; },
    render() { context.renders = (context.renders || 0) + 1; },
    notify(message) { context.message = message; }
  });
  vm.runInContext(`${escaping}\n${shelfHelper}\n${organizer}`, context);
  return {
    context,
    submit(values) {
      let prevented = false;
      submit({ currentTarget: values, preventDefault() { prevented = true; } });
      assert.equal(prevented, true);
    }
  };
}

test("organizer moves duplicate-named books independently and keeps notebook data", () => {
  const subjects = [
    { id: "one", name: "Biology", detail: "First class" },
    { id: "two", name: "Biology", shelf: "Math & Science" }
  ];
  const notes = { one: { html: "notes", pages: [{ html: "page two" }] }, two: { recall: "remember this" } };
  const originalNotes = structuredClone(notes);
  const state = { subjects, notes, customShelves: ['Study & "review"'] };
  const { context, submit } = setup(state);
  context.openOrganizeShelves();
  assert.match(context.html, /Study &amp; &quot;review&quot;/);
  assert.match(context.html, /First class/);
  submit({ "book-0": 'Study & "review"', "book-1": "Electives" });
  assert.equal(subjects[0].shelf, 'Study & "review"');
  assert.equal(subjects[1].shelf, "Electives");
  assert.deepEqual(state.notes, originalNotes);
  assert.deepEqual(subjects.map(book => book.id), ["one", "two"]);
  assert.equal(context.saves, 1);
  assert.equal(context.renders, 1);
  assert.equal(context.closed, true);
});

test("archived books remain archived unless explicitly moved from the notebook", () => {
  const book = { id: "archived", name: "History", shelf: "Electives", archivedYear: "2025" };
  const state = { subjects: [book], customShelves: ["New year"], notes: { archived: { html: "keep me" } } };
  const { context, submit } = setup(state);
  context.openOrganizeShelves("archived");
  assert.equal(context.title, "Move book to shelf");
  assert.match(context.html, /Archived: 2025 \(keep archived\)/);
  submit({ "book-0": "" });
  assert.equal(book.archivedYear, "2025");
  assert.equal(context.saves, undefined);
  context.openOrganizeShelves("archived");
  submit({ "book-0": "New year" });
  assert.equal(book.shelf, "New year");
  assert.equal(book.archivedYear, undefined);
  assert.equal(state.notes.archived.html, "keep me");
  assert.equal(context.saves, 1);
});

test("unavailable shelves and the Electives default remain unchanged without a move", () => {
  const subjects = [{ id: "one", name: "<Book>" }, { id: "two", name: "Other", shelf: "Old shelf" }];
  const { context, submit } = setup({ subjects, customShelves: [] });
  context.openOrganizeShelves();
  assert.match(context.html, /&lt;Book&gt;/);
  assert.match(context.html, /Current shelf: Old shelf \(unavailable\)/);
  submit({ "book-0": "Electives", "book-1": "" });
  assert.equal(subjects[0].shelf, undefined);
  assert.equal(subjects[1].shelf, "Old shelf");
  assert.equal(context.saves, undefined);
});

test("rejects invalid destinations without changing any books", () => {
  const subjects = [{ id: "one", name: "First" }, { id: "two", name: "Second" }];
  const { context, submit } = setup({ subjects, customShelves: [] });
  context.openOrganizeShelves();
  submit({ "book-0": "Math & Science", "book-1": "Invalid" });
  assert.equal(subjects[0].shelf, undefined);
  assert.equal(subjects[1].shelf, undefined);
  assert.match(context.message, /available bookshelf/);
  assert.equal(context.closed, undefined);
});
