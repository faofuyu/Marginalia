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
    state,
    FormData: class { constructor(values) { this.values = values; } get(name) { return this.values[name] ?? null; } },
    openDialog(title, html) {
      context.title = title;
      context.html = html;
      return {
        close() { context.closed = true; },
        querySelector() { return { addEventListener(event, callback) { submit = callback; } }; },
        querySelectorAll() { return []; }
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

test("legacy shelf assignments and books without a shelf remain available without a move", () => {
  const subjects = [{ id: "one", name: "<Book>" }, { id: "two", name: "Other", shelf: "Old shelf" }];
  const { context, submit } = setup({ subjects, customShelves: [] });
  context.openOrganizeShelves();
  assert.match(context.html, /&lt;Book&gt;/);
  assert.match(context.html, /<option value="Old shelf" selected>Old shelf<\/option>/);
  submit({ "book-0": "Electives", "book-1": "Old shelf" });
  assert.equal(subjects[0].shelf, undefined);
  assert.equal(subjects[1].shelf, "Old shelf");
  assert.equal(context.saves, undefined);
});

test("rejects invalid destinations without changing any books", () => {
  const subjects = [{ id: "one", name: "First" }, { id: "two", name: "Second" }];
  const { context, submit } = setup({ subjects, customShelves: ["Math & Science"] });
  context.openOrganizeShelves();
  submit({ "book-0": "Math & Science", "book-1": "Invalid" });
  assert.equal(subjects[0].shelf, undefined);
  assert.equal(subjects[1].shelf, undefined);
  assert.match(context.message, /available bookshelf/);
  assert.equal(context.closed, undefined);
});

test("new libraries start with no preset shelves and retain legacy shelves with books", () => {
  const state = { subjects: [], customShelves: [] };
  const { context } = setup(state);
  assert.deepEqual(Array.from(context.availableShelves()), []);
  state.customShelves.push("My projects");
  state.subjects.push(
    { id: "one", name: "Biology", shelf: "Math & Science" },
    { id: "two", name: "Art" },
    { id: "three", name: "Chemistry", shelf: "Math & Science", archivedYear: "2025" }
  );
  assert.deepEqual(Array.from(context.availableShelves()), ["My projects", "Math & Science", "Electives"]);
});

test("adding the first book guides students through creating a shelf", () => {
  const state = { subjects: [], customShelves: [] };
  const handlers = {};
  const context = vm.createContext({
    state,
    FormData: class { constructor(values) { this.values = values; } get(name) { return this.values[name] ?? null; } },
    openDialog(title, html) {
      context.title = title;
      context.html = html;
      return {
        close() {},
        querySelector(selector) {
          return { addEventListener(event, callback) { handlers[`${selector}:${event}`] = callback; } };
        }
      };
    },
    save() { context.saves = (context.saves || 0) + 1; },
    render() {},
    notify(message) { context.message = message; }
  });
  const forms = source.slice(source.indexOf("function openSubjectForm("), source.indexOf("function openPennantForm("));
  vm.runInContext(`${escaping}\n${shelfHelper}\n${forms}`, context);
  context.openSubjectForm();
  assert.equal(context.title, "Create a shelf first");
  handlers["[data-create-shelf]:click"]();
  assert.equal(context.title, "Add a bookshelf");
  handlers["#shelf-form:submit"]({ preventDefault() {}, currentTarget: { name: "Study plans" } });
  assert.deepEqual(Array.from(state.customShelves), ["Study plans"]);
  assert.equal(context.title, "Add a subject book");
  assert.match(context.html, /Study plans/);
  assert.equal(context.saves, 1);
});

test("book deletion requires confirmation and preserves history and other books", () => {
  const state = {
    subjects: [{ id: "one", name: "Biology" }, { id: "two", name: "Biology", archivedYear: "2025" }],
    notes: { one: { html: "keep" }, two: { pages: [{ audio: "recording" }] } },
    sessions: [{ subjectId: "two", duration: 10 }, { subjectId: "one", subjectName: "Old title" }],
    room: { focusSubjectId: "two" }
  };
  let confirmed = false;
  const context = vm.createContext({
    state, window: { confirm(message) { context.prompt = message; return confirmed; } },
    save() { context.saves = (context.saves || 0) + 1; },
    render() { context.renders = (context.renders || 0) + 1; },
    notify(message) { context.message = message; }
  });
  const subjectLookup = source.slice(source.indexOf("function subjectById("), source.indexOf("function availableShelves("));
  const deletion = source.slice(source.indexOf("function deleteBook("), source.indexOf("function openOrganizeShelves("));
  vm.runInContext(`let activeSubjectId = "two"; ${subjectLookup}\n${deletion}`, context);
  assert.equal(context.deleteBook("two"), false);
  assert.equal(state.subjects.length, 2);
  assert.ok(state.notes.two);
  assert.equal(context.saves, undefined);
  assert.match(context.prompt, /pages, notes, quizzes, and recordings/);
  confirmed = true;
  assert.equal(context.deleteBook("two"), true);
  assert.deepEqual(state.subjects.map(book => book.id), ["one"]);
  assert.deepEqual(state.notes, { one: { html: "keep" } });
  assert.equal(state.sessions[0].subjectName, "Biology");
  assert.equal(state.sessions[1].subjectName, "Old title");
  assert.equal(state.room.focusSubjectId, "");
  assert.equal(vm.runInContext("activeSubjectId", context), null);
  assert.equal(context.saves, 1);
  assert.equal(context.renders, 1);
});
