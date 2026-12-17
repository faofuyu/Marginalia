const STORAGE_KEY = "marginalia-v1";
const METHODS = ["Feynman", "Active recall", "Spaced repetition", "Interleaving", "Mind maps / graphic organizers", "Chunking", "Independent study"];
const QUOTES = [
  "You don't have to be perfect to make progress.",
  "A little progress each day adds up to big results.",
  "You can do hard things, one page at a time.",
  "Rest is part of the work, too.",
  "Don't wish it were easier. Wish you were better."
];
const VOCAB = [
  ["Luminous", "giving off or reflecting light; bright or shining"],
  ["Persevere", "to continue trying despite difficulty"],
  ["Curiosity", "a strong desire to know or learn something"],
  ["Resolute", "Firmly determined and unwavering"],
  ["Tenacity", "Holding onto a goal and refusing to let go"]
];
const RESOURCES = [
  { exam: "ACT", title: "ACT test overview", detail: "Learn about the sections, timing, and question formats.", url: "https://www.act.org/content/act/en/products-and-services/the-act/test-preparation.html" },
  { exam: "SAT", title: "Official SAT practice", detail: "Free practice and preparation from College Board.", url: "https://satsuite.collegeboard.org/practice" },
  { exam: "AP Exams", title: "AP course and exam pages", detail: "Explore AP subjects, exam information, and sample questions.", url: "https://apstudents.collegeboard.org/" },
  { exam: "General", title: "Build a steady study routine", detail: "Plan review sessions and leave room for breaks.", url: "https://www.edutopia.org/article/strategies-students-self-regulated-learning/" }
];
const emptyState = () => ({
  user: "",
  dailyTime: "09:00",
  dailyReminderEnabled: false,
  dailyPingDate: "",
  subjects: [],
  sessions: [],
  selectedMethods: [],
  notes: {},
  boardItems: [],
  boardImage: "",
  bannerImage: "",
  reflections: [],
  shareProgress: false,
  customStamps: [],
  friendRequests: [],
  room: { name: "Quiet Study Hall", noChat: false },
  assignments: [],
  linkedPlatforms: []
});
let state = emptyState();
let activeAuthUser = null;
let authClient = null;
let authMode = "signin";
let activeView = "library";
let activeSubjectId = null;
let sessionTimer = null;
let startedAt = null;
let ambientContext = null;
let ambientSource = null;
let mediaRecorder = null;
let recorderStream = null;
let speechRecognition = null;
let toastTimer = null;

function loadState(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(`${STORAGE_KEY}:${userId}`) || "{}");
    return { ...emptyState(), ...saved, user: saved.user || "" };
  } catch (error) {
    console.error("Could not load Marginalia data.", error);
    return emptyState();
  }
}

function save() {
  if (!activeAuthUser) return;
  try {
    localStorage.setItem(`${STORAGE_KEY}:${activeAuthUser.id}`, JSON.stringify(state));
  } catch (error) {
    console.error("Could not save Marginalia data.", error);
    notify("Couldn't save changes in this browser. Check available storage.");
  }
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function sanitizeNotes(html = "") {
  const parsed = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const allowed = new Set(["P", "H1", "H2", "H3", "BR", "B", "STRONG", "I", "EM", "U", "S", "UL", "OL", "LI", "BLOCKQUOTE", "MARK", "SPAN", "DIV"]);
  const cleanNode = node => {
    if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.textContent || "");
    if (node.nodeType !== Node.ELEMENT_NODE) return document.createDocumentFragment();
    const tag = node.tagName.toUpperCase();
    const cleanChildren = () => [...node.childNodes].map(cleanNode);
    if (!allowed.has(tag)) {
      const fragment = document.createDocumentFragment();
      cleanChildren().forEach(child => fragment.append(child));
      return fragment;
    }
    const element = document.createElement(tag.toLowerCase());
    if (tag === "SPAN" && node instanceof HTMLElement) {
      const background = node.style.backgroundColor;
      if (/^(#[\da-f]{3,8}|rgba?\([\d.,%\s]+\)|[a-z]{3,20})$/i.test(background)) {
        element.style.backgroundColor = background;
      }
    }
    cleanChildren().forEach(child => element.append(child));
    return element;
  };
  const container = document.createElement("div");
  [...parsed.body.childNodes].map(cleanNode).forEach(node => container.append(node));
  return container.innerHTML;
}

function notify(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function checkDailyReminder() {
  if (!state.user || !state.dailyReminderEnabled) return;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  if (time !== state.dailyTime || state.dailyPingDate === today) return;
  state.dailyPingDate = today;
  save();
  const quote = QUOTES[now.getDate() % QUOTES.length];
  const word = VOCAB[now.getDate() % VOCAB.length];
  notify(`A little inspiration: ${quote} Word of the day: ${word[0]}.`);
}

function dateLabel(date = new Date()) {
  return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(date);
}

async function setAuthenticatedUser(user, isNewAccount = false, showLoginCheckin = true) {
  const { data: profile, error } = await authClient
    .from("profiles")
    .select("username, display_name")
    .eq("id", user.id)
    .maybeSingle();
  if (error || !profile) {
    console.error("Could not load the account profile.", error);
    await authClient.auth.signOut();
    showAuthMessage("Your profile isn't set up yet. Run the Supabase SQL setup from the README, then try again.");
    return;
  }
  activeAuthUser = user;
  state = loadState(user.id);
  state.user = profile.display_name;
  document.getElementById("auth-screen").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("user-name").textContent = profile.display_name;
  document.getElementById("user-avatar").textContent = profile.display_name.charAt(0).toUpperCase() || "🌷";
  document.getElementById("today-label").textContent = dateLabel();
  render();
  if (showLoginCheckin) openCheckin(isNewAccount ? "signup" : null);
}

function showAuthMessage(message, isError = true) {
  const element = document.getElementById("auth-message");
  element.textContent = message;
  element.classList.toggle("success", !isError);
}

function setView(view) {
  activeView = view;
  activeSubjectId = null;
  document.querySelectorAll(".nav-link[data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  render();
}

function render() {
  const titles = { library: "My library", vision: "Vision board", checkout: "Quiet Hours Slip", community: "Community study room", resources: "Study resources" };
  document.getElementById("page-title").textContent = activeSubjectId ? subjectById(activeSubjectId)?.name || "Subject book" : titles[activeView] || "My library";
  document.getElementById("bell-count").textContent = getUnreadCount();
  document.getElementById("bell-count").classList.toggle("hidden", getUnreadCount() < 1);
  const content = document.getElementById("page-content");
  if (activeSubjectId) content.innerHTML = renderBook(activeSubjectId);
  else if (activeView === "library") content.innerHTML = renderLibrary();
  else if (activeView === "vision") content.innerHTML = renderVisionBoard();
  else if (activeView === "checkout") content.innerHTML = renderCheckoutHistory();
  else if (activeView === "community") content.innerHTML = renderCommunity();
  else content.innerHTML = renderResources();
  bindPageEvents();
}

function subjectById(id) { return state.subjects.find(subject => subject.id === id); }
function topBookshelf() {
  if (!state.subjects.length) return `<div class="muted">Your shelf is waiting for its first book.</div>`;
  const decorations = { flower: "✿", leaf: "❧", star: "✦", book: "✧" };
  return `<div class="book-shelf">${state.subjects.map((subject, index) => `<button class="book ${["sage", "rose", "blue", "gold", "plum"].includes(subject.cover) ? `cover-${subject.cover}` : `cover-${["sage", "rose", "blue", "gold", "plum"][index % 5]}`}" data-book="${escapeHtml(subject.id)}">${escapeHtml(subject.name)}<small>${decorations[subject.decor] || "✧"} ${escapeHtml(subject.detail || "Study notes")}</small></button>`).join("")}</div>`;
}
function recentSessions(limit = 4) {
  return state.sessions.slice().reverse().slice(0, limit);
}
function mostUsedMethod() {
  const counts = {};
  state.sessions.forEach(session => { if (session.method) counts[session.method] = (counts[session.method] || 0) + 1; });
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0] || ["Not enough sessions yet", 0];
}

function renderLibrary() {
  const quote = QUOTES[new Date().getDate() % QUOTES.length];
  const entry = VOCAB[new Date().getDate() % VOCAB.length];
  return `<div class="grid">
    <section class="stack">
      <div class="card welcome ${state.bannerImage ? "has-image" : ""}">
        ${state.bannerImage ? `<img class="custom-image" src="${state.bannerImage}" alt="">` : ""}
        <button class="button secondary small" data-action="banner-image" style="position:absolute;z-index:3;right:12px;top:12px">Change picture</button>
        <h2>Your little corner of focus</h2><p>Every page you turn is a step toward where you want to be. Ready for a cozy study session?</p>
        <button class="button" data-action="start-session">Start a study session →</button>
      </div>
      <section class="card pad">
        <div class="section-head"><h2>Your bookshelf</h2><button class="button quiet small" data-action="add-subject">＋ Add a subject</button></div>
        ${topBookshelf()}
        <div class="shelf-caption"><span>${state.subjects.length} subject books</span><button class="button quiet small" data-action="add-subject">Organize shelves ↗</button></div>
      </section>
      <section class="card pad">
        <div class="section-head"><div><h2>Need a study idea?</h2><span class="muted">Choose something to try for this session.</span></div><button class="button" data-action="study-ideas">Explore study methods →</button></div>
      </section>
    </section>
    <section class="stack">
      ${renderCheckoutFace()}
      <section class="card pad"><div class="eyebrow">A little reminder</div><blockquote>${escapeHtml(quote)}</blockquote><small class="muted">Today's encouragement ✨</small></section>
      <section class="card pad"><div class="flex"><div><h3>Word of the day: ${escapeHtml(entry[0])}</h3><span class="muted">${escapeHtml(entry[1])}</span></div><span>✦</span></div></section>
      <section class="card pad"><form id="daily-form"><div class="section-head"><div><h3>Daily inspiration</h3><small class="muted">Choose when Marginalia reminds you while the library is open.</small></div></div><div class="flex"><input type="time" name="time" value="${escapeHtml(state.dailyTime)}" aria-label="Daily inspiration time"><label><input type="checkbox" name="enabled" ${state.dailyReminderEnabled ? "checked" : ""}> Remind me</label><button class="button secondary small">Save</button></div></form></section>
      ${renderSoundControls()}
    </section>
  </div>`;
}

function renderCheckoutFace() {
  const last = recentSessions(5);
  const rows = last.map(session => `<div class="table-row"><span>${escapeHtml(subjectById(session.subjectId)?.name || session.subjectName || "Study session")}</span><span>${escapeHtml(session.durationText)}</span></div>`).join("");
  const most = mostUsedMethod();
  return `<section class="checkout" id="checkout-card"><div class="checkout-inner">
    <div class="checkout-face checkout-front">
      <h2 class="checkout-title">Quiet Hours Slip</h2><div class="table-head"><span>Subject</span><span>Time</span></div>
      ${rows || `<div class="table-row"><span>No sessions yet</span><span>Start studying!</span></div>`}
      ${Array.from({ length: Math.max(0, 5 - last.length) }, () => `<div class="table-row"><span></span><span></span></div>`).join("")}
      <div class="most-used"><strong>Most used study method</strong><br><small>${escapeHtml(most[0])}${most[1] ? ` · ${most[1]} sessions` : ""}</small></div>
      <button class="button secondary small flip-control" data-action="flip-checkout">Flip card ↻</button>
    </div>
    <div class="checkout-face checkout-back">
      <h2 class="checkout-title">Notes to my future self</h2>
      ${state.reflections.slice(-3).reverse().map(note => `<div class="note"><strong>${escapeHtml(note.subject)} · ${escapeHtml(note.date)}</strong><br>${escapeHtml(note.text)}</div>`).join("") || `<p class="muted">Your session reflections will appear here.</p>`}
      <button class="button quiet small" data-action="add-reflection">＋ Add a reflection</button>
      <button class="button secondary small flip-control" data-action="flip-checkout">Flip card ↻</button>
    </div>
  </div></section>`;
}

function renderCheckoutHistory() {
  const sessions = state.sessions.slice().reverse();
  const totalMinutes = state.sessions.reduce((total, session) => total + (Number(session.duration) || 0), 0);
  const filter = `<label class="field">Filter by subject <select id="session-filter"><option value="">All subjects</option>${state.subjects.map(subject => `<option value="${escapeHtml(subject.id)}">${escapeHtml(subject.name)}</option>`).join("")}</select></label>`;
  const rows = sessions.map(session => `<article class="card pad session-history-item" data-subject="${escapeHtml(session.subjectId || "")}">
    <div class="section-head"><div><h3>${escapeHtml(subjectById(session.subjectId)?.name || session.subjectName || "Study session")}</h3><span class="muted">${escapeHtml(session.date || "Date not recorded")} · ${escapeHtml(session.method || "Independent study")}</span></div><strong>${escapeHtml(session.durationText || `${session.duration || 0} min`)}</strong></div>
    ${session.reflection ? `<div class="note">${escapeHtml(session.reflection)}</div>` : ""}
  </article>`).join("");
  return `<section class="card pad"><div class="section-head"><div><h2>Your Quiet Hours Slip</h2><p class="muted">Every finished study session is saved here on this device.</p></div><button class="button secondary small" data-action="export-sessions">Download history</button></div>
    <div class="chips" style="margin-bottom:16px"><span class="chip">${sessions.length} sessions</span><span class="chip">${totalMinutes} total minutes</span><span class="chip">Most used: ${escapeHtml(mostUsedMethod()[0])}</span></div>
    ${filter}
    <div id="session-history">${rows || `<p class="muted">No study sessions yet. Start a session from My Library and your checkout slip will fill in here.</p>`}</div>
  </section>`;
}

function renderSoundControls() {
  return `<section class="card pad"><div class="section-head"><h3>Settle into a sound</h3></div><div class="chips">
    <button class="chip" data-sound="rain">🌧️ Rain</button><button class="chip" data-sound="fire">🔥 Fire crackling</button><button class="chip" data-sound="stop">Ⅱ Stop</button>
  </div><small class="muted">Ambient sound is generated locally in your browser.</small></section>`;
}

function renderVisionBoard() {
  const bg = state.boardImage ? `style="background-image:linear-gradient(#fff5 0 0),url('${state.boardImage}');background-size:cover;background-position:center"` : "";
  return `<section class="card pad">
    <div class="section-head"><div><h2>Your vision board</h2><p class="muted">Arrange your goals, reminders, and inspiration.</p></div><div class="chips">
      <button class="button secondary small" data-action="canva">Design in Canva &amp; Upload ↗</button><button class="button small" data-action="board-image">Upload image</button>
    </div></div>
    <div class="toolbar"><button data-action="add-text">＋ Text box</button><select id="board-font" aria-label="Text box font"><option>Georgia</option><option>Arial</option><option>Trebuchet MS</option><option>Courier New</option><option>cursive</option></select><button data-action="save-board">Save board</button></div>
    <div class="board" id="vision-board" ${bg}>${state.boardItems.map((item, index) => `<div class="board-item" data-board-item="${index}" style="left:${item.x}%;top:${item.y}%;font-family:${escapeHtml(item.font)}"><textarea aria-label="Vision board text">${escapeHtml(item.text)}</textarea><button class="button quiet small" data-action="delete-board-item" data-index="${index}" aria-label="Remove text box">×</button></div>`).join("")}</div>
    <p class="muted">Drag and resize text boxes; edits are saved in this browser.</p>
  </section>`;
}

function renderBook(id) {
  const subject = subjectById(id);
  if (!subject) return `<p>That subject book is no longer on the shelf.</p>`;
  const note = state.notes[id] || { html: "", paper: "line" };
  const paperClass = note.paper === "grid" ? "grid-paper" : note.paper === "dot" ? "dot-paper" : "";
  return `<section class="card pad">
    <div class="section-head"><div><h2>${escapeHtml(subject.name)}</h2><p class="muted">${escapeHtml(subject.detail || "Your subject book")}</p></div>
      <div class="chips"><button class="button secondary small" data-action="edit-subject">Decorate book</button><button class="button secondary small" data-action="record">🎙 Record lesson</button><button class="button secondary small" data-action="upload-notes">Upload notes</button><button class="button quiet small" data-action="back-library">← Bookshelf</button></div></div>
    <div class="toolbar"><button data-format="bold"><b>B</b></button><button data-format="italic"><i>I</i></button><button data-format="underline"><u>U</u></button><button data-format="strikeThrough"><s>S</s></button><button data-action="highlight">Highlight</button><button data-action="margin-note">Margin note</button><button data-action="sticky-note">Sticky note</button>
      <select data-paper><option value="line" ${note.paper === "line" ? "selected" : ""}>Lined paper</option><option value="grid" ${note.paper === "grid" ? "selected" : ""}>Grid paper</option><option value="dot" ${note.paper === "dot" ? "selected" : ""}>Dot paper</option></select>
      <button class="button small" data-action="save-notes">Save notes</button></div>
    <div id="book-editor" class="paper ${paperClass}" contenteditable="true" aria-label="Editable notes for ${escapeHtml(subject.name)}">${sanitizeNotes(note.html) || `<h3>${escapeHtml(subject.name)} notes</h3><p>Start writing your notes here. Select text to format, highlight, underline, or strike through it.</p>`}</div>
    <section class="card pad" style="margin-top:16px"><div class="section-head"><h3>Lesson recordings &amp; transcripts</h3></div><div id="recording-status" class="muted">Record a lesson to add audio and a transcript here.</div></section>
    <input id="note-file" type="file" accept=".txt,.md,.html,.pdf,.doc,.docx" hidden>
  </section>`;
}

function renderCommunity() {
  const blocked = state.room.noChat;
  return `<div class="grid">
    <section class="stack">
      <section class="card welcome"><h2>Study together, at your own pace</h2><p>Join a cozy room, work alongside friends, and share helpful notes in your books.</p><button class="button" data-action="create-room">＋ Create a room</button></section>
      <section class="card pad"><div class="section-head"><h2>${escapeHtml(state.room.name)}</h2><span class="chip">● Study room</span></div><p class="muted">A quiet shared study space. Room members can collaborate on permitted book notes.</p>
        <div class="room-card"><div class="flex"><div><strong>Quiet focus session</strong><div class="muted">3 students · AP Biology</div></div><button class="button small" data-action="join-room">${state.room.joined ? "Leave room" : "Join room"} →</button></div>
          <div class="setting-row"><div><strong>No chat box</strong><small>Chat can be disabled by the room host.</small></div><span class="chip">${blocked ? "On" : "Off"}</span></div>
          ${blocked ? `<div class="recommend">This room has chat turned off. Shared annotations remain available.</div>` : `<div class="chat-box"><div id="chat-messages"><p class="muted">Ava: Working on cell transport today!</p></div><form id="chat-form" class="flex"><input name="message" aria-label="Chat message" placeholder="Say hello to your study room" required maxlength="250"><button class="button small">Send</button></form></div>`}
        </div>
      </section>
      <section class="card pad"><div class="section-head"><h2>Shared book notes</h2><span class="chip">AP Biology · Chapter 4</span></div><div class="note"><span class="chip">Highlighted</span><span class="chip">Margin note</span><p>“The cell membrane regulates what enters and leaves the cell.”</p><p>Compare diffusion with active transport—does it need energy?</p><small class="muted">Ava · shared with room</small></div><button class="button quiet small" data-action="share-annotation">＋ Add an annotation</button></section>
    </section>
    <section class="stack">
      <section class="card pad"><div class="section-head"><h2>Room controls</h2><span class="muted">Host settings</span></div><label class="setting-row"><span><strong>No chat box</strong><small>Shared notes still work when chat is off.</small></span><input type="checkbox" data-room-no-chat ${blocked ? "checked" : ""}></label><div class="setting-row"><span><strong>Book sharing</strong><small>Only share books you choose.</small></span><span class="chip">Private by default</span></div></section>
      <section class="card pad"><div class="section-head"><h2>Friends</h2><button class="button secondary small" data-action="add-friend">＋ Add friend</button></div>
        <label class="setting-row"><span><strong>Share my study progress</strong><small>Friends only see progress if you turn this on.</small></span><input type="checkbox" data-share-progress ${state.shareProgress ? "checked" : ""}></label>
        ${state.friendRequests.map((friend,index) => `<div class="friend-row"><span class="avatar">🌷</span><div style="flex:1"><strong>${escapeHtml(friend)}</strong><small class="muted">Wants to connect</small></div><button class="button small" data-action="accept-friend" data-index="${index}">Accept</button></div>`).join("")}
        <div class="friend-row"><span class="avatar">🍃</span><div><strong>Ava</strong><small class="muted">${state.shareProgress ? "Studying biology · progress shared" : "Progress hidden until you choose to share"}</small></div></div>
        <div class="friend-row"><span class="avatar">☕</span><div><strong>Noah</strong><small class="muted">Taking a short break</small></div></div>
      </section>
      <section class="card pad"><h3>Send an encouragement stamp</h3><div class="chips" style="margin:12px 0">${["Stay hydrated!","You can do this!","You're doing great!","Take a quick break!",...state.customStamps].map(stamp => `<button class="chip" data-stamp="${escapeHtml(stamp)}">${escapeHtml(stamp)}</button>`).join("")}</div><button class="button quiet small" data-action="custom-stamp">＋ Create a custom stamp</button><p class="muted">Custom messages are filtered. You can also report or block unwanted messages.</p></section>
    </section>
  </div>`;
}

function renderResources() {
  return `<section class="card pad"><div class="section-head"><div><h2>Study resources</h2><p class="muted">Official exam guides and a few places to begin.</p></div><select id="resource-filter"><option>All exams</option><option>ACT</option><option>SAT</option><option>AP Exams</option><option>General</option></select></div>
  <div class="resource-grid">${RESOURCES.map(resource => `<article class="resource" data-exam="${resource.exam}"><span class="chip">${resource.exam}</span><h3 style="margin:10px 0">${resource.title}</h3><p class="muted">${resource.detail}</p><a href="${resource.url}" target="_blank" rel="noopener noreferrer">Open resource ↗</a></article>`).join("")}</div></section>
  <section class="card pad" style="margin-top:18px"><h3>Classroom platforms</h3><p class="muted">Connectors for Google Classroom, Schoology, and other class platforms need a secure server-side integration and school permission. This starter shows where those connections will live.</p><button class="button secondary small" data-action="classroom-links">Manage classroom links</button></section>`;
}

function getUnreadCount() { return Math.min(9, state.assignments.length + state.friendRequests.length); }

function openDialog(title, body, className = "") {
  const dialog = document.getElementById("modal");
  dialog.className = className;
  dialog.innerHTML = `<div class="dialog-head"><h2>${escapeHtml(title)}</h2><button class="button quiet small" data-close-dialog aria-label="Close dialog">✕</button></div>${body}`;
  dialog.showModal();
  dialog.querySelectorAll("[data-close-dialog]").forEach(button => button.addEventListener("click", () => dialog.close()));
  return dialog;
}

function openCheckin(after = null) {
  const dialog = openDialog("A little check-in 🌿", `<p>How's your headspace today?</p><div class="chips mood-options" style="margin:15px 0"><button class="chip">🌧️ A little low</button><button class="chip">☁️ Okay</button><button class="chip">🌤️ Pretty good</button><button class="chip">☀️ Great</button></div><div class="flex"><button class="button quiet" data-skip>Skip for now</button><button class="button" data-continue>Continue</button></div>`);
  dialog.querySelectorAll(".mood-options .chip").forEach(chip => chip.addEventListener("click", () => {
    dialog.querySelectorAll(".mood-options .chip").forEach(option => option.classList.remove("selected"));
    chip.classList.add("selected");
  }));
  const proceed = () => {
    dialog.close();
    if (after === "methods") openMethodPicker("session");
    if (after === "signup") openMethodPicker("signup");
  };
  dialog.querySelector("[data-skip]").addEventListener("click", proceed);
  dialog.querySelector("[data-continue]").addEventListener("click", proceed);
}

function openMethodPicker(mode = "signup") {
  const isSignup = mode === "signup";
  const selected = isSignup ? state.selectedMethods : [];
  const dialog = openDialog(isSignup ? "How do you usually like to study?" : "How would you like to study today?", `
    <p>${isSignup ? "Choose any methods you enjoy. You can change these preferences anytime." : "Choose one method to try, or pick a Pomodoro timer for this session."}</p>
    <div class="chips method-choices" style="margin:15px 0">${METHODS.map(method => `<button class="chip ${selected.includes(method) ? "selected" : ""}" data-method="${escapeHtml(method)}">${escapeHtml(method)}</button>`).join("")}</div>
    ${isSignup ? "" : `<div class="field"><label for="session-subject">Subject</label><select id="session-subject">${state.subjects.map(subject => `<option value="${escapeHtml(subject.id)}">${escapeHtml(subject.name)}</option>`).join("") || `<option value="">Add a subject first</option>`}</select></div><div id="method-recommendation" class="recommend"><strong>✦ What's recommended for the subjects you're taking</strong><span></span></div><label class="setting-row"><span><strong>Pomodoro timer</strong><small>25 minutes focus, then a short break.</small></span><input id="pomodoro-toggle" type="checkbox"></label>`}
    <div class="flex"><button class="button quiet" data-later>${isSignup ? "Maybe later" : "Not sure yet"}</button><button class="button" data-save>${isSignup ? "Save preferences" : "Start studying"}</button></div>`);
  dialog.querySelectorAll("[data-method]").forEach(button => button.addEventListener("click", () => {
    if (isSignup) button.classList.toggle("selected");
    else {
      dialog.querySelectorAll("[data-method]").forEach(item => item.classList.remove("selected"));
      button.classList.add("selected");
    }
  }));
  const subjectSelect = dialog.querySelector("#session-subject");
  const updateRecommendation = () => {
    if (!subjectSelect) return;
    const name = subjectById(subjectSelect.value)?.name || "";
    const recommendation = /math|algebra|calculus|physics/i.test(name)
      ? "Try interleaving problem types, then use active recall to check which steps you remember."
      : /english|literature|history|language|writing/i.test(name)
        ? "Try the Feynman technique to explain key ideas in your own words, with active recall for important details."
        : "Try active recall to check what you remember, then spaced repetition to revisit tricky terms later.";
    dialog.querySelector("#method-recommendation span").textContent = recommendation;
  };
  subjectSelect?.addEventListener("change", updateRecommendation);
  updateRecommendation();
  dialog.querySelector("[data-later]").addEventListener("click", () => dialog.close());
  dialog.querySelector("[data-save]").addEventListener("click", () => {
    if (isSignup) {
      state.selectedMethods = [...dialog.querySelectorAll("[data-method].selected")].map(button => button.dataset.method);
      save();
      dialog.close();
      return;
    }
    const subjectId = dialog.querySelector("#session-subject")?.value;
    if (!subjectId) {
      notify("Add a subject book before starting a study session.");
      dialog.close();
      openSubjectForm();
      return;
    }
    const method = dialog.querySelector("[data-method].selected")?.dataset.method || "Independent study";
    const pomodoro = dialog.querySelector("#pomodoro-toggle").checked;
    dialog.close();
    startSession(subjectId, method, pomodoro);
  });
}

function startSession(subjectId, method, pomodoro) {
  startedAt = Date.now();
  let seconds = 0;
  const dialog = openDialog("Your study session", `<p><strong>${escapeHtml(subjectById(subjectId)?.name || "Study session")}</strong> · ${escapeHtml(method)}</p><div id="session-clock" style="margin:22px 0;text-align:center;font:36px Georgia,serif">00:00</div>${pomodoro ? `<p class="recommend">Pomodoro focus: 25 minutes. Take a quick break when the timer ends.</p>` : ""}<div class="field"><label for="session-reflection">A note for future you (optional)</label><textarea id="session-reflection" rows="3" placeholder="After today's session, I need to review..."></textarea></div><div class="flex"><button class="button secondary" data-end-session>Finish &amp; stamp</button><button class="button quiet" data-cancel-session>Cancel session</button></div>`);
  sessionTimer = setInterval(() => {
    seconds++;
    const clock = dialog.querySelector("#session-clock");
    if (clock) clock.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
    if (pomodoro && seconds === 25 * 60) notify("Pomodoro focus complete—take a short break!");
  }, 1000);
  dialog.querySelector("[data-cancel-session]").addEventListener("click", () => {
    clearInterval(sessionTimer);
    sessionTimer = null;
    startedAt = null;
    dialog.close();
  });
  dialog.querySelector("[data-end-session]").addEventListener("click", () => {
    const duration = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
    const reflection = dialog.querySelector("#session-reflection").value.trim();
    const subject = subjectById(subjectId);
    state.sessions.push({ subjectId, subjectName: subject?.name || "Study session", method, duration, durationText: `${duration} min`, date: new Date().toLocaleDateString(), reflection });
    if (reflection) state.reflections.push({ subject: subject?.name || "Study session", text: reflection, date: new Date().toLocaleDateString() });
    save();
    clearInterval(sessionTimer);
    sessionTimer = null;
    startedAt = null;
    dialog.close();
    render();
    notify("Study session stamped on your checkout card!");
  });
}

function openSubjectForm(existing = null) {
  const dialog = openDialog(existing ? "Edit subject book" : "Add a subject book", `<form id="subject-form">
    <div class="field"><label for="subject-name">Subject</label><input id="subject-name" name="name" required maxlength="50" value="${escapeHtml(existing?.name || "")}" placeholder="e.g. AP Biology"></div>
    <div class="field"><label for="subject-detail">Shelf label</label><input id="subject-detail" name="detail" maxlength="60" value="${escapeHtml(existing?.detail || "")}" placeholder="e.g. Life & cells"></div>
    <div class="field"><label for="subject-cover">Book cover</label><select id="subject-cover" name="cover"><option value="sage" ${existing?.cover === "sage" ? "selected" : ""}>Sage</option><option value="rose" ${existing?.cover === "rose" ? "selected" : ""}>Rose</option><option value="blue" ${existing?.cover === "blue" ? "selected" : ""}>Blue</option><option value="gold" ${existing?.cover === "gold" ? "selected" : ""}>Honey</option><option value="plum" ${existing?.cover === "plum" ? "selected" : ""}>Plum</option></select></div>
    <div class="field"><label for="subject-decor">Spine decoration</label><select id="subject-decor" name="decor"><option value="flower" ${existing?.decor === "flower" ? "selected" : ""}>✿ Flower</option><option value="leaf" ${existing?.decor === "leaf" ? "selected" : ""}>❧ Leaf</option><option value="star" ${existing?.decor === "star" ? "selected" : ""}>✦ Star</option><option value="book" ${existing?.decor === "book" ? "selected" : ""}>✧ Classic</option></select></div>
    <div class="flex"><button type="button" class="button quiet" data-close-dialog>Cancel</button><button class="button">${existing ? "Save book" : "Add to shelf"}</button></div>
  </form>`);
  dialog.querySelector("#subject-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = data.get("name").trim();
    const detail = data.get("detail").trim();
    const cover = data.get("cover");
    const decor = data.get("decor");
    if (existing) Object.assign(existing, { name, detail, cover, decor });
    else state.subjects.push({ id: crypto.randomUUID(), name, detail, cover, decor });
    save();
    dialog.close();
    render();
  });
}

async function prepareImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > 20 * 1024 * 1024) throw new Error("Choose an image smaller than 20 MB.");
  const bitmap = await createImageBitmap(file);
  const maxDimension = 1400;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't prepare the image.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", .78);
}

function uploadImage(onLoad, accept = "image/*") {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = accept;
  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;
    if (file.type.startsWith("image/")) {
      try {
        onLoad(await prepareImage(file));
      } catch (error) {
        notify(error instanceof Error ? error.message : "Could not read that image.");
      }
    } else if (file.type === "text/plain" || file.name.endsWith(".md")) {
      const reader = new FileReader();
      reader.addEventListener("load", () => onLoad(escapeHtml(String(reader.result)).replace(/\n/g, "<br>")));
      reader.addEventListener("error", () => notify("Could not read that file."));
      reader.readAsText(file);
    } else {
      notify("This local preview supports image and plain-text uploads.");
    }
  });
  input.click();
}

function safeStamp(value) {
  const blocked = /\b(?:fuck|shit|bitch|asshole|bastard|dick|cunt|wtf)\b/i;
  return value.trim().length <= 60 && !blocked.test(value);
}

function renderPostcardDialog() {
  const cards = [
    ...state.assignments.map(task => ({
      message: task.title,
      details: [`${task.subject} · ${task.due}`, task.detail || "A new class assignment", ""],
      source: task.platform
    })),
    ...state.friendRequests.map(friend => ({
      message: `${friend} sent you a friend request!`,
      details: [`${friend} · Today`, "Connect to share study progress", ""],
      source: "Marginalia"
    }))
  ];
  if (!cards.length) cards.push({ message: "Your desk is quiet for now.", details: ["No new reminders", "Your next study session is waiting", ""], source: "Marginalia" });
  let index = 0;
  const dialog = openDialog("The librarian's desk bell 🔔", `<p class="muted">Flip through your latest reminders like a little stack of mail.</p>
    <div class="postcard-nav"><button class="button secondary" data-prev aria-label="Previous notification">←</button><span id="postcard-count" class="muted"></span><button class="button secondary" data-next aria-label="Next notification">→</button></div>
    <article class="postcard"><div class="postcard-top">POSTCARD <span style="float:right;border:1px dotted;padding:4px;font-size:9px;letter-spacing:1px">STAMP<br>HERE</span></div>
      <div class="postcard-body"><div class="postcard-message" id="postcard-message"></div><div class="postcard-details" id="postcard-details"></div></div>
      <div class="muted" style="margin-top:8px;font:12px Georgia,serif;letter-spacing:2px">FROM: <span id="postcard-source"></span></div></article>
    <div class="flex" style="margin-top:14px"><div><button class="button quiet" data-platform-settings>Manage classroom links</button><button class="button quiet" data-add-reminder>＋ Add assignment reminder</button></div><button class="button" data-close-dialog>Done</button></div>`);
  const show = () => {
    const card = cards[index];
    dialog.querySelector("#postcard-message").textContent = card.message;
    dialog.querySelector("#postcard-source").textContent = card.source;
    dialog.querySelector("#postcard-count").textContent = `Postcard ${index + 1} of ${cards.length}`;
    dialog.querySelector("#postcard-details").innerHTML = card.details.map(detail => `<div>${escapeHtml(detail)}</div>`).join("");
  };
  dialog.querySelector("[data-prev]").addEventListener("click", () => { index = (index - 1 + cards.length) % cards.length; show(); });
  dialog.querySelector("[data-next]").addEventListener("click", () => { index = (index + 1) % cards.length; show(); });
  dialog.querySelector("[data-platform-settings]").addEventListener("click", openClassroomSettings);
  dialog.querySelector("[data-add-reminder]").addEventListener("click", openAssignmentForm);
  show();
}

function openAssignmentForm() {
  const dialog = openDialog("Add an assignment postcard", `<form id="assignment-form">
    <div class="field"><label for="assignment-title">Assignment</label><input id="assignment-title" name="title" required maxlength="100" placeholder="Essay due Friday"></div>
    <div class="field"><label for="assignment-subject">Class or subject</label><input id="assignment-subject" name="subject" required maxlength="50" placeholder="English Literature"></div>
    <div class="field"><label for="assignment-due">Due date</label><input id="assignment-due" name="due" type="date" required></div>
    <div class="field"><label for="assignment-platform">Source</label><select id="assignment-platform" name="platform"><option>Personal reminder</option><option>Google Classroom</option><option>Schoology</option><option>Other platform</option></select></div>
    <div class="flex"><button type="button" class="button quiet" data-close-dialog>Cancel</button><button class="button">Save reminder</button></div></form>`);
  dialog.querySelector("#assignment-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    state.assignments.push({
      title: data.get("title").trim(),
      subject: data.get("subject").trim(),
      due: new Date(`${data.get("due")}T12:00:00`).toLocaleDateString(),
      platform: data.get("platform"),
      detail: ""
    });
    save();
    dialog.close();
    renderPostcardDialog();
  });
}

function openClassroomSettings() {
  const platforms = [
    ["Google Classroom", "https://developers.google.com/classroom/guides/auth"],
    ["Schoology", "https://developers.schoology.com/"],
    ["Other platform", "https://developers.google.com/identity/protocols/oauth2"]
  ];
  const rows = platforms.map(([platform, url]) => `<div class="setting-row"><div><strong>${platform}</strong><small class="muted">Integration not configured for this site</small></div><a class="button secondary small" href="${url}" target="_blank" rel="noopener noreferrer">Setup guide ↗</a></div>`).join("");
  openDialog("Classroom links", `<p>Live assignment syncing isn't enabled yet. It requires a registered OAuth app for each platform and a secure server to protect credentials and handle provider callbacks. This static site cannot safely connect school accounts on its own.</p>${rows}<p class="muted">No account password or access token is requested or stored by Marginalia.</p><div class="flex"><button class="button" data-close-dialog>Done</button></div>`);
}

function openRoomForm() {
  const dialog = openDialog("Create a study room", `<form id="room-form"><div class="field"><label for="room-title-input">Room name</label><input id="room-title-input" name="name" required maxlength="60" value="${escapeHtml(state.room.name)}"></div>
    <label class="setting-row"><span><strong>No chat box</strong><small>Room members can still add shared book annotations.</small></span><input type="checkbox" name="noChat" ${state.room.noChat ? "checked" : ""}></label>
    <div class="flex"><button type="button" class="button quiet" data-close-dialog>Cancel</button><button class="button">Save room</button></div></form>`);
  dialog.querySelector("#room-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    state.room = { name: data.get("name").trim(), noChat: data.has("noChat"), joined: true };
    save();
    dialog.close();
    render();
  });
}

function bindPageEvents() {
  const content = document.getElementById("page-content");
  content.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
    const action = button.dataset.action;
    if (action === "start-session") openCheckin("methods");
    if (action === "study-ideas") openMethodPicker("session");
    if (action === "add-subject") openSubjectForm();
    if (action === "flip-checkout") document.getElementById("checkout-card")?.classList.toggle("flipped");
    if (action === "add-reflection") openReflectionForm();
    if (action === "banner-image") uploadImage(image => { state.bannerImage = image; save(); render(); });
    if (action === "board-image") uploadImage(image => { state.boardImage = image; save(); render(); });
    if (action === "canva") window.open("https://www.canva.com/", "_blank", "noopener,noreferrer");
    if (action === "add-text") {
      state.boardItems.push({ text: "Write your intention here", font: content.querySelector("#board-font").value, x: 8 + Math.random() * 48, y: 8 + Math.random() * 45 });
      save(); render();
    }
    if (action === "save-board") {
      content.querySelectorAll("[data-board-item]").forEach(item => { state.boardItems[Number(item.dataset.boardItem)].text = item.querySelector("textarea").value; });
      save(); notify("Vision board saved.");
    }
    if (action === "delete-board-item") {
      state.boardItems.splice(Number(button.dataset.index), 1); save(); render();
    }
    if (action === "back-library") { activeSubjectId = null; render(); }
    if (action === "edit-subject") openSubjectForm(subjectById(activeSubjectId));
    if (action === "save-notes") saveBookNotes();
    if (action === "highlight") document.execCommand("hiliteColor", false, "#f6df82");
    if (action === "margin-note" || action === "sticky-note") {
      const text = window.prompt(action === "margin-note" ? "Add a margin note:" : "Add a sticky note:");
      if (text?.trim()) document.execCommand("insertHTML", false, `<aside class="${action === "sticky-note" ? "note" : "muted"}">${escapeHtml(text.trim())}</aside>`);
    }
    if (action === "upload-notes") uploadImage(html => { document.getElementById("book-editor").insertAdjacentHTML("beforeend", `<p>${html}</p>`); }, ".txt,.md,text/plain");
    if (action === "record") startRecording();
    if (action === "create-room") openRoomForm();
    if (action === "join-room") { state.room.joined = !state.room.joined; save(); render(); }
    if (action === "add-friend") openFriendForm();
    if (action === "accept-friend") { state.friendRequests.splice(Number(button.dataset.index), 1); save(); render(); notify("Friend request accepted."); }
    if (action === "custom-stamp") openCustomStampForm();
    if (action === "share-annotation") openAnnotationForm();
    if (action === "classroom-links") openClassroomSettings();
  }));

  content.querySelectorAll("[data-book]").forEach(book => book.addEventListener("click", () => {
    activeSubjectId = book.dataset.book; render();
  }));
  content.querySelectorAll("[data-format]").forEach(button => button.addEventListener("click", () => {
    document.execCommand(button.dataset.format, false);
  }));
  content.querySelector("[data-paper]")?.addEventListener("change", event => {
    if (!state.notes[activeSubjectId]) state.notes[activeSubjectId] = { html: "", paper: "line" };
    state.notes[activeSubjectId].paper = event.target.value;
    save();
    document.getElementById("book-editor").className = `paper ${event.target.value === "grid" ? "grid-paper" : event.target.value === "dot" ? "dot-paper" : ""}`;
  });
  content.querySelectorAll("[data-sound]").forEach(button => button.addEventListener("click", () => {
    if (button.dataset.sound === "stop") stopSound();
    else playAmbientSound(button.dataset.sound);
  }));
  content.querySelector("[data-room-no-chat]")?.addEventListener("change", event => {
    state.room.noChat = event.target.checked; save(); render();
  });
  content.querySelector("[data-share-progress]")?.addEventListener("change", event => {
    state.shareProgress = event.target.checked; save(); render();
  });
  content.querySelector("#chat-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const input = event.currentTarget.elements.message;
    const message = input.value.trim();
    if (!message) return;
    if (!safeStamp(message)) { notify("That message may contain inappropriate language. Please rephrase."); return; }
    const line = document.createElement("p");
    line.textContent = `${state.user}: ${message}`;
    content.querySelector("#chat-messages").append(line);
    input.value = "";
  });
  content.querySelectorAll("[data-stamp]").forEach(button => button.addEventListener("click", () => notify(`Encouragement sent: ${button.dataset.stamp}`)));
  content.querySelector("#resource-filter")?.addEventListener("change", event => {
    content.querySelectorAll("[data-exam]").forEach(card => { card.hidden = event.target.value !== "All exams" && card.dataset.exam !== event.target.value; });
  });
  content.querySelector("#session-filter")?.addEventListener("change", event => {
    content.querySelectorAll(".session-history-item").forEach(item => {
      item.hidden = Boolean(event.target.value) && item.dataset.subject !== event.target.value;
    });
  });
  content.querySelector("[data-action='export-sessions']")?.addEventListener("click", () => {
    const csvRows = [["Date", "Subject", "Duration", "Method", "Reflection"], ...state.sessions.map(session => [
      session.date || "",
      subjectById(session.subjectId)?.name || session.subjectName || "",
      session.durationText || `${session.duration || 0} min`,
      session.method || "",
      session.reflection || ""
    ])];
    const csv = csvRows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "marginalia-study-history.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  });
  content.querySelector("#daily-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    state.dailyTime = data.get("time") || "09:00";
    state.dailyReminderEnabled = data.has("enabled");
    state.dailyPingDate = "";
    save();
    notify(state.dailyReminderEnabled ? `Daily inspiration set for ${state.dailyTime}. Keep Marginalia open for the reminder.` : "Daily reminder turned off.");
  });
  content.querySelectorAll("[data-board-item] textarea").forEach(textarea => textarea.addEventListener("input", () => {
    state.boardItems[Number(textarea.closest("[data-board-item]").dataset.boardItem)].text = textarea.value;
    save();
  }));
  content.querySelectorAll("[data-board-item]").forEach(item => enableBoardDrag(item));
}

function openReflectionForm() {
  const dialog = openDialog("A note for future you", `<form id="reflection-form"><div class="field"><label for="reflection-subject">Subject</label><input id="reflection-subject" name="subject" required placeholder="e.g. Biology"></div><div class="field"><label for="reflection-text">What should you review next?</label><textarea id="reflection-text" name="text" rows="3" required placeholder="After today's session, I need to review..."></textarea></div><div class="flex"><button type="button" class="button quiet" data-close-dialog>Cancel</button><button class="button">Save reflection</button></div></form>`);
  dialog.querySelector("#reflection-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    state.reflections.push({ subject: data.get("subject").trim(), text: data.get("text").trim(), date: new Date().toLocaleDateString() });
    save(); dialog.close(); render();
  });
}

function saveBookNotes() {
  const editor = document.getElementById("book-editor");
  if (!editor || !activeSubjectId) return;
  const paper = document.querySelector("[data-paper]")?.value || "line";
  state.notes[activeSubjectId] = { html: sanitizeNotes(editor.innerHTML), paper };
  save(); notify("Your notes are saved in this browser.");
}

function openFriendForm() {
  const dialog = openDialog("Find a friend", `<form id="friend-form"><div class="field"><label for="friend-name">Name or username</label><input id="friend-name" name="name" required maxlength="40" placeholder="Friend's name"></div><div class="flex"><button type="button" class="button quiet" data-close-dialog>Cancel</button><button class="button">Send request</button></div></form>`);
  dialog.querySelector("#friend-form").addEventListener("submit", event => {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("name")?.trim();
    if (name && name !== state.user) notify(`Friend request sent to ${name}. (Demo only)`);
    dialog.close();
  });
}

function openCustomStampForm() {
  const dialog = openDialog("Make an encouragement stamp", `<form id="stamp-form"><div class="field"><label for="stamp-text">Your kind message</label><input id="stamp-text" name="stamp" required maxlength="60" placeholder="You're doing great!"></div><p class="muted">Custom messages with inappropriate words are blocked.</p><div class="flex"><button type="button" class="button quiet" data-close-dialog>Cancel</button><button class="button">Save stamp</button></div></form>`);
  dialog.querySelector("#stamp-form").addEventListener("submit", event => {
    event.preventDefault();
    const message = new FormData(event.currentTarget).get("stamp").trim();
    if (!safeStamp(message)) { notify("Please choose a kind message without inappropriate words."); return; }
    state.customStamps.push(message); save(); dialog.close(); render();
  });
}

function openAnnotationForm() {
  const dialog = openDialog("Add a shared annotation", `<form id="annotation-form"><div class="field"><label for="annotation-kind">Annotation style</label><select id="annotation-kind"><option>Highlight</option><option>Underline</option><option>Strikethrough correction</option><option>Margin note</option><option>Sticky note</option></select></div><div class="field"><label for="annotation-text">Note for the shared book</label><textarea id="annotation-text" rows="3" required></textarea></div><div class="flex"><button type="button" class="button quiet" data-close-dialog>Cancel</button><button class="button">Add note</button></div></form>`);
  dialog.querySelector("#annotation-form").addEventListener("submit", event => {
    event.preventDefault();
    notify("Annotation added to this demo room. Real shared rooms need a server.");
    dialog.close();
  });
}

function enableBoardDrag(item) {
  let origin = null;
  item.addEventListener("pointerdown", event => {
    if (event.target.closest("textarea,button")) return;
    origin = { x: event.clientX, y: event.clientY, left: item.offsetLeft, top: item.offsetTop };
    item.setPointerCapture(event.pointerId);
  });
  item.addEventListener("pointermove", event => {
    if (!origin) return;
    const board = item.parentElement;
    const left = Math.max(0, Math.min(board.clientWidth - item.offsetWidth, origin.left + event.clientX - origin.x));
    const top = Math.max(0, Math.min(board.clientHeight - item.offsetHeight, origin.top + event.clientY - origin.y));
    item.style.left = `${left / board.clientWidth * 100}%`;
    item.style.top = `${top / board.clientHeight * 100}%`;
    const model = state.boardItems[Number(item.dataset.boardItem)];
    model.x = left / board.clientWidth * 100;
    model.y = top / board.clientHeight * 100;
    save();
  });
  item.addEventListener("pointerup", () => { origin = null; });
}

function playAmbientSound(kind) {
  stopSound();
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) throw new Error("Web Audio unavailable");
    ambientContext = new AudioContext();
    const length = ambientContext.sampleRate * 2;
    const buffer = ambientContext.createBuffer(1, length, ambientContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (kind === "fire" ? (Math.random() > .997 ? 1 : .15) : .22);
    ambientSource = ambientContext.createBufferSource();
    ambientSource.buffer = buffer;
    ambientSource.loop = true;
    const filter = ambientContext.createBiquadFilter();
    filter.type = kind === "fire" ? "lowpass" : "lowpass";
    filter.frequency.value = kind === "fire" ? 800 : 1200;
    const gain = ambientContext.createGain();
    gain.gain.value = .15;
    ambientSource.connect(filter).connect(gain).connect(ambientContext.destination);
    ambientSource.start();
    notify(kind === "fire" ? "Fire sounds playing." : "Rain sounds playing.");
  } catch (error) {
    console.error("Could not start ambient sound.", error);
    notify("Your browser couldn't play ambient sound.");
  }
}

function stopSound() {
  try { ambientSource?.stop(); } catch {}
  ambientSource = null;
  if (ambientContext) ambientContext.close().catch(error => console.error("Could not close audio.", error));
  ambientContext = null;
  notify("Ambient sound stopped.");
}

async function startRecording() {
  const status = document.getElementById("recording-status");
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    notify("Audio recording isn't available in this browser.");
    return;
  }
  try {
    recorderStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    mediaRecorder = new MediaRecorder(recorderStream);
    mediaRecorder.addEventListener("dataavailable", event => { if (event.data.size) chunks.push(event.data); });
    mediaRecorder.addEventListener("stop", () => {
      const audio = new Audio(URL.createObjectURL(new Blob(chunks, { type: mediaRecorder.mimeType })));
      status.replaceChildren(document.createTextNode("Recording saved for this visit. "), audio);
      audio.controls = true;
      recorderStream?.getTracks().forEach(track => track.stop());
      recorderStream = null;
      const transcript = status.dataset.transcript;
      if (transcript) {
        const paragraph = document.createElement("p");
        paragraph.textContent = `Transcript: ${transcript}`;
        status.append(paragraph);
      }
    });
    mediaRecorder.start();
    status.textContent = "Recording…";
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      speechRecognition = new SpeechRecognition();
      speechRecognition.continuous = true;
      speechRecognition.interimResults = true;
      speechRecognition.addEventListener("result", event => {
        let text = "";
        for (let i = 0; i < event.results.length; i++) text += event.results[i][0].transcript + " ";
        status.dataset.transcript = text.trim();
      });
      speechRecognition.addEventListener("error", event => console.warn("Transcription unavailable.", event.error));
      speechRecognition.start();
    } else {
      status.dataset.transcript = "";
      notify("Recording started. Live transcription isn't supported in this browser.");
    }
    const dialog = openDialog("Recording a lesson", `<p>Recording is happening on this device. Stop when you are finished.</p><div class="flex"><button class="button" data-stop-recording>Stop recording</button></div>`);
    dialog.querySelector("[data-stop-recording]").addEventListener("click", () => {
      speechRecognition?.stop();
      speechRecognition = null;
      mediaRecorder?.stop();
      mediaRecorder = null;
      dialog.close();
    });
  } catch (error) {
    console.error("Could not start recording.", error);
    notify("Microphone permission was denied or recording could not start.");
  }
}

function setAuthMode(mode) {
  authMode = mode;
  const isSignup = mode === "signup";
  const fields = document.getElementById("signup-fields");
  fields.classList.toggle("hidden", !isSignup);
  document.getElementById("student-name").required = isSignup;
  document.getElementById("student-username").required = isSignup;
  document.getElementById("student-password").autocomplete = isSignup ? "new-password" : "current-password";
  document.getElementById("auth-submit").textContent = isSignup ? "Create account" : "Sign in";
  document.querySelectorAll("[data-auth-mode]").forEach(button => button.classList.toggle("active", button.dataset.authMode === mode));
  showAuthMessage("");
}

async function submitAuth(event) {
  event.preventDefault();
  if (!authClient) {
    showAuthMessage("Sign-in is unavailable until Supabase is configured. Follow the setup steps in README.md.");
    return;
  }
  const form = event.currentTarget;
  const data = new FormData(form);
  const email = String(data.get("email") || "").trim().toLowerCase();
  const password = String(data.get("password") || "");
  const submitButton = document.getElementById("auth-submit");
  submitButton.disabled = true;
  showAuthMessage(authMode === "signup" ? "Creating your account…" : "Signing in…", false);
  try {
    if (authMode === "signup") {
      const name = String(data.get("name") || "").trim();
      const username = String(data.get("username") || "").trim().toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(username)) {
        showAuthMessage("Choose a username with 3–24 letters, numbers, or underscores.");
        return;
      }
      const { data: result, error } = await authClient.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: name, username },
          emailRedirectTo: `${location.origin}${location.pathname}`
        }
      });
      if (error) throw error;
      if (result.session) {
        await setAuthenticatedUser(result.user, true);
      } else {
        setAuthMode("signin");
        showAuthMessage("Account created. Check your email to confirm it, then sign in.", false);
      }
    } else {
      const { data: result, error } = await authClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await setAuthenticatedUser(result.user);
    }
  } catch (error) {
    console.error("Authentication request failed.", error);
    showAuthMessage(error instanceof Error ? error.message : "Could not authenticate. Please try again.");
  } finally {
    submitButton.disabled = false;
  }
}

async function signOut() {
  if (!authClient) return;
  const { error } = await authClient.auth.signOut();
  if (error) {
    console.error("Could not sign out.", error);
    notify("Sign out failed. Please try again.");
    return;
  }
  activeAuthUser = null;
  state = emptyState();
  activeSubjectId = null;
  document.getElementById("app").classList.add("hidden");
  document.getElementById("auth-screen").classList.remove("hidden");
  document.getElementById("auth-form").reset();
  setAuthMode("signin");
}

async function initializeAuth() {
  const config = window.MARGINALIA_SUPABASE_CONFIG;
  if (!window.supabase?.createClient || !config?.url || !config?.anonKey) {
    document.getElementById("auth-submit").disabled = true;
    document.getElementById("auth-setup-hint").classList.remove("hidden");
    showAuthMessage("Add your Supabase project URL and publishable anon key to auth-config.js to enable sign-in.");
    return;
  }
  authClient = window.supabase.createClient(config.url, config.anonKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  });
  authClient.auth.onAuthStateChange(event => {
    if (event === "SIGNED_OUT" && activeAuthUser) {
      activeAuthUser = null;
      state = emptyState();
      document.getElementById("app").classList.add("hidden");
      document.getElementById("auth-screen").classList.remove("hidden");
    }
  });
  try {
    const { data, error } = await authClient.auth.getSession();
    if (error) throw error;
    if (data.session) await setAuthenticatedUser(data.session.user, false, false);
  } catch (error) {
    console.error("Could not restore the Supabase session.", error);
    showAuthMessage("Couldn't restore your sign-in session. Please sign in again.");
  }
}

document.querySelectorAll("[data-auth-mode]").forEach(button => button.addEventListener("click", () => setAuthMode(button.dataset.authMode)));
document.getElementById("auth-form").addEventListener("submit", submitAuth);
document.getElementById("sign-out").addEventListener("click", signOut);
document.getElementById("navigation").addEventListener("click", event => {
  const button = event.target.closest("[data-view]");
  if (button) { event.preventDefault(); setView(button.dataset.view); }
});
document.getElementById("bell-button").addEventListener("click", renderPostcardDialog);

setAuthMode("signin");
initializeAuth();
setInterval(checkDailyReminder, 30000);
