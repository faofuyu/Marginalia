const STORAGE_KEY = "marginalia-v1";
const METHODS = ["Feynman", "Active recall", "Spaced repetition", "Interleaving", "Mind maps / graphic organizers", "Chunking", "Independent study"];
const METHOD_DETAILS = {
  Feynman: ["💬", "Explain an idea simply, as if teaching a friend."],
  "Active recall": ["🧠", "Practice remembering before looking at your notes."],
  "Spaced repetition": ["🌱", "Revisit tricky ideas over time, not all at once."],
  Interleaving: ["🔀", "Mix related problem types to practice choosing a strategy."],
  "Mind maps / graphic organizers": ["🕸️", "Connect ideas visually and see how they fit together."],
  Chunking: ["🧩", "Break big topics into smaller, easier-to-hold pieces."],
  "Independent study": ["📖", "Choose your own path through today's material."]
};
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
const EXCERPTS = [
  "“I declare after all there is no enjoyment like reading!” — Jane Austen, Pride and Prejudice",
  "“There is no Frigate like a Book” — Emily Dickinson",
  "“I wandered lonely as a cloud / That floats on high o'er vales and hills” — William Wordsworth",
  "“I am out with lanterns, looking for myself.” — Emily Dickinson"
];
const REWARDS = {
  nook: [["Rainy Alleyway", "🌧️"], ["Conservatory Greenhouse", "🌿"], ["Midnight Reading Room", "🌙"], ["Night Train", "🚂"]],
  ends: [["Brass Lions", "🦁"], ["Sun & Moon", "☀️"], ["Perched Owls", "🦉"], ["Ionic Pillars", "🏛️"]],
  trinket: [["Brass Candlestick", "🕯️"], ["Hourglass", "⌛"], ["Inkwell & Quill", "🪶"], ["Ceramic Mug", "☕"]]
};
const RESOURCES = [
  { exam: "ACT", title: "ACT test overview", detail: "Learn about the sections, timing, and question formats.", url: "https://www.act.org/content/act/en/products-and-services/the-act/test-preparation.html" },
  { exam: "SAT", title: "Official SAT practice", detail: "Free practice and preparation from College Board.", url: "https://satsuite.collegeboard.org/practice" },
  { exam: "AP Exams", title: "AP course and exam pages", detail: "Explore AP subjects, exam information, and sample questions.", url: "https://apstudents.collegeboard.org/" },
  { exam: "General", title: "Build a steady study routine", detail: "Plan review sessions and leave room for breaks.", url: "https://www.edutopia.org/article/strategies-students-self-regulated-learning/" }
];
const PERSONALIZATION_SURVEY = [
  {
    id: "ap_honors_load",
    prompt: "How many AP/Honors classes are you taking?",
    options: [
      ["focused_core", "Focused Core Load (0–1 AP / Honors)"],
      ["steady_challenge", "Steady Challenge (2–3 AP / Honors)"],
      ["heavy_rigor", "Heavy Rigor Load (4–5+ AP / Dual Enrollment)"]
    ]
  },
  {
    id: "school_level",
    prompt: "What best describes you?",
    options: [
      ["middle_school", "Middle School"],
      ["high_school", "High School"],
      ["college", "College"]
    ]
  },
  {
    id: "student_type",
    prompt: "What kind of student are you?",
    options: [
      ["overwhelmed_perfectionist", "The Overwhelmed Perfectionist"],
      ["last_minute_crammer", "The Last-Minute Crammer"],
      ["busy_balancer", "The Busy Balancer"],
      ["fresh_start_explorer", "The Fresh-Start Explorer"]
    ]
  },
  {
    id: "favorite_pastime",
    prompt: "What’s your favorite pastime?",
    options: [
      ["reading_writing", "Reading/Writing"],
      ["learning_language", "Learning a new language"],
      ["gaming", "Gaming"],
      ["drawing_painting", "Drawing/Painting"],
      ["doom_scrolling", "Doom-scrolling"]
    ]
  },
  {
    id: "study_method",
    prompt: "How do you usually study?",
    options: [
      ["active_recall", "Active recall"],
      ["feynman_method", "Feynman Method"],
      ["chunking", "Chunking"],
      ["graphic_organizers", "Graphic organizers"],
      ["reread_highlight", "I just reread my notes and highlight."]
    ]
  }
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
  theme: "warm",
  onboardingComplete: false,
  customShelves: [],
  pennants: [],
  rewards: [],
  room: { name: "My focus nook", focusSubjectId: "" },
  assignments: [],
});
let state = emptyState();
let activeAuthUser = null;
let isGuest = false;
let syncRevision = null;
let syncBlocked = false;
let syncLoadFailed = false;
let syncTimer = null;
let syncQueue = Promise.resolve();
let syncGeneration = 0;
let syncEpoch = 0;
let currentProfile = null;
let authClient = null;
let authMode = "signin";
let activeView = "library";
let activeSubjectId = null;
let activePage = 0;
let noteTab = "class";
let compareNotes = false;
let blurHighlights = false;
let sessionTimer = null;
let startedAt = null;
let ambientContext = null;
let ambientSource = null;
let mediaRecorder = null;
let recorderStream = null;
let speechRecognition = null;
let toastTimer = null;
let excerptIndex = Math.floor(Date.now() / 86400000) % EXCERPTS.length;
let widgetCalendarOffset = 0;

const WALL_WIDGETS = {
  checkout: "Quiet Hours Slip",
  calendar: "Calendar",
  photo: "Photo frame",
  reminder: "Reminder",
  stamps: "Study session stamps",
  word: "Word of the day",
  inspiration: "Daily inspiration",
  sound: "Ambient sound"
};
const WALL_REMINDERS = [
  "Take a deep breath, and keep going.", "Fix your posture.", "Take care of yourself.",
  "You matter.", "Everything you do is for you.", "You've come so far.",
  "Your future self will thank you.", "One step at a time, sweetie.", "Keep reading."
];
const CALENDAR_COLORS = ["#606c38", "#283618", "#fefae0", "#dda15e", "#bc6c25", "#780000", "#c1121f", "#585123", "#81b29a", "#8cb369", "#f4e285", "#5b8e7d", "#bc4b51", "#50808e", "#69a297", "#84b59f", "#d98960", "#522a27"];
const STAMP_COLORS = ["#606c38", "#283618", "#aa4f17", "#780000", "#c1121f", "#585123", "#42756a", "#a63e47", "#386c7c", "#522a27"];

function wallSettings() {
  const saved = state.widgetWall || {};
  const known = Object.keys(WALL_WIDGETS);
  const order = Array.isArray(saved.order) ? [...new Set(saved.order.filter(id => known.includes(id)))] : [];
  known.forEach(id => { if (!order.includes(id)) order.push(id); });
  return {
    order,
    hidden: Array.isArray(saved.hidden) ? saved.hidden.filter(id => id !== "checkout" && known.includes(id)) : [],
    photo: typeof saved.photo === "string" && /^data:image\/jpeg;base64,/i.test(saved.photo) ? saved.photo : "",
    frame: ["polaroid", "film", "stamp", "round"].includes(saved.frame) ? saved.frame : "polaroid"
  };
}

function reminderDateKey(due, locale) {
  const text = String(due || "");
  const iso = /^(\d{4}-\d{2}-\d{2})(?:\s|$)/.exec(text);
  if (iso) return iso[1];
  const parts = text.match(/\d+/g);
  if (!parts || parts.length !== 3) return "";
  const order = new Intl.DateTimeFormat(locale).formatToParts(new Date(2006, 10, 22)).filter(part => ["year", "month", "day"].includes(part.type)).map(part => part.type);
  const values = Object.fromEntries(order.map((key, index) => [key, Number(parts[index])]));
  const date = new Date(values.year, values.month - 1, values.day);
  return date.getFullYear() === values.year && date.getMonth() === values.month - 1 && date.getDate() === values.day
    ? localDateKey(values.year, values.month - 1, values.day) : "";
}

function calendarMonth(offset = 0, today = new Date()) {
  return new Date(today.getFullYear(), today.getMonth() + offset, 1);
}

function localDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function todayKey(date = new Date()) {
  return localDateKey(date.getFullYear(), date.getMonth(), date.getDate());
}

function recordDay(record) {
  return record.dayKey || reminderDateKey(record.date) || `legacy:${record.date || "Date not recorded"}`;
}

function dailySlips(sessions, reflections) {
  const days = new Map();
  const getDay = record => {
    const key = recordDay(record);
    if (!days.has(key)) days.set(key, { key, label: record.date || "Date not recorded", sessions: [], reflections: [] });
    return days.get(key);
  };
  sessions.forEach(session => getDay(session).sessions.push(session));
  reflections.forEach(reflection => getDay(reflection).reflections.push(reflection));
  for (const day of days.values()) {
    day.sessions.forEach(session => {
      if (session.reflection && !day.reflections.some(note => note.text === session.reflection && note.subject === (session.subjectName || "Study session"))) {
        day.reflections.push({ subject: session.subjectName || "Study session", text: session.reflection, date: session.date });
      }
    });
  }
  return [...days.values()].sort((a, b) => b.key.localeCompare(a.key));
}

let displayedDay = todayKey();
let dayRolloverTimer;
function refreshDailySlips() {
  const now = new Date();
  const key = todayKey(now);
  if (key !== displayedDay) {
    displayedDay = key;
    if (activeAuthUser) {
      document.getElementById("today-label").textContent = dateLabel(now);
      if (!activeSubjectId && (activeView === "library" || activeView === "checkout")) render();
    }
  }
  clearTimeout(dayRolloverTimer);
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  dayRolloverTimer = setTimeout(refreshDailySlips, Math.max(100, midnight - now + 100));
}

function currentExcerpt() { return EXCERPTS[excerptIndex]; }
function showExcerpt() { document.getElementById("daily-excerpt").textContent = currentExcerpt(); }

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
    if (!isGuest) {
      localStorage.setItem(`${STORAGE_KEY}:sync:${activeAuthUser.id}`, JSON.stringify({ revision: syncRevision, dirty: true }));
      syncGeneration++;
      setSyncStatus(syncBlocked ? "Sync paused: this device has changes that need attention." : "Changes saved on this device; syncing…");
      clearTimeout(syncTimer);
      if (!syncBlocked) syncTimer = setTimeout(queueSync, 700);
    }
  } catch (error) {
    console.error("Could not save Marginalia data.", error);
    notify("Couldn't save changes in this browser. Check available storage.");
  }
}

function setSyncStatus(message) {
  document.getElementById("sync-status").textContent = message;
}

function queueSync() {
  if (!activeAuthUser || isGuest || syncBlocked) return syncQueue;
  const userId = activeAuthUser.id;
  const epoch = syncEpoch;
  const snapshot = JSON.parse(JSON.stringify(state));
  const generation = syncGeneration;
  syncQueue = syncQueue.then(async () => {
    if (!activeAuthUser || isGuest || activeAuthUser.id !== userId || syncEpoch !== epoch || syncBlocked) return;
    const { data: revision, error } = await authClient.rpc("save_library_state", {
      p_data: snapshot,
      p_expected_revision: syncRevision
    });
    if (!activeAuthUser || isGuest || activeAuthUser.id !== userId || syncEpoch !== epoch) return;
    if (error) throw error;
    if (revision == null) {
      syncBlocked = true;
      setSyncStatus("Sync paused: this library changed on another device. Your changes remain on this device; do not clear browser data.");
      return;
    }
    syncRevision = revision;
    const dirty = syncGeneration !== generation;
    localStorage.setItem(`${STORAGE_KEY}:sync:${userId}`, JSON.stringify({ revision, dirty }));
    setSyncStatus(dirty ? "Changes saved on this device; syncing…" : "Library synced to your account.");
  }).catch(error => {
    console.error("Library sync failed.", error);
    if (activeAuthUser?.id === userId && !isGuest && syncEpoch === epoch) {
      setSyncStatus("Couldn't sync. Your changes remain on this device. Check your connection and Supabase setup.");
    }
  });
  return syncQueue;
}

async function loadAccountLibrary(userId, cacheRemote = true) {
  const localState = loadState(userId);
  const storedState = localStorage.getItem(`${STORAGE_KEY}:${userId}`);
  const metadataText = localStorage.getItem(`${STORAGE_KEY}:sync:${userId}`);
  const metadata = metadataText ? JSON.parse(metadataText) : null;
  syncRevision = metadata?.revision ?? null;
  let data;
  let error;
  try {
    ({ data, error } = await authClient.from("library_states").select("data, revision").eq("user_id", userId).maybeSingle());
  } catch (requestError) {
    error = requestError;
  }
  if (error) {
    console.error("Could not load the synced library.", error);
    syncBlocked = true;
    syncLoadFailed = true;
    setSyncStatus("Couldn't load your synced library. Changes stay on this device until sync is restored.");
    return localState;
  }
  syncRevision = data?.revision ?? null;
  syncLoadFailed = false;
  syncBlocked = false;
  if (storedState && data && ((metadata?.dirty && metadata.revision !== data.revision) || !metadata)) {
    syncBlocked = true;
    syncRevision = metadata?.revision ?? null;
    setSyncStatus("Sync paused: this device and your account both have library data. Your local data is preserved.");
    return localState;
  }
  if (metadata?.dirty) {
    setSyncStatus("Local changes are waiting to sync.");
    return localState;
  }
  if (data && cacheRemote) {
    try {
      localStorage.setItem(`${STORAGE_KEY}:${userId}`, JSON.stringify(data.data));
      localStorage.setItem(`${STORAGE_KEY}:sync:${userId}`, JSON.stringify({ revision: data.revision, dirty: false }));
    } catch (storageError) {
      console.error("Could not cache the account library on this device.", storageError);
      setSyncStatus("Couldn't save an offline copy on this device. Check browser storage.");
      return { ...emptyState(), ...data.data };
    }
  }
  setSyncStatus(data ? "Library synced to your account." : "A new library will sync to your account.");
  return data ? { ...emptyState(), ...data.data } : localState;
}

function applyTheme() {
  document.documentElement.dataset.theme = state.theme === "dusk" ? "dusk" : "warm";
  document.getElementById("theme-button").textContent = state.theme === "dusk" ? "Toasty Café" : "Dark Forest";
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

function showAccountIdentity(profile, usernameStatus = "") {
  const name = profile.display_name || "Marginalia reader";
  document.getElementById("user-name").textContent = name;
  document.getElementById("user-avatar").textContent = name.charAt(0).toUpperCase() || "🌷";
  document.getElementById("user-username").textContent = profile.username
    ? `@${profile.username}${usernameStatus ? ` (${usernameStatus})` : ""}`
    : "";
}

async function setAuthenticatedUser(user, isNewAccount = false, showLoginCheckin = true) {
  let profile, error;
  try {
    ({ data: profile, error } = await authClient
      .from("profiles")
      .select("username, display_name, personalization")
      .eq("id", user.id)
      .maybeSingle());
  } catch (requestError) { error = requestError; }
  if (isGuest) return;
  if (error || !profile) {
    console.warn("Could not load the account profile; using signup metadata.", error);
  }
  activeAuthUser = user;
  isGuest = false;
  syncEpoch++;
  const authEpoch = syncEpoch;
  syncRevision = null;
  syncBlocked = false;
  syncLoadFailed = false;
  let cachedProfile = null;
  try { cachedProfile = JSON.parse(localStorage.getItem(`${STORAGE_KEY}:profile:${user.id}`) || "null"); }
  catch (storageError) { console.error("Could not read the cached profile.", storageError); }
  const authenticatedProfile = profile || cachedProfile || {
    username: String(user.user_metadata?.username || "").trim().toLowerCase(),
    display_name: String(user.user_metadata?.display_name || "").trim() || user.email || "Marginalia reader",
    personalization: {}
  };
  currentProfile = authenticatedProfile;
  if (profile) {
    try { localStorage.setItem(`${STORAGE_KEY}:profile:${user.id}`, JSON.stringify(profile)); }
    catch (storageError) { console.error("Could not cache the profile.", storageError); }
  }
  state = await loadAccountLibrary(user.id);
  if (activeAuthUser?.id !== user.id || syncEpoch !== authEpoch || isGuest) return;
  state.user = authenticatedProfile.display_name;
  document.getElementById("auth-screen").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  showAccountIdentity(authenticatedProfile, !profile && !cachedProfile ? "unverified" : "");
  document.getElementById("sign-out").textContent = "Sign out";
  document.getElementById("today-label").textContent = dateLabel();
  applyTheme();
  render();
  if (!syncBlocked && !syncRevision) save();
  else if (!syncBlocked && localStorage.getItem(`${STORAGE_KEY}:sync:${user.id}`)) {
    const metadata = JSON.parse(localStorage.getItem(`${STORAGE_KEY}:sync:${user.id}`));
    if (metadata.dirty) save();
  }
  retryPendingProfile();
  if (authenticatedProfile.personalization?.survey_version !== 1 && !state.onboardingComplete && (isNewAccount || !state.subjects.length)) openReaderSurvey();
  else if (showLoginCheckin) openCheckin();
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
  const titles = { library: "My library", vision: "Vision board", checkout: "Checkout Cards", community: "My study room", resources: "Study resources", about: "About & science", settings: "Profile & settings" };
  document.getElementById("page-title").textContent = activeSubjectId ? subjectById(activeSubjectId)?.name || "Subject book" : titles[activeView] || "My library";
  document.getElementById("bell-count").textContent = getUnreadCount();
  document.getElementById("bell-count").classList.toggle("hidden", getUnreadCount() < 1);
  const content = document.getElementById("page-content");
  if (activeSubjectId) content.innerHTML = renderBook(activeSubjectId);
  else if (activeView === "library") content.innerHTML = renderLibrary();
  else if (activeView === "vision") content.innerHTML = renderVisionBoard();
  else if (activeView === "checkout") content.innerHTML = renderCheckoutHistory();
  else if (activeView === "community") content.innerHTML = renderCommunity();
  else if (activeView === "settings") content.innerHTML = renderSettings();
  else if (activeView === "about") content.innerHTML = renderAbout();
  else content.innerHTML = renderResources();
  bindPageEvents();
}

function subjectById(id) { return state.subjects.find(subject => subject.id === id); }
function availableShelves() {
  const shelves = [...(state.customShelves || [])];
  state.subjects.forEach(subject => {
    const shelf = subject.shelf || "Electives";
    if (!shelves.includes(shelf)) shelves.push(shelf);
  });
  return shelves;
}
function safeColor(value, fallback) { return /^#[0-9a-f]{6}$/i.test(value || "") ? value : fallback; }
function topBookshelf() {
  const decorations = { flower: "✿", leaf: "❧", star: "✦", book: "✧" };
  const rewards = state.rewards || [];
  const chosen = (type, legacy) => [...rewards].reverse().map(name => REWARDS[type].find(item => item[0] === name) || (name === legacy ? REWARDS[type][0] : null)).find(Boolean);
  const nook = chosen("nook", "Book Nook");
  const ends = chosen("ends", "Sculptural Bookends");
  const trinket = chosen("trinket", "Desk Trinket");
  const books = (subjects, includeNook = false) => subjects.map((subject, index) => `${includeNook && nook && index === Math.ceil(subjects.length / 2) ? `<span class="book-nook" aria-label="${escapeHtml(nook[0])}">${nook[1]}</span>` : ""}<button class="book ${["sage", "rose", "blue", "gold", "plum"].includes(subject.cover) ? `cover-${subject.cover}` : `cover-${["sage", "rose", "blue", "gold", "plum"][index % 5]}`}" data-book="${escapeHtml(subject.id)}">${escapeHtml(subject.name)}<small>${decorations[subject.decor] || "✧"} ${escapeHtml(subject.detail || "Study notes")}</small></button>`).join("") + (includeNook && nook && subjects.length < 2 ? `<span class="book-nook" aria-label="${escapeHtml(nook[0])}">${nook[1]}</span>` : "");
  const pennants = (state.pennants || []).map(pennant => `<span class="pennant" style="--pennant-bg:${safeColor(pennant.background, "#79564b")};--pennant-ink:${safeColor(pennant.ink, "#f5e7d0")}">${escapeHtml(pennant.name)}</span>`).join("");
  const tiers = availableShelves().map((shelf, tierIndex) => {
    const subjects = state.subjects.filter(subject => !subject.archivedYear && (subject.shelf || "Electives") === shelf);
    const bookend = ends ? `<span class="shelf-ornament" aria-label="${escapeHtml(ends[0])} bookend">${ends[1]}</span>` : "";
    return `<section class="shelf-tier"><div class="shelf-heading"><h3>${escapeHtml(shelf)}</h3>${tierIndex === 0 && trinket ? `<span class="shelf-trinket" aria-label="${escapeHtml(trinket[0])}">${trinket[1]}</span>` : ""}</div><div class="book-shelf">${bookend}${books(subjects, true) || `<span class="shelf-empty">Room for a book</span>`}${bookend}</div></section>`;
  }).join("");
  const archived = state.subjects.filter(subject => subject.archivedYear);
  return `<div class="pennant-row">${pennants}</div>${tiers || `<p class="muted">Create a shelf to start organizing your books.</p>`}
    <details class="shelf-tier"><summary>Archive Year (${archived.length})</summary><div class="book-shelf">${books(archived) || `<span class="shelf-empty">No archived books yet.</span>`}</div></details>
    <details class="shelf-tier"><summary>Community Shelf · read-only</summary><p class="muted">Read pages that other members chose to share. Shared pages are visible to every signed-in member.</p><button class="button secondary small" data-action="browse-community">Browse shared pages</button></details>
    ${rewards.length ? `<p class="muted">Your shelf decorations: ${rewards.map(escapeHtml).join(" · ")}</p>` : ""}`;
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
        <div class="chips"><button class="button secondary small" data-action="add-shelf">＋ Add a shelf</button><button class="button secondary small" data-action="add-pennant">＋ College pennant</button><button class="button secondary small" data-action="archive-year">Archive year</button></div>
        ${state.pendingRewards ? `<p class="recommend">You have ${state.pendingRewards} decoration ${state.pendingRewards === 1 ? "reward" : "rewards"} to choose. <button class="button secondary small" data-action="choose-reward">Choose reward</button></p>` : ""}
        ${topBookshelf()}
        <div class="shelf-caption"><span>${state.subjects.length} subject books</span><button class="button quiet small" data-action="organize-shelves">Organize shelves ↗</button></div>
      </section>
    </section>
    ${renderWidgetWall()}
  </div>`;
}

function renderWidgetCalendar() {
  const month = calendarMonth(widgetCalendarOffset);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const color = CALENDAR_COLORS[((year * 12 + monthIndex) % CALENDAR_COLORS.length + CALENDAR_COLORS.length) % CALENDAR_COLORS.length];
  const channels = [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  const luminance = channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
  const ink = luminance > .22 ? "#641919" : "#fff5ec";
  const prefix = localDateKey(year, monthIndex, 1).slice(0, 7);
  const events = state.assignments.map(item => ({ ...item, dateKey: reminderDateKey(item.due) }))
    .filter(item => item.dateKey.startsWith(prefix)).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  const days = new Date(year, monthIndex + 1, 0).getDate();
  const cells = Array.from({ length: month.getDay() }, () => `<span class="calendar-empty"></span>`).join("") +
    Array.from({ length: days }, (_, index) => {
      const day = index + 1;
      const matches = events.filter(item => item.dateKey === localDateKey(year, monthIndex, day));
      return `<span class="calendar-day${matches.length ? " has-event" : ""}"${matches.length ? ` aria-label="${day}: ${escapeHtml(matches.map(item => item.title).join(", "))}"` : ""}>${day}${matches.length ? `<span aria-hidden="true"> •</span>` : ""}</span>`;
    }).join("");
  return `<section class="widget-calendar" style="--calendar-color:${color};--calendar-ink:${ink}">
    <div class="calendar-header"><button type="button" data-action="calendar-previous" aria-label="Previous month">‹</button><h3>${escapeHtml(month.toLocaleDateString(undefined, { month: "long", year: "numeric" }))}</h3><button type="button" data-action="calendar-next" aria-label="Next month">›</button></div>
    <div class="calendar-paper"><div class="calendar-grid calendar-weekdays" aria-hidden="true">${["S", "M", "T", "W", "T", "F", "S"].map(day => `<span>${day}</span>`).join("")}</div><div class="calendar-grid">${cells}</div>
    <div class="calendar-events">${events.length ? events.map(item => `<div><strong>${Number(item.dateKey.slice(8))}</strong> · ${escapeHtml(item.title)}</div>`).join("") : `<p>No reminders this month.</p>`}</div></div>
    <button class="button small calendar-add" data-action="wall-add-reminder">Set reminder</button>
  </section>`;
}

function renderWidgetWall() {
  const wall = wallSettings();
  const entry = VOCAB[new Date().getDate() % VOCAB.length];
  const stampCount = state.sessions.length ? (state.sessions.length - 1) % 10 + 1 : 0;
  const widgets = {
    checkout: () => renderCheckoutFace(),
    calendar: () => renderWidgetCalendar(),
    photo: () => `<section class="card pad photo-widget"><h3>Photo frame</h3><div class="photo-frame frame-${wall.frame}">${wall.photo ? `<img src="${escapeHtml(wall.photo)}" alt="Your chosen photo">` : `<span>Add a favorite photo</span>`}</div><div class="widget-photo-controls"><button class="button secondary small" data-action="wall-photo">${wall.photo ? "Change photo" : "Upload photo"}</button><label>Frame <select id="widget-frame"><option value="polaroid"${wall.frame === "polaroid" ? " selected" : ""}>Polaroid</option><option value="film"${wall.frame === "film" ? " selected" : ""}>Film</option><option value="stamp"${wall.frame === "stamp" ? " selected" : ""}>Stamp</option><option value="round"${wall.frame === "round" ? " selected" : ""}>Round</option></select></label>${wall.photo ? `<button class="button quiet small" data-action="wall-remove-photo">Remove photo</button>` : ""}</div></section>`,
    reminder: () => `<section class="reminder-widget"><h3>Reminder</h3><blockquote>${escapeHtml(WALL_REMINDERS[new Date().getDate() % WALL_REMINDERS.length])}</blockquote></section>`,
    stamps: () => `<section class="stamp-widget"><h3>Study Sessions Logged</h3><div class="stamp-grid" aria-label="${stampCount} of 10 sessions stamped">${Array.from({ length: 10 }, (_, index) => `<span class="stamp-slot${index < stampCount ? " stamped" : ""}" style="--stamp-color:${STAMP_COLORS[index]}" aria-hidden="true">${index < stampCount ? "✦" : ""}</span>`).join("")}</div><p>${stampCount} / 10 · ${stampCount === 10 ? "Reward earned!" : "A reward every 10 sessions"}</p></section>`,
    word: () => `<section class="card pad"><div class="flex"><div><h3>Word of the day: ${escapeHtml(entry[0])}</h3><span class="muted">${escapeHtml(entry[1])}</span></div><span>✦</span></div></section>`,
    inspiration: () => `<section class="card pad"><form id="daily-form"><div class="section-head"><div><h3>Daily inspiration</h3><small class="muted">Choose when Marginalia reminds you while the library is open.</small></div></div><div class="flex"><input type="time" name="time" value="${escapeHtml(state.dailyTime)}" aria-label="Daily inspiration time"><label><input type="checkbox" name="enabled" ${state.dailyReminderEnabled ? "checked" : ""}> Remind me</label><button class="button secondary small">Save</button></div></form></section>`,
    sound: () => renderSoundControls()
  };
  const controls = wall.order.map((id, index) => `<div class="widget-edit-row"><span>${escapeHtml(WALL_WIDGETS[id])}${id === "checkout" ? " (required)" : ""}</span><div class="widget-edit-buttons">${id !== "checkout" ? `<button type="button" data-wall-toggle="${id}" aria-label="${wall.hidden.includes(id) ? "Show" : "Hide"} ${escapeHtml(WALL_WIDGETS[id])}">${wall.hidden.includes(id) ? "Show" : "Hide"}</button>` : ""}<button type="button" data-wall-move="${id}" data-direction="-1" aria-label="Move ${escapeHtml(WALL_WIDGETS[id])} up" ${index === 0 ? "disabled" : ""}>↑</button><button type="button" data-wall-move="${id}" data-direction="1" aria-label="Move ${escapeHtml(WALL_WIDGETS[id])} down" ${index === wall.order.length - 1 ? "disabled" : ""}>↓</button></div></div>`).join("");
  return `<section class="stack widget-wall" aria-label="Dashboard widget wall"><details class="card pad widget-editor"><summary>Edit widget wall</summary><p class="muted">Choose widgets and use the arrows to arrange them. The Quiet Hours Slip always stays on your wall.</p>${controls}</details>${wall.order.filter(id => !wall.hidden.includes(id)).map(id => `<div data-widget="${id}">${widgets[id]()}</div>`).join("")}</section>`;
}

function renderCheckoutFace(day = null) {
  const isToday = !day;
  const current = day || dailySlips(state.sessions, state.reflections).find(item => item.key === todayKey()) || { sessions: [], reflections: [], label: new Date().toLocaleDateString() };
  const rows = current.sessions.slice().reverse().map(session => `<div class="table-row"><span>${escapeHtml(subjectById(session.subjectId)?.name || session.subjectName || "Study session")}</span><span>${escapeHtml(session.durationText || `${session.duration || 0} min`)}</span></div>`).join("");
  const most = mostUsedMethod();
  return `<section class="checkout"${isToday ? ` id="checkout-card"` : ""}><div class="checkout-inner">
    <div class="checkout-face checkout-front">
      <h2 class="checkout-title">Quiet Hours Slip</h2><p class="checkout-date">${escapeHtml(current.label)}</p><div class="table-head"><span>Subject</span><span>Time</span></div>
      <div class="checkout-entries">
      ${rows || `<div class="table-row"><span>No sessions yet</span><span>Start studying!</span></div>`}
      ${Array.from({ length: Math.max(0, 3 - current.sessions.length) }, () => `<div class="table-row"><span></span><span></span></div>`).join("")}</div>
      ${isToday ? `<div class="most-used"><strong>Most used study method</strong><br><small>${escapeHtml(most[0])}${most[1] ? ` · ${most[1]} sessions` : ""}</small></div>` : ""}
      <button class="button secondary small flip-control" data-action="flip-checkout">Flip card ↻</button>
    </div>
    <div class="checkout-face checkout-back" inert>
      <h2 class="checkout-title">Notes to my future self</h2>
      <p class="checkout-date">${escapeHtml(current.label)}</p><div class="checkout-notes">
      ${current.reflections.slice().reverse().map(note => `<div class="note"><strong>${escapeHtml(note.subject)} · ${escapeHtml(note.date)}</strong><br>${escapeHtml(note.text)}</div>`).join("") || `<p class="muted">Your session reflections will appear here.</p>`}</div>
      ${isToday ? `<button class="button quiet small" data-action="add-reflection">＋ Add a reflection</button>` : ""}
      <button class="button secondary small flip-control" data-action="flip-checkout">Flip card ↻</button>
    </div>
  </div></section>`;
}

function renderCheckoutHistory() {
  const sessions = state.sessions.slice().reverse();
  const archive = dailySlips(state.sessions, state.reflections).filter(day => day.key !== todayKey());
  const totalMinutes = state.sessions.reduce((total, session) => total + (Number(session.duration) || 0), 0);
  const filter = `<label class="field">Filter by subject <select id="session-filter"><option value="">All subjects</option>${state.subjects.map(subject => `<option value="${escapeHtml(subject.id)}">${escapeHtml(subject.name)}</option>`).join("")}</select></label>`;
  const rows = sessions.map(session => `<article class="card pad session-history-item" data-subject="${escapeHtml(session.subjectId || "")}">
    <div class="section-head"><div><h3>${escapeHtml(subjectById(session.subjectId)?.name || session.subjectName || "Study session")}</h3><span class="muted">${escapeHtml(session.date || "Date not recorded")} · ${escapeHtml(session.methods?.length ? session.methods.join(" · ") : session.method || "Independent study")}</span></div><strong>${escapeHtml(session.durationText || `${session.duration || 0} min`)}</strong></div>
    ${session.reflection ? `<div class="note">${escapeHtml(session.reflection)}</div>` : ""}
  </article>`).join("");
  return `<section class="card pad checkout-library">
    <h2>Checkout Cards</h2>
    <div class="checkout-archive" aria-label="Previous daily checkout cards">${archive.length ? archive.map(day => renderCheckoutFace(day)).join("") : `<p class="muted">Your past daily slips will appear here.</p>`}</div>
    <details class="checkout-history"><summary>All study sessions and download</summary>
    <div class="section-head"><h3>All study sessions</h3><button class="button secondary small" data-action="export-sessions">Download history</button></div>
    <div class="chips" style="margin-bottom:16px"><span class="chip">${sessions.length} cumulative ink stamps</span><span class="chip">${totalMinutes} total minutes</span><span class="chip">Most used: ${escapeHtml(mostUsedMethod()[0])}</span></div>
    ${filter}
    <div id="session-history">${rows || `<p class="muted">No study sessions yet. Start a session from My Library and your checkout slip will fill in here.</p>`}</div>
    </details>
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
    <p class="muted">Drag and resize text boxes; check the sync status above for account backup.</p>
  </section>`;
}

function renderBook(id) {
  const subject = subjectById(id);
  if (!subject) return `<p>That subject book is no longer on the shelf.</p>`;
  const note = getNote(id, activePage);
  const pageCount = (state.notes[id].pages || []).length + 1;
  const paperClass = note.paper === "grid" ? "grid-paper" : note.paper === "dot" ? "dot-paper" : "";
  const classNotes = `<div><h3>Class Notes</h3><div id="book-editor" class="paper ${paperClass} ${blurHighlights ? "blur-highlights" : ""}" contenteditable="true" aria-label="Editable class notes for ${escapeHtml(subject.name)}" data-placeholder="Start writing or upload a text file.">${sanitizeNotes(note.html) || ""}</div></div>`;
  const recallNotes = `<div><h3>What I Know</h3><textarea id="recall-editor" class="paper recall-editor" aria-label="What I know for ${escapeHtml(subject.name)}" placeholder="Without looking at your notes, write what you remember.">${escapeHtml(note.recall || "")}</textarea></div>`;
  const audio = typeof note.audio === "string" && /^data:audio\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+$/i.test(note.audio) ? `<audio controls src="${note.audio}"></audio>` : "";
  const cards = (note.cards || []).map(card => `<details class="note"><summary>${escapeHtml(card.question)}</summary><p>${escapeHtml(card.answer)}</p></details>`).join("");
  const shapes = Array.isArray(note.mapShapes) ? note.mapShapes : [];
  const links = Array.isArray(note.mapLinks) ? note.mapLinks : [];
  const position = value => Math.max(0, Math.min(100, Number(value) || 0));
  const lines = links.map(link => {
    const from = shapes.find(shape => shape.id === link.from);
    const to = shapes.find(shape => shape.id === link.to);
    return from && to ? `<line x1="${position(from.x)}" y1="${position(from.y)}" x2="${position(to.x)}" y2="${position(to.y)}"></line>` : "";
  }).join("");
  return `<section class="card pad">
    <div class="section-head"><div><h2>${escapeHtml(subject.name)}</h2><p class="muted">${escapeHtml(subject.detail || "Your subject book")} · ${subject.archivedYear ? `Archived: ${escapeHtml(subject.archivedYear)}` : `Shelf: ${escapeHtml(subject.shelf || "Electives")}`}</p></div>
      <div class="chips"><button class="button secondary small" data-action="move-book">Move book to shelf</button><button class="button secondary small" data-action="edit-subject">Decorate book</button><button class="button secondary small" data-action="record">🎙 Record lesson</button><button class="button secondary small" data-action="upload-notes">Upload notes</button><button class="button quiet small" data-action="delete-book">Delete book</button><button class="button quiet small" data-action="back-library">← Bookshelf</button></div></div>
    <button class="button quiet small" data-action="share-page">Share this page to the Community Shelf</button>
    <div class="toolbar"><button data-action="page-prev" ${activePage === 0 ? "disabled" : ""}>← Previous page</button><span class="chip">Page ${activePage + 1} of ${pageCount}</span><button data-action="page-next" ${activePage + 1 >= pageCount ? "disabled" : ""}>Next page →</button><button data-action="page-add">＋ Add page</button></div>
    <div class="toolbar"><button data-action="notes-class" aria-pressed="${noteTab === "class"}">Class Notes</button><button data-action="notes-recall" aria-pressed="${noteTab === "recall"}">What I Know</button><button data-action="notes-compare" aria-pressed="${compareNotes}">${compareNotes ? "Close comparison" : "Compare side-by-side"}</button></div>
    <details><summary>Why this works</summary><p class="muted">Recalling before checking lets you practice retrieval and notice what to revisit.</p></details>
    <div class="toolbar"><button data-format="bold"><b>B</b></button><button data-format="italic"><i>I</i></button><button data-format="underline"><u>U</u></button><button data-format="strikeThrough"><s>S</s></button><button data-action="highlight">Highlight</button><button data-action="blur-highlights" aria-pressed="${blurHighlights}">${blurHighlights ? "Reveal highlights" : "Blur highlights"}</button><button data-action="margin-note">Margin note</button><button data-action="sticky-note">Sticky note</button>
      <select data-paper><option value="line" ${note.paper === "line" ? "selected" : ""}>Lined paper</option><option value="grid" ${note.paper === "grid" ? "selected" : ""}>Grid paper</option><option value="dot" ${note.paper === "dot" ? "selected" : ""}>Dot paper</option></select>
      <button class="button small" data-action="save-notes">Save notes</button></div>
    <div class="${compareNotes ? "notes-compare" : ""}">${compareNotes ? classNotes + recallNotes : noteTab === "class" ? classNotes : recallNotes}</div>
    <section class="card pad" style="margin-top:16px"><div class="section-head"><h3>Practice cards</h3><button class="button secondary small" data-action="add-flashcard">＋ Add a card</button></div>${cards || `<p class="muted">Create a question and answer, then flip it to check your recall.</p>`}
      <div class="chips"><button class="button secondary small" data-action="simplify-notes">✨ Simplify Notes</button><button class="button secondary small" data-action="make-quiz">📝 Make Practice Quiz</button></div>
      <p class="muted">Optional AI sends notes to Google only with your permission. Local tools work without AI; always check results against your notes.</p>
      ${renderStudyTools(note)}
    </section>
    <section class="card pad" style="margin-top:16px"><h3>Next review</h3><p class="muted">${note.reviewDate ? `Suggested: ${escapeHtml(note.reviewDate)}` : "Choose a confidence stamp for this page."} Why this works: spacing reviews can support longer-term recall.</p><div class="chips">${[[1, "Need help"], [3, "Getting there"], [7, "Mostly ready"], [21, "Confident"]].map(([days, label]) => `<button class="chip" data-review-days="${days}">${label} · ${days} ${days === 1 ? "day" : "days"}</button>`).join("")}</div></section>
    <section class="card pad" style="margin-top:16px"><div class="section-head"><h3>Mind map</h3><div class="chips"><button class="button secondary small" data-action="map-add">＋ Shape</button><button class="button secondary small" data-action="map-connect" ${shapes.length < 2 ? "disabled" : ""}>Connect shapes</button></div></div><p class="muted">Drag a shape to move it. Use its edit button to rename or remove it.</p><div class="mind-map" id="mind-map"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${shapes.map(shape => `<button class="map-shape map-${["oval", "box", "diamond", "sticky"].includes(shape.kind) ? shape.kind : "box"}" data-map-id="${escapeHtml(shape.id)}" style="left:${position(shape.x)}%;top:${position(shape.y)}%">${escapeHtml(shape.text)}</button>`).join("")}</div>${shapes.map(shape => `<button class="button quiet small" data-map-edit="${escapeHtml(shape.id)}">Edit ${escapeHtml(shape.text)}</button>`).join("")}</section>
    <section class="card pad" style="margin-top:16px"><h3>Feel confident about this page? Record!</h3><p class="muted">Explain the idea in your own words. Recording requires microphone permission; live transcription depends on your browser.</p><div id="recording-status">${audio}${note.transcript ? `<p>Transcript: ${escapeHtml(note.transcript)}</p>` : `<span class="muted">No recording yet.</span>`}</div></section>
    <input id="note-file" type="file" accept=".txt,.md,.html,.pdf,.doc,.docx" hidden>
  </section>`;
}

function getNote(subjectId, page = activePage) {
  if (!state.notes[subjectId]) state.notes[subjectId] = { html: "", paper: "line" };
  const book = state.notes[subjectId];
  if (page === 0) return book;
  if (!Array.isArray(book.pages)) book.pages = [];
  if (!book.pages[page - 1]) book.pages[page - 1] = { html: "", paper: "line" };
  return book.pages[page - 1];
}

async function shareCommunityPage() {
  if (isGuest) { notify("Sign in to share a page."); return; }
  saveBookNotes();
  const text = new DOMParser().parseFromString(getNote(activeSubjectId).html || "", "text/html").body.textContent.trim();
  if (!text || text.length > 20000) { notify("Add class notes of 1–20,000 characters before sharing."); return; }
  const title = `${subjectById(activeSubjectId)?.name || "Notebook"} · Page ${activePage + 1}`.slice(0, 100);
  if (!window.confirm("Share a text-only copy of this page's Class Notes with all signed-in Marginalia members? Do not share personal or sensitive information. You can remove your copy later.")) return;
  try {
    const { error } = await authClient.from("community_pages").insert({ owner_id: activeAuthUser.id, title, body: text });
    if (error) throw error;
    notify("Your page was shared to the Community Shelf.");
  } catch (error) {
    console.error("Could not share the notebook page.", error);
    notify("Couldn't share this page. Check your connection and Supabase setup.");
  }
}

async function browseCommunityShelf() {
  if (isGuest) { notify("Sign in to browse the Community Shelf."); return; }
  const userId = activeAuthUser?.id;
  const epoch = syncEpoch;
  const dialog = openDialog("Community Shelf", `<p id="community-loading">Loading shared pages…</p>`);
  let data;
  let error;
  try {
    ({ data, error } = await authClient.from("community_pages").select("id, owner_id, title, body, created_at").order("created_at", { ascending: false }).limit(50));
  } catch (requestError) {
    error = requestError;
  }
  if (!dialog.open || !dialog.querySelector("#community-loading") || isGuest || !userId || activeAuthUser?.id !== userId || syncEpoch !== epoch) return;
  if (error) {
    console.error("Could not load the Community Shelf.", error);
    dialog.querySelector("#community-loading").textContent = "Couldn't load shared pages. Check your connection and Supabase setup.";
    return;
  }
  dialog.innerHTML = `<div class="dialog-head"><h2>Community Shelf</h2><button class="button quiet small" data-close-community aria-label="Close dialog">✕</button></div><p class="muted">Read-only pages shared by members. Only share notes you have permission to share. Currently, only Class Notes pages can be shared.</p>${data.length ? data.map(page => `<article class="card pad"><h3>${escapeHtml(page.title)}</h3><div class="community-page">${escapeHtml(page.body)}</div>${page.owner_id === userId ? `<button class="button quiet small" data-remove-shared="${escapeHtml(page.id)}">Remove my shared page</button>` : ""}</article>`).join("") : `<p>No shared study guides on this shelf yet—be the first to publish a simplified note or quiz!</p>`}`;
  dialog.querySelector("[data-close-community]").addEventListener("click", () => dialog.close());
  dialog.querySelectorAll("[data-remove-shared]").forEach(button => button.addEventListener("click", async () => {
    if (!window.confirm("Remove your shared page from the Community Shelf?")) return;
    try {
      const { error: deleteError } = await authClient.from("community_pages").delete().eq("id", button.dataset.removeShared).eq("owner_id", activeAuthUser.id);
      if (deleteError) throw deleteError;
      dialog.close();
      browseCommunityShelf();
    } catch (deleteError) {
      console.error("Could not remove the shared page.", deleteError);
      notify("Couldn't remove the shared page. Try again.");
    }
  }));
}

function addFlashcard() {
  const dialog = openDialog("Make a practice card", `<form id="flashcard-form"><label class="field">Question<input name="question" maxlength="300" required></label><label class="field">Answer<textarea name="answer" maxlength="1000" required></textarea></label><button class="button">Save card</button></form>`);
  dialog.querySelector("#flashcard-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const question = String(data.get("question") || "").trim();
    const answer = String(data.get("answer") || "").trim();
    if (!question || !answer) { notify("Enter both a question and an answer."); return; }
    const note = getNote(activeSubjectId);
    note.cards = [...(note.cards || []), { question, answer }];
    save(); dialog.close(); render();
  });
}

function editMapShape(shapeId = null) {
  const note = getNote(activeSubjectId);
  const shape = (note.mapShapes || []).find(item => item.id === shapeId);
  const dialog = openDialog(shape ? "Edit shape" : "Add a mind-map shape", `<form id="shape-form"><label class="field">Label<input name="text" maxlength="60" required value="${escapeHtml(shape?.text || "")}"></label><label class="field">Shape<select name="kind">${["oval", "box", "diamond", "sticky"].map(kind => `<option ${kind === shape?.kind ? "selected" : ""}>${kind}</option>`).join("")}</select></label><div class="flex">${shape ? `<button type="button" class="button quiet" data-delete-shape>Remove</button>` : ""}<button class="button">Save shape</button></div></form>`);
  dialog.querySelector("#shape-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = String(data.get("text") || "").trim();
    if (!text) { notify("Give the shape a label."); return; }
    if (shape) { shape.text = text; shape.kind = data.get("kind"); }
    else note.mapShapes = [...(note.mapShapes || []), { id: crypto.randomUUID(), text, kind: data.get("kind"), x: 50, y: 50 }];
    save(); dialog.close(); render();
  });
  dialog.querySelector("[data-delete-shape]")?.addEventListener("click", () => {
    note.mapShapes = note.mapShapes.filter(item => item.id !== shapeId);
    note.mapLinks = (note.mapLinks || []).filter(item => item.from !== shapeId && item.to !== shapeId);
    save(); dialog.close(); render();
  });
}

function connectMapShapes() {
  const note = getNote(activeSubjectId);
  const shapes = note.mapShapes || [];
  const options = shapes.map(shape => `<option value="${escapeHtml(shape.id)}">${escapeHtml(shape.text)}</option>`).join("");
  const dialog = openDialog("Connect shapes", `<form id="connect-form"><label class="field">From<select name="from">${options}</select></label><label class="field">To<select name="to">${options}</select></label><button class="button">Add connection</button></form>`);
  dialog.querySelector("#connect-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const from = String(data.get("from"));
    const to = String(data.get("to"));
    if (from === to) { notify("Choose two different shapes."); return; }
    note.mapLinks = [...(note.mapLinks || []), { from, to }];
    save(); dialog.close(); render();
  });
}

function enableMindMapDrag(element) {
  element.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    element.setPointerCapture(event.pointerId);
    const board = element.parentElement;
    const note = getNote(activeSubjectId);
    const shape = (note.mapShapes || []).find(item => item.id === element.dataset.mapId);
    if (!shape) return;
    const move = moveEvent => {
      const rect = board.getBoundingClientRect();
      shape.x = Math.max(5, Math.min(95, ((moveEvent.clientX - rect.left) / rect.width) * 100));
      shape.y = Math.max(8, Math.min(92, ((moveEvent.clientY - rect.top) / rect.height) * 100));
      element.style.left = `${shape.x}%`;
      element.style.top = `${shape.y}%`;
      const shapes = note.mapShapes;
      const lines = [...board.querySelectorAll("line")];
      (note.mapLinks || []).forEach((link, index) => {
        const from = shapes.find(item => item.id === link.from);
        const to = shapes.find(item => item.id === link.to);
        if (from && to && lines[index]) {
          lines[index].setAttribute("x1", from.x); lines[index].setAttribute("y1", from.y);
          lines[index].setAttribute("x2", to.x); lines[index].setAttribute("y2", to.y);
        }
      });
    };
    const finish = () => {
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", finish);
      element.removeEventListener("pointercancel", finish);
      save();
    };
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", finish);
    element.addEventListener("pointercancel", finish);
  });
}

function renderStudyTools(note) {
  const cache = note.studyCache || {};
  const currentText = new DOMParser().parseFromString(note.html || "", "text/html").body.textContent.trim();
  const simplified = cache.simplify?.text === currentText ? cache.simplify.result : null;
  const quiz = cache.quiz?.text === currentText ? cache.quiz.result : null;
  const summaryHtml = simplified ? `<div class="recommend"><strong>Gentle study guide</strong><ul>${simplified.bullets.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>${simplified.analogy ? `<p>${escapeHtml(simplified.analogy)}</p>` : ""}<small>${escapeHtml(simplified.source)}</small></div>` : "";
  const quizHtml = quiz ? `<form id="practice-quiz" class="recommend"><h3>Practice quiz</h3>${quiz.questions.map((question, index) => `<fieldset><legend>${index + 1}. ${escapeHtml(question.prompt)}</legend>${question.type === "choice" ? question.options.map(option => `<label class="quiz-option"><input type="radio" name="q${index}" value="${escapeHtml(option)}"> ${escapeHtml(option)}</label>`).join("") : `<label>Answer <input name="q${index}" autocomplete="off"></label>`}<p id="quiz-feedback-${index}" role="status"></p></fieldset>`).join("")}<button class="button secondary small" type="submit">Check answers</button><p><small>${escapeHtml(quiz.source)}</small></p></form>` : "";
  return summaryHtml + quizHtml;
}

function localStudyTool(text, action) {
  const chunks = text.split(/(?<=[.!?])\s+|\n+/).map(item => item.trim()).filter(Boolean);
  if (action === "simplify") return {
    bullets: chunks.slice(0, 6).map(item => item.slice(0, 500)),
    analogy: "Try connecting each idea to something familiar, then explain the connection in your own words.",
    source: "Local key excerpts, not an AI rewrite; check the original notes."
  };
  const words = [...new Set((text.match(/\b[a-zA-Z]{5,}\b/g) || []).map(word => word.toLowerCase()))];
  if (!words.length) return null;
  const questions = Array.from({ length: Math.min(5, Math.max(2, chunks.length * 2)) }, (_, index) => {
    const sentence = chunks[index % chunks.length];
    const candidates = sentence.match(/\b[a-zA-Z]{5,}\b/g) || [];
    const answer = candidates[index % Math.max(1, candidates.length)] || words[0];
    const prompt = sentence.toLowerCase().includes(answer.toLowerCase())
      ? sentence.replace(new RegExp(`\\b${answer}\\b`, "i"), "_____").slice(0, 500)
      : `Which word appeared in your notes?`;
    if (index % 2) return { type: "blank", prompt, answer };
    const alternatives = words.filter(word => word !== answer.toLowerCase()).slice(0, 2);
    while (alternatives.length < 2) alternatives.push(alternatives.length ? "A different idea" : "Not mentioned");
    const options = [answer, ...alternatives];
    options.push(options.shift());
    return { type: "choice", prompt, answer, options };
  });
  return { questions, source: "Local practice prompts; check for context and accuracy." };
}

async function makeStudyTool(action) {
  saveBookNotes();
  const subjectId = activeSubjectId;
  const page = activePage;
  const userId = activeAuthUser.id;
  const note = getNote(subjectId, page);
  const text = new DOMParser().parseFromString(note.html || "", "text/html").body.textContent.trim();
  if (!text) { notify("Add some class notes first."); return; }
  if (note.studyCache?.[action]?.text === text) { render(); notify("Using your saved study material."); return; }
  let guide = localStudyTool(text, action);
  if (!guide) { notify("Add a few longer words to your notes to make a quiz."); return; }
  if (!isGuest && navigator.onLine && text.length <= 12000 && window.confirm("Use the optional AI study tool? This sends your class notes to Google Gemini. Don't send private or sensitive information. Cancel to use the on-device tool instead.")) {
    try {
      const { data: sessionData, error } = await authClient.auth.getSession();
      if (error || !sessionData.session) throw error || new Error("Please sign in again.");
      const response = await fetch("/api/study", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionData.session.access_token}` },
        body: JSON.stringify({ text, action })
      });
      if (!response.ok) throw new Error("The AI guide is unavailable.");
      const result = await response.json();
      if (action === "simplify" && (!Array.isArray(result.bullets) || typeof result.analogy !== "string")) throw new Error("Invalid AI summary.");
      if (action === "quiz" && (!Array.isArray(result.questions) || result.questions.some(q => !q || typeof q.prompt !== "string" || typeof q.answer !== "string" || !["choice", "blank"].includes(q.type) || (q.type === "choice" && !Array.isArray(q.options))))) throw new Error("Invalid AI quiz.");
      guide = result;
    } catch (error) {
      console.error("Could not generate an AI study guide.", error);
      notify("AI unavailable; using the on-device study tool instead.");
    }
  }
  if (!activeAuthUser || activeAuthUser.id !== userId || !subjectById(subjectId)) return;
  const target = getNote(subjectId, page);
  const currentText = new DOMParser().parseFromString(target.html || "", "text/html").body.textContent.trim();
  if (currentText !== text) { notify("Your notes changed; please generate again."); return; }
  target.studyCache = { ...target.studyCache, [action]: { text, result: guide } };
  save();
  if (activeSubjectId === subjectId && activePage === page) render();
  notify("Your study material is ready. Check it against your notes.");
}

function renderCommunity() {
  const savedRoom = { name: "My focus nook", ...state.room };
  const hasSubjects = state.subjects.length > 0;
  return `<div class="grid">
    <section class="stack">
      <section class="card welcome"><h2>Your personal study room</h2><p>Set up a quiet space for yourself and start a real timed session. Check the sync status above for account backup.</p></section>
      <section class="card pad">
        <div class="section-head"><div><h2>${escapeHtml(savedRoom.name)}</h2><p class="muted">A private focus space for your next study session.</p></div><span class="chip">Just you</span></div>
        <form id="focus-room-form">
          <label class="field">Room name<input name="room-name" maxlength="60" required value="${escapeHtml(savedRoom.name)}"></label>
          <label class="field">Subject for this session<select name="focus-subject" ${hasSubjects ? "required" : "disabled"}>${hasSubjects ? state.subjects.map(subject => `<option value="${escapeHtml(subject.id)}" ${savedRoom.focusSubjectId === subject.id ? "selected" : ""}>${escapeHtml(subject.name)}</option>`).join("") : `<option>Add a subject book first</option>`}</select></label>
          <div class="flex"><button class="button secondary" type="submit" ${hasSubjects ? "" : "disabled"}>Save room</button><button class="button" type="button" data-action="start-room-session" ${hasSubjects ? "" : "disabled"}>Start a study session →</button></div>
        </form>
        ${hasSubjects ? "" : `<p class="recommend">Add a subject book to start a timed session here. Your session will then appear on your checkout card.</p><button class="button quiet small" data-action="add-subject">＋ Add a subject</button>`}
      </section>
    </section>
    <section class="stack">
      <section class="card pad"><h2>Community Reading Room</h2><p>The library reading room is quiet right now. Start a study session to take a seat at the table.</p><p class="muted">Live presence is not connected yet. Sessions are private and this room does not show who is studying.</p></section>
      <section class="card pad"><h2>Friends List</h2><p>No study friends added yet. Invite a classmate or connect in the Community Room.</p><p class="muted">Friend connections and invitations are not available yet.</p></section>
      <section class="card pad"><h2>Your recent sessions</h2>${recentSessions(4).length
        ? recentSessions(4).map(session => `<div class="setting-row"><div><strong>${escapeHtml(session.subjectName || subjectById(session.subjectId)?.name || "Study session")}</strong><small class="muted">${escapeHtml(session.date || "")} · ${escapeHtml(session.durationText || `${session.duration || 0} min`)}</small></div></div>`).join("")
        : `<p class="muted">Your completed study sessions will appear here.</p>`}<button class="button quiet small" data-action="checkout-history">View checkout history ↗</button></section>
    </section>
  </div>`;
}

function renderResources() {
  return `<section class="card pad"><div class="section-head"><div><h2>Study resources</h2><p class="muted">Official exam guides and a few places to begin.</p></div><select id="resource-filter"><option>All exams</option><option>ACT</option><option>SAT</option><option>AP Exams</option><option>General</option></select></div>
  <div class="resource-grid">${RESOURCES.map(resource => `<article class="resource" data-exam="${resource.exam}"><span class="chip">${resource.exam}</span><h3 style="margin:10px 0">${resource.title}</h3><p class="muted">${resource.detail}</p><a href="${resource.url}" target="_blank" rel="noopener noreferrer">Open resource ↗</a></article>`).join("")}</div></section>
  <section class="card pad" style="margin-top:18px"><h3>Calendar reminders</h3><p class="muted">Import events from an .ics file into your desk-bell postcards. No school account connection is needed.</p><button class="button secondary small" data-action="import-calendar">Import .ics calendar</button></section>`;
}

function renderSettings() {
  if (isGuest) return `<section class="card pad"><h2>Guest preview</h2><p>Your guest library stays in this browser and does not sync. Sign in to manage account settings.</p></section>`;
  let pendingProfile = null;
  try { pendingProfile = JSON.parse(localStorage.getItem(`${STORAGE_KEY}:pending-profile:${activeAuthUser.id}`) || "null"); }
  catch (error) { console.error("Could not read the saved profile draft.", error); }
  const formProfile = pendingProfile?.draft || currentProfile;
  return `<div class="settings-grid">
    ${syncBlocked ? `<section class="card pad"><h2>Library sync needs attention</h2><p class="muted">Your local library is preserved. Compare the account copy before choosing how to continue.</p><button class="button secondary" data-action="resolve-sync">Review sync options</button></section>` : ""}
    <section class="card pad">
      <h2>Profile</h2>
      <p class="muted">Your display name and unique username identify your account. Friend connections are not available yet. ${pendingProfile ? "A profile draft is saved on this device and still needs syncing. Review it before saving." : ""}</p>
      <form id="profile-form">
        <label class="field">Display name<input name="display-name" value="${escapeHtml(formProfile?.display_name || "")}" autocomplete="name" minlength="2" maxlength="40" required></label>
        <label class="field">Username<input name="username" value="${escapeHtml(formProfile?.username || "")}" autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" required><small class="muted">3–24 letters, numbers, or underscores. Usernames must be unique.</small></label>
        <button class="button" type="submit">Save profile</button>
        <p id="profile-message" class="form-message" role="status" aria-live="polite"></p>
      </form>
    </section>
    <section class="stack">
      <section class="card pad">
        <h2>Email address</h2>
        <p class="muted">Current email: ${escapeHtml(activeAuthUser?.email || "Not available")}</p>
        <form id="email-form">
          <label class="field">New email<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
          <button class="button secondary" type="submit">Update email</button>
          <p id="email-message" class="form-message" role="status" aria-live="polite"></p>
        </form>
      </section>
      <section class="card pad">
        <h2>Password</h2>
        <p class="muted">Choose a new password with at least 8 characters.</p>
        <form id="password-form">
          <label class="field">New password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
          <button class="button secondary" type="submit">Change password</button>
          <p id="password-message" class="form-message" role="status" aria-live="polite"></p>
        </form>
      </section>
    </section>
  </div>`;
}

async function openSyncOptions() {
  const dialog = openDialog("Review library sync", `<p id="sync-loading">Loading your account copy…</p>`);
  let data;
  let error;
  try {
    ({ data, error } = await authClient.from("library_states").select("data, revision").eq("user_id", activeAuthUser.id).maybeSingle());
  } catch (requestError) {
    error = requestError;
  }
  if (!dialog.open || !dialog.querySelector("#sync-loading")) return;
  if (error) {
    console.error("Could not check the account library.", error);
    dialog.querySelector("#sync-loading").textContent = "Couldn't load the account copy. Check your connection and Supabase setup, then try again.";
    return;
  }
  const cloudCount = Array.isArray(data?.data?.subjects) ? data.data.subjects.length : 0;
  dialog.innerHTML = `<div class="dialog-head"><h2>Review library sync</h2><button class="button quiet small" data-close-sync>✕</button></div><p>This device: ${state.subjects.length} subject books. Account: ${cloudCount} subject books.</p><p>Download a backup first. Choosing a copy replaces the other copy; this cannot be automatically undone.</p><div class="chips"><button class="button secondary" data-sync-download>Download local backup</button><button class="button secondary" data-sync-local>Keep this device</button>${data ? `<button class="button secondary" data-sync-cloud>Use account copy</button>` : ""}</div>`;
  dialog.querySelector("[data-close-sync]").addEventListener("click", () => dialog.close());
  dialog.querySelector("[data-sync-download]").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url; link.download = "marginalia-library-backup.json"; link.click();
    URL.revokeObjectURL(url);
  });
  dialog.querySelector("[data-sync-local]").addEventListener("click", () => {
    if (!window.confirm("Replace your account library with the copy on this device?")) return;
    syncRevision = data?.revision ?? null;
    syncBlocked = false;
    save(); dialog.close(); render();
  });
  dialog.querySelector("[data-sync-cloud]")?.addEventListener("click", () => {
    if (!window.confirm("Replace this device's library with your account copy? Download a backup first.")) return;
    state = { ...emptyState(), ...data.data, user: currentProfile.display_name };
    syncRevision = data.revision;
    syncBlocked = false;
    localStorage.setItem(`${STORAGE_KEY}:${activeAuthUser.id}`, JSON.stringify(state));
    localStorage.setItem(`${STORAGE_KEY}:sync:${activeAuthUser.id}`, JSON.stringify({ revision: syncRevision, dirty: false }));
    setSyncStatus("Library synced to your account.");
    applyTheme(); dialog.close(); render();
  });
}

function renderAboutMission() {
  return `<div class="about-mission">
    <p>For years, I tried countless study methods and websites, but many of them fell short. Some lacked structure, others prioritized completion over comprehension, and nearly all of them relied on a one-size-fits-all approach. As I constantly watched my classmates struggle with burnout, spent time helping them work through tough homework, and heard too many of them give up because they believed "studying was never for them," I realized one thing: traditional study culture isn’t built for students who are overwhelmed.</p>
    <p>So, I created Marginalia to scale that same supportive, step-by-step help and advocate for mental health in education—proving that academic success shouldn’t come at the cost of a student’s well-being. By combining evidence-based study techniques with flexible, low-pressure pacing, Marginalia is designed to help students protect their energy, enjoy learning, and succeed on their own terms—completely for free.</p>
    <p>-Build by a student, for students.</p>
  </div>`;
}

function renderAbout() {
  return `<section class="card pad science-page">
    <h2>Why Marginalia?</h2>
    ${renderAboutMission()}
    <h3>Testing effect</h3><p>Practicing retrieval can strengthen later recall more than rereading alone. <a href="https://doi.org/10.1111/j.1467-9280.2006.01693.x" target="_blank" rel="noopener noreferrer">Roediger &amp; Karpicke (2006) ↗</a></p>
    <h3>Spacing effect</h3><p>Returning to material over time can support durable learning. <a href="https://doi.org/10.1111/j.1467-9280.2006.01693.x" target="_blank" rel="noopener noreferrer">Roediger &amp; Karpicke (2006) ↗</a> · <a href="https://doi.org/10.1037/0033-2909.132.3.354" target="_blank" rel="noopener noreferrer">Cepeda et al. (2006) ↗</a></p>
    <h3>Self-explanation</h3><p>Explaining an idea in your own words can help connect it to what you already know. <a href="https://doi.org/10.1207/s15516709cog1302_1" target="_blank" rel="noopener noreferrer">Chi et al. (1989) ↗</a></p>
    <h3>Interleaving</h3><p>Mixing related problem types can help you practice choosing an approach. <a href="https://doi.org/10.1007/s11251-007-9015-8" target="_blank" rel="noopener noreferrer">Rohrer &amp; Taylor (2007) ↗</a></p>
    <h3>Cognitive load</h3><p>Working memory is limited; breaking tasks into manageable pieces can reduce unnecessary demands. <a href="https://doi.org/10.1207/s15516709cog1202_4" target="_blank" rel="noopener noreferrer">Sweller (1988) ↗</a></p>
  </section>`;
}

function openReaderSurvey() {
  const dialog = openDialog("Personalizing your account…", `<div id="personalization-survey"></div>`, "personalization-dialog");
  const answers = {};
  let step = 0;
  let saving = false;
  const survey = dialog.querySelector("#personalization-survey");
  const renderStep = (message = "") => {
    const question = PERSONALIZATION_SURVEY[step];
    survey.innerHTML = `<p class="eyebrow">${step + 1} of ${PERSONALIZATION_SURVEY.length}</p>
      <h3>${escapeHtml(question.prompt)}</h3>
      ${question.id === "study_method" ? `<aside class="personalization-note"><strong>Librarian’s note:</strong><p>According to science, rereading notes and highlighting relies on passive recognition. It may not be the most effective way to study, but that’s okay—you can build new habits at your own pace.</p></aside>` : ""}
      <div class="personalization-options" role="group" aria-label="${escapeHtml(question.prompt)}">
        ${question.options.map(([value, label]) => `<button type="button" class="personalization-option${answers[question.id] === value ? " selected" : ""}" data-option="${value}" aria-pressed="${answers[question.id] === value}">${escapeHtml(label)}</button>`).join("")}
      </div>
      <p class="personalization-message" role="status" aria-live="polite">${escapeHtml(message)}</p>
      <div class="personalization-actions">
        <button type="button" class="button quiet" data-previous ${step === 0 || saving ? "disabled" : ""}>Back</button>
        <button type="button" class="button" data-next ${!answers[question.id] || saving ? "disabled" : ""}>${step === PERSONALIZATION_SURVEY.length - 1 ? "Save and continue" : "Next"}</button>
      </div>`;
  };
  dialog.addEventListener("cancel", event => event.preventDefault());
  survey.addEventListener("click", async event => {
    const option = event.target.closest("[data-option]");
    if (option && !saving) {
      const question = PERSONALIZATION_SURVEY[step];
      answers[question.id] = option.dataset.option;
      renderStep();
      return;
    }
    if (event.target.closest("[data-previous]") && step > 0 && !saving) {
      step--;
      renderStep();
      return;
    }
    if (!event.target.closest("[data-next]") || !answers[PERSONALIZATION_SURVEY[step].id] || saving) return;
    if (step < PERSONALIZATION_SURVEY.length - 1) {
      step++;
      renderStep();
      return;
    }
    saving = true;
    renderStep("Saving your answers…");
    try {
      const personalization = await savePersonalizationSurvey(answers);
      state.prescription = personalization.responses.study_method === "reread_highlight"
        ? "After reading a short section, close your notes and try recalling a few ideas. Then check what you missed."
        : "Try your preferred study method, then revisit the trickiest ideas on another day.";
      state.onboardingComplete = true;
      save();
      dialog.close();
      const prescription = openDialog("Your librarian's study prescription", `<p>${escapeHtml(state.prescription)}</p><p class="muted">This is a flexible starting point, not a grade or diagnosis. Change it whenever you like.</p><button class="button" data-tour>Continue to your library guide</button>`);
      prescription.querySelector("[data-tour]").addEventListener("click", () => { prescription.close(); openWelcomeTour(); });
    } catch (error) {
      console.error("Could not save the personalization survey.", error);
      saving = false;
      renderStep(error instanceof Error ? `Your answers couldn't be saved: ${error.message}` : "Your answers couldn't be saved. Please try again.");
    }
  });
  renderStep();
}

async function savePersonalizationSurvey(responses) {
  const answers = {};
  for (const { id, options } of PERSONALIZATION_SURVEY) {
    const value = responses[id];
    if (!options.some(([optionValue]) => optionValue === value)) {
      throw new Error("Please answer every survey question.");
    }
    answers[id] = value;
  }
  const personalization = { survey_version: 1, responses: answers };
  const { data, error } = await authClient.from("profiles")
    .update({ personalization })
    .eq("id", activeAuthUser.id)
    .select("personalization")
    .single();
  if (error) throw error;
  if (!data?.personalization) throw new Error("Supabase did not confirm the saved answers.");
  currentProfile = { ...currentProfile, personalization: data.personalization };
  try { localStorage.setItem(`${STORAGE_KEY}:profile:${activeAuthUser.id}`, JSON.stringify(currentProfile)); }
  catch (storageError) { console.error("Could not cache the saved personalization survey.", storageError); }
  return data.personalization;
}

function openWelcomeTour() {
  const cards = [
    ["Your bookshelf", "Add subject books to keep your notes and study sessions organized."],
    ["A gentle study session", "Choose a subject and a method. When you finish, your checkout card keeps the memory."],
    ["Make this space yours", "Use the vision board, gentle sounds, and Comfort Palette. Take breaks whenever you need them."]
  ];
  let index = 0;
  const dialog = openDialog("Library guide", `<div id="tour-card"></div><div class="flex"><button type="button" class="button quiet" data-tour-skip>Skip</button><button type="button" class="button" data-tour-next>Next</button></div>`);
  const show = () => {
    dialog.querySelector("#tour-card").innerHTML = `<p class="eyebrow">${index + 1} of ${cards.length}</p><h3>${cards[index][0]}</h3><p>${cards[index][1]}</p>`;
    dialog.querySelector("[data-tour-next]").textContent = index === cards.length - 1 ? "Finish" : "Next";
  };
  dialog.querySelector("[data-tour-skip]").addEventListener("click", () => dialog.close());
  dialog.querySelector("[data-tour-next]").addEventListener("click", () => { if (++index >= cards.length) dialog.close(); else show(); });
  show();
}

function openSuggestionBox() {
  const dialog = openDialog("Librarian's Suggestion Box", `<p>Your suggestion is private to your library${isGuest ? " on this browser" : " and is saved with your account when sync is working"}. It is not sent to anyone yet.</p><form id="suggestion-form"><label class="field">Your suggestion<textarea name="suggestion" maxlength="2000" rows="5" required></textarea></label><button class="button">Save suggestion</button></form>
    ${(state.suggestions || []).length ? `<h3>Saved suggestions</h3>${state.suggestions.map(item => `<div class="note">${escapeHtml(item.text)}</div>`).join("")}` : ""}`);
  dialog.querySelector("#suggestion-form").addEventListener("submit", event => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("suggestion") || "").trim();
    if (!text) { notify("Write a suggestion first."); return; }
    state.suggestions = [...(state.suggestions || []), { text, date: new Date().toISOString() }];
    save(); dialog.close(); notify("Suggestion saved privately.");
  });
}

function showSettingsMessage(id, message, isError = false) {
  const element = document.getElementById(id);
  element.textContent = message;
  element.classList.toggle("error", isError);
}

async function saveProfile(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button[type='submit']");
  const formData = new FormData(form);
  const displayName = String(formData.get("display-name") || "").trim();
  const username = String(formData.get("username") || "").trim().toLowerCase();
  if (displayName.length < 2 || displayName.length > 40) {
    showSettingsMessage("profile-message", "Your display name must be 2–40 characters.", true);
    return;
  }
  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    showSettingsMessage("profile-message", "Choose a username with 3–24 letters, numbers, or underscores.", true);
    return;
  }
  button.disabled = true;
  showSettingsMessage("profile-message", "Saving profile…");
  const userId = activeAuthUser.id;
  const nextProfile = { display_name: displayName, username };
  const cachePending = () => {
    const key = `${STORAGE_KEY}:pending-profile:${userId}`;
    const previous = JSON.parse(localStorage.getItem(key) || "null");
    localStorage.setItem(key, JSON.stringify({ base: previous?.base || currentProfile, draft: nextProfile }));
    currentProfile = nextProfile;
    state.user = displayName;
    showAccountIdentity(nextProfile, "pending sync");
    save();
    showSettingsMessage("profile-message", "Saved on this device. The username is not confirmed until the profile syncs.");
  };
  try {
    if (!navigator.onLine) { cachePending(); return; }
    const { data, error } = await authClient
      .from("profiles")
      .update({ display_name: displayName, username })
      .eq("id", activeAuthUser.id)
      .select("username, display_name, personalization")
      .single();
    if (error) throw error;
    if (activeAuthUser?.id !== userId || isGuest) return;
    currentProfile = data;
    localStorage.removeItem(`${STORAGE_KEY}:pending-profile:${userId}`);
    localStorage.setItem(`${STORAGE_KEY}:profile:${userId}`, JSON.stringify(data));
    state.user = data.display_name;
    showAccountIdentity(data);
    save();
    showSettingsMessage("profile-message", "Profile saved.");
  } catch (error) {
    console.error("Could not update the account profile.", error);
    if ((!navigator.onLine || /failed to fetch|networkerror/i.test(String(error?.message))) && activeAuthUser?.id === userId && !isGuest) {
      try { cachePending(); } catch (storageError) {
        console.error("Could not save the profile draft.", storageError);
        showSettingsMessage("profile-message", "Couldn't save the profile on this device. Please keep this form open and try again.", true);
      }
      return;
    }
    const message = error?.code === "23505"
      ? "That username is already taken. Choose another."
      : error instanceof Error
      ? error.message
      : "Could not save your profile.";
    showSettingsMessage("profile-message", message, true);
  } finally {
    button.disabled = false;
  }
}

async function retryPendingProfile() {
  if (!activeAuthUser || isGuest || !navigator.onLine) return;
  const userId = activeAuthUser.id;
  const key = `${STORAGE_KEY}:pending-profile:${userId}`;
  const pendingText = localStorage.getItem(key);
  if (!pendingText) return;
  try {
    const { base, draft } = JSON.parse(pendingText);
    const { data, error } = await authClient.from("profiles").update(draft).eq("id", userId)
      .eq("username", base.username).eq("display_name", base.display_name).select("username, display_name, personalization").maybeSingle();
    if (error) throw error;
    if (activeAuthUser?.id !== userId || isGuest || localStorage.getItem(key) !== pendingText) return;
    if (!data) { notify("Profile changed elsewhere. Review your saved draft in Profile & settings."); return; }
    localStorage.removeItem(key);
    localStorage.setItem(`${STORAGE_KEY}:profile:${userId}`, JSON.stringify(data));
    currentProfile = data;
    state.user = data.display_name;
    showAccountIdentity(data);
    save();
    if (activeView === "settings") render();
    notify("Your offline profile changes synced.");
  } catch (error) {
    console.error("Could not sync the saved profile draft.", error);
    notify(error?.code === "23505" ? "That username is taken. Review your saved profile draft." : "Profile changes remain on this device. Review them in Profile & settings.");
  }
}

async function updateAccountEmail(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button[type='submit']");
  const email = String(new FormData(form).get("email") || "").trim().toLowerCase();
  button.disabled = true;
  showSettingsMessage("email-message", "Requesting email change…");
  try {
    const { data, error } = await authClient.auth.updateUser({ email });
    if (error) throw error;
    activeAuthUser = data.user;
    form.reset();
    showSettingsMessage("email-message", "Check your inbox to confirm the new email address.");
  } catch (error) {
    console.error("Could not update the account email.", error);
    showSettingsMessage("email-message", error instanceof Error ? error.message : "Could not update your email.", true);
  } finally {
    button.disabled = false;
  }
}

async function updateAccountPassword(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button[type='submit']");
  const password = String(new FormData(form).get("password") || "");
  button.disabled = true;
  showSettingsMessage("password-message", "Updating password…");
  try {
    const { error } = await authClient.auth.updateUser({ password });
    if (error) throw error;
    form.reset();
    showSettingsMessage("password-message", "Password changed.");
  } catch (error) {
    console.error("Could not update the account password.", error);
    showSettingsMessage("password-message", error instanceof Error ? error.message : "Could not change your password.", true);
  } finally {
    button.disabled = false;
  }
}

function getUnreadCount() { return Math.min(9, state.assignments.length); }

function openDialog(title, body, className = "", { dialog = document.getElementById("modal"), modal = true } = {}) {
  dialog.className = className;
  dialog.innerHTML = `<div class="dialog-head"><h2>${escapeHtml(title)}</h2><button class="button quiet small" data-close-dialog aria-label="Close dialog">✕</button></div>${body}`;
  if (modal) dialog.showModal(); else dialog.show();
  dialog.querySelectorAll("[data-close-dialog]").forEach(button => button.addEventListener("click", () => dialog.close()));
  return dialog;
}

function openCheckin(after = null, defaultSubjectId = "") {
  if (after === "methods" && sessionTimer !== null) {
    notify("You already have a study session running. Wrap it up or cancel it first.");
    document.querySelector(".study-timer-dialog")?.focus();
    return;
  }
  const dialog = openDialog("Pre-Study Check-In ✉", `<p class="checkin-reminder">Remember: Don't force too much on yourself.</p><div class="mood-options"><button class="chip" data-pace="10:3" aria-pressed="false">Overwhelmed · Gentle Warmup</button><button class="chip" data-pace="25:5" aria-pressed="false">Steady · Classic Rhythm</button><button class="chip" data-pace="50:10" aria-pressed="false">Ready · Deep Dive</button><button class="chip" data-pace="open" aria-pressed="false">Locked In · Open-Ended</button></div><div class="flex"><button class="button quiet" data-skip>Not sure. (You can change this)</button><button class="button" data-continue>Continue</button></div>`, "checkin-dialog");
  dialog.querySelectorAll(".mood-options .chip").forEach(chip => chip.addEventListener("click", () => {
    dialog.querySelectorAll(".mood-options .chip").forEach(option => { option.classList.remove("selected"); option.setAttribute("aria-pressed", "false"); });
    chip.classList.add("selected");
    chip.setAttribute("aria-pressed", "true");
  }));
  const proceed = () => {
    const suggestedPace = dialog.querySelector("[data-pace].selected")?.dataset.pace || "open";
    dialog.close();
    if (after === "methods") openMethodPicker("session", defaultSubjectId, suggestedPace);
    if (after === "signup") openMethodPicker("signup");
  };
  dialog.querySelector("[data-skip]").addEventListener("click", proceed);
  dialog.querySelector("[data-continue]").addEventListener("click", proceed);
}

const SESSION_METHOD_INFO = {
  "Feynman": ["Explain an idea in simple language, as if you were teaching it to someone else. Find the gaps, review, and try again.", "Useful for conceptual subjects such as physics, math, chemistry, economics, computer science, and history."],
  "Active recall": ["Practice pulling information from memory before checking your notes.", "Useful across subjects, especially content-heavy courses such as biology, history, and languages."],
  "Spaced repetition": ["Revisit information at increasing intervals instead of reviewing everything at once.", "Helpful for vocabulary, facts, and foundational rules you want to retain over time."],
  "Interleaving": ["Mix related topics or subjects during a session rather than finishing one before starting another.", "Try it with mathematics, science, languages, and other subjects with related problem types."],
  "Mind maps / graphic organizers": ["Draw connections between ideas using shapes, lines, and labels to see the bigger picture.", "Helpful for relationships and systems in history, literature, biology, and psychology."],
  "Chunking": ["Break a large amount of information into smaller, meaningful groups.", "Useful for dense details, clear patterns, or step-by-step processes."],
  "Independent study": ["Read, take notes, or complete assignments at your own pace without a prescribed method.", ""]
};
const SESSION_METHOD_ART = {
  "Feynman": '<circle cx="48" cy="24" r="13"/><path d="M24 50c2-13 12-19 24-19s22 6 24 19M18 53h60v10H18zM24 63h48l-4 24H28z"/>',
  "Active recall": '<rect x="12" y="12" width="48" height="52" rx="4"/><path d="m20 25 4 4 7-8M36 25h16M20 40l4 4 7-8M36 40h16M20 54h10M36 54h12M60 42c17 0 25 12 25 25l5 8H77v13H55V69"/>',
  "Spaced repetition": '<rect x="12" y="20" width="72" height="68" rx="6"/><path d="M12 37h72M28 12v16M48 12v16M68 12v16M29 52h12v10H29zM52 52h12v10H52zM28 76h35l-5-5m5 5-5 5"/>',
  "Interleaving": '<path d="M10 22c14-4 27-1 38 7v57c-11-8-24-11-38-7zM86 22c-14-4-27-1-38 7v57c11-8 24-11 38-7zM58 42h18M58 51h18M58 60h14M21 36h17M21 45h17M21 54h14"/>',
  "Mind maps / graphic organizers": '<circle cx="48" cy="48" r="16"/><circle cx="48" cy="9" r="6"/><circle cx="87" cy="48" r="6"/><circle cx="48" cy="87" r="6"/><circle cx="9" cy="48" r="6"/><path d="M48 15v17M64 48h17M48 64v17M15 48h17M34 34 22 22M62 34l12-12M34 62 22 74M62 62l12 12"/>',
  "Chunking": '<rect x="12" y="22" width="36" height="52" rx="3"/><path d="M21 36h18M21 47h18M21 58h14M48 48h13M61 27v42M61 27h10M61 48h10M61 69h10"/><rect x="71" y="17" width="16" height="20" rx="2"/><rect x="71" y="38" width="16" height="20" rx="2"/><rect x="71" y="59" width="16" height="20" rx="2"/>',
  "Independent study": '<path d="M12 20c14-4 25-2 36 6v60c-11-8-22-10-36-6zM84 20c-14-4-25-2-36 6v60c11-8 22-10 36-6zM21 36h17M21 46h17M58 36h17M58 46h17"/>'
};

function openSessionMethodCarousel(defaultSubjectId, suggestedPace) {
  let index = 0;
  const rotationSubjects = new Set(defaultSubjectId ? [defaultSubjectId] : []);
  const dialog = openDialog("How would you like to study?", `
    <div class="method-carousel" aria-label="Study methods">
      <button type="button" class="carousel-arrow" data-previous aria-label="Previous study method">◀</button>
      <div class="carousel-stage"><article class="carousel-card" aria-live="polite"></article></div>
      <button type="button" class="carousel-arrow" data-next aria-label="Next study method">▶</button>
    </div>
    <div class="carousel-actions"><button type="button" class="button" data-continue>Continue</button></div>`, "method-carousel-dialog");
  const card = dialog.querySelector(".carousel-card");
  const renderCard = direction => {
    const method = METHODS[index];
    const [description, subjects] = SESSION_METHOD_INFO[method];
    card.innerHTML = `<span class="carousel-icon" aria-hidden="true"><svg viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${SESSION_METHOD_ART[method]}</svg></span><h3>${escapeHtml(method)}</h3><p>${escapeHtml(description)}</p>
      ${method === "Interleaving" ? `<details class="method-extra"><summary>Rotation</summary><p>Choose subjects to rotate. Timed sessions switch subjects each focus period; open-ended sessions switch every 10 minutes.</p><div class="rotation-choices">${state.subjects.filter(subject => !subject.archivedYear).map(subject => `<label><input type="checkbox" value="${escapeHtml(subject.id)}" ${rotationSubjects.has(subject.id) ? "checked" : ""}> ${escapeHtml(subject.name)}</label>`).join("") || "<p>Add subject books to choose a rotation.</p>"}</div></details>` : ""}
      ${subjects ? `<details class="method-extra"><summary>What Subjects Are Best?</summary><p>${escapeHtml(subjects)}</p></details>` : ""}`;
    card.querySelectorAll(".rotation-choices input").forEach(input => input.addEventListener("change", () => {
      if (input.checked) rotationSubjects.add(input.value);
      else rotationSubjects.delete(input.value);
    }));
    card.classList.remove("slide-next", "slide-previous");
    if (direction) {
      void card.offsetWidth;
      card.classList.add(direction > 0 ? "slide-next" : "slide-previous");
    }
  };
  dialog.querySelector("[data-previous]").addEventListener("click", () => {
    index = (index + METHODS.length - 1) % METHODS.length;
    renderCard(-1);
  });
  dialog.querySelector("[data-next]").addEventListener("click", () => {
    index = (index + 1) % METHODS.length;
    renderCard(1);
  });
  dialog.querySelector("[data-continue]").addEventListener("click", () => {
    dialog.close();
    openSessionSetup(METHODS[index], defaultSubjectId, suggestedPace, [...rotationSubjects]);
  });
  renderCard();
}

const SESSION_PACES = {
  open: { label: "Pressure-Free · Open-Ended Stopwatch", focus: 0, rest: 0, focusRange: [5, 120], restRange: [3, 60] },
  "10:3": { label: "Gentle Warmup · 10/3", focus: 10, rest: 3, focusRange: [3, 10], restRange: [3, 5] },
  "25:5": { label: "Classic Rhythm · 25/5", focus: 25, rest: 5, focusRange: [5, 25], restRange: [1, 5] },
  "50:10": { label: "Deep Dive · 50/10", focus: 50, rest: 10, focusRange: [5, 50], restRange: [1, 10] }
};

function openSessionSetup(primaryMethod, defaultSubjectId, suggestedPace, rotationSubjects) {
  const selected = new Set([primaryMethod]);
  let pace = SESSION_PACES[suggestedPace] ? suggestedPace : "open";
  let focus = SESSION_PACES[pace].focus;
  let rest = SESSION_PACES[pace].rest;
  let editing = false;
  let editStep = "focus";
  let originalFocus = focus;
  let originalRest = rest;
  const dialog = openDialog("How would you like to study?", `
    <p class="setup-label">Choose another method for this session. (Optional)</p>
    <div class="setup-methods">${METHODS.map(method => `<button type="button" class="setup-method ${method === primaryMethod ? "selected" : ""}" data-method="${escapeHtml(method)}" aria-pressed="${method === primaryMethod}">${escapeHtml(method)}</button>`).join("")}</div>
    <label class="field" for="session-subject">Subject<select id="session-subject">${state.subjects.filter(subject => !subject.archivedYear).map(subject => `<option value="${escapeHtml(subject.id)}" ${defaultSubjectId === subject.id ? "selected" : ""}>${escapeHtml(subject.name)}</option>`).join("") || `<option value="">Add a subject first</option>`}</select></label>
    <fieldset id="setup-rotation" class="rotation-choices hidden"><legend>Subjects to rotate</legend>${state.subjects.filter(subject => !subject.archivedYear).map(subject => `<label><input type="checkbox" value="${escapeHtml(subject.id)}" ${rotationSubjects.includes(subject.id) ? "checked" : ""}> ${escapeHtml(subject.name)}</label>`).join("") || "Add subject books to choose a rotation."}</fieldset>
    <p class="setup-label">Recommended pace (you can change it)</p>
    <div class="pace-panel"><div class="pace-heading"><label for="timer-preset" class="sr-only">Study pace</label><select id="timer-preset">${Object.entries(SESSION_PACES).map(([key, value]) => `<option value="${key}" ${key === pace ? "selected" : ""}>${escapeHtml(value.label)}</option>`).join("")}</select><button type="button" class="text-button" data-edit>Edit</button></div><div id="pace-editor"></div></div>
    <p class="muted" id="pace-note">Editing the open-ended stopwatch changes it to a timed study/break cycle.</p>
    <p class="muted" id="rotation-summary"></p>
    <div class="flex setup-actions"><button type="button" class="button quiet" data-later>Not sure yet</button><button type="button" class="button" data-start>Start studying</button></div>`, "session-setup-dialog");
  const renderEditor = () => {
    const editor = dialog.querySelector("#pace-editor");
    if (!editing) { editor.innerHTML = ""; return; }
    const config = SESSION_PACES[pace];
    const range = editStep === "focus" ? config.focusRange : config.restRange;
    const value = editStep === "focus" ? focus : rest;
    editor.innerHTML = `<label class="pace-slider-label" for="pace-minutes">${editStep === "focus" ? "Study" : "Break"} <output id="pace-value">${value}</output></label><div class="pace-range"><span>${range[0]}</span><span>${range[1]}</span></div><input id="pace-minutes" type="range" min="${range[0]}" max="${range[1]}" value="${value}"><div class="pace-next"><button type="button" class="text-button" data-editor-next>${editStep === "focus" ? "Next" : "Done"}</button></div>`;
    editor.querySelector("#pace-minutes").addEventListener("input", event => {
      const value = Number(event.target.value);
      if (editStep === "focus") focus = value; else rest = value;
      editor.querySelector("#pace-value").textContent = value;
    });
    editor.querySelector("[data-editor-next]").addEventListener("click", () => {
      if (editStep === "focus") editStep = "rest";
      else {
        editing = false;
        dialog.querySelector("#pace-note").textContent = `Custom cycle: ${focus} minutes study / ${rest} minutes break.`;
      }
      renderEditor();
    });
  };
  const updateRotation = () => {
    dialog.querySelector("#setup-rotation").classList.toggle("hidden", !selected.has("Interleaving"));
    dialog.querySelector("#rotation-summary").textContent = selected.has("Interleaving")
      ? "Interleaving rotates your selected subjects each focus period, or every 10 minutes in an open-ended session."
      : "";
  };
  dialog.querySelectorAll("[data-method]").forEach(button => button.addEventListener("click", () => {
    const method = button.dataset.method;
    if (method === primaryMethod) return;
    if (selected.has(method)) selected.delete(method); else selected.add(method);
    button.classList.toggle("selected", selected.has(method));
    button.setAttribute("aria-pressed", String(selected.has(method)));
    updateRotation();
  }));
  dialog.querySelector("#timer-preset").addEventListener("change", event => {
    pace = event.target.value;
    focus = SESSION_PACES[pace].focus;
    rest = SESSION_PACES[pace].rest;
    editing = false;
    dialog.querySelector("#pace-note").textContent = "Editing the open-ended stopwatch changes it to a timed study/break cycle.";
    renderEditor();
  });
  dialog.querySelector("[data-edit]").addEventListener("click", () => {
    if (editing) {
      focus = originalFocus;
      rest = originalRest;
      editing = false;
    } else {
      originalFocus = focus;
      originalRest = rest;
      editing = true;
      if (pace === "open" && !focus) { focus = 120; rest = 30; }
    }
    editStep = "focus";
    renderEditor();
  });
  dialog.querySelector("[data-later]").addEventListener("click", () => dialog.querySelector("[data-start]").click());
  dialog.querySelector("[data-start]").addEventListener("click", () => {
    const subjectId = dialog.querySelector("#session-subject").value;
    if (!subjectId) {
      notify("Add a subject book before starting a study session.");
      dialog.close();
      openSubjectForm();
      return;
    }
    if (editing) {
      notify("Finish editing the study and break times before starting.");
      return;
    }
    const methods = [primaryMethod, ...[...selected].filter(method => method !== primaryMethod)];
    const subjects = selected.has("Interleaving") ? [...dialog.querySelectorAll("#setup-rotation input:checked")].map(input => input.value).filter(id => subjectById(id) && !subjectById(id).archivedYear) : [];
    if (selected.has("Interleaving") && subjects.length < 2) {
      notify("Choose at least two subjects for interleaving in Subjects to rotate.");
      return;
    }
    if (subjects.length && !subjects.includes(subjectId)) {
      notify("Include your chosen subject in the rotation.");
      return;
    }
    if (subjects.length) subjects.unshift(...subjects.splice(subjects.indexOf(subjectId), 1));
    dialog.close();
    startSession(subjectId, primaryMethod, { focus, breakMinutes: rest, methods, rotationSubjects: subjects });
  });
  updateRotation();
}

function openMethodPicker(mode = "signup", defaultSubjectId = "", suggestedPace = "open") {
  if (mode === "session") {
    openSessionMethodCarousel(defaultSubjectId, suggestedPace);
    return;
  }
  const selected = state.selectedMethods;
  const dialog = openDialog("How do you usually like to study?", `
    <p>Choose any methods you enjoy. You can change these preferences anytime.</p>
    <details><summary>Why this works</summary><p class="muted">Retrieval, explanation, spacing, and mixing related topics can help learning. Choose what fits your energy today.</p></details>
    <div class="method-choices">${METHODS.map(method => {
      const [icon, detail] = METHOD_DETAILS[method];
      return `<button class="method-card ${selected.includes(method) ? "selected" : ""}" data-method="${escapeHtml(method)}" aria-pressed="${selected.includes(method)}"><span class="method-icon" aria-hidden="true">${icon}</span><span class="method-name">${escapeHtml(method)}</span><span class="method-detail">${escapeHtml(detail)}</span></button>`;
    }).join("")}</div>
    <div class="flex"><button class="button quiet" data-later>Maybe later</button><button class="button" data-save>Save preferences</button></div>`);
  dialog.querySelectorAll("[data-method]").forEach(button => button.addEventListener("click", () => {
    button.classList.toggle("selected");
    button.setAttribute("aria-pressed", String(button.classList.contains("selected")));
  }));
  dialog.querySelector("[data-later]").addEventListener("click", () => dialog.close());
  dialog.querySelector("[data-save]").addEventListener("click", () => {
    state.selectedMethods = [...dialog.querySelectorAll("[data-method].selected")].map(button => button.dataset.method);
    save();
    dialog.close();
  });
}

function sessionTiming(seconds, timer) {
  if (!timer.focus) return { phase: "focus", cycle: 0, inCycle: seconds, displaySeconds: seconds, focusSeconds: seconds };
  const focusLength = timer.focus * 60;
  const cycleLength = (timer.focus + timer.breakMinutes) * 60;
  const cycle = Math.floor(seconds / cycleLength);
  const inCycle = seconds % cycleLength;
  const phase = inCycle < focusLength ? "focus" : "break";
  return {
    phase, cycle, inCycle,
    displaySeconds: phase === "focus" ? focusLength - inCycle : cycleLength - inCycle,
    focusSeconds: cycle * focusLength + Math.min(inCycle, focusLength)
  };
}

function startSession(subjectId, method, timer) {
  startedAt = Date.now();
  let lastPhase = "focus";
  let lastStretchCycle = -1;
  const methods = timer.methods || [method];
  const rotationSubjects = timer.rotationSubjects || [];
  const breakIdeas = ["Stretch for a while—your body will thank you.", "Take a quick walk.", "Keep reading, if that feels restful.", "How does listening to music sound right now?", "Try a quick writing exercise."];
  const timerDialog = document.createElement("dialog");
  document.body.append(timerDialog);
  const dialog = openDialog("Session 1", `<p class="session-subject"><strong id="session-subject-name">${escapeHtml(subjectById(subjectId)?.name || "Study session")}</strong> · ${escapeHtml(methods.join(" · "))}</p><section id="session-timer-card" class="study-timer-card" data-phase="focus"><div class="study-timer-scene" aria-hidden="true"><div class="alarm-clock"><span></span></div></div><div id="break-excerpt" class="break-paper hidden"></div><div class="study-timer-ledge"></div><div id="session-clock" class="study-timer-clock">00:00</div></section><p id="rotation-topic" class="muted"></p><div class="field"><label for="session-reflection">A note for future you (optional)</label><textarea id="session-reflection" rows="3" placeholder="After today's session, I need to review..."></textarea></div><div class="flex"><button class="button quiet" data-cancel-session>Cancel</button><button class="button" data-end-session>Wrap up &amp; save</button></div>`, "study-timer-dialog", { dialog: timerDialog, modal: false });
  const minimize = document.createElement("button");
  minimize.type = "button";
  minimize.className = "button quiet small timer-minimize";
  minimize.textContent = "−";
  minimize.setAttribute("aria-label", "Minimize timer");
  minimize.addEventListener("click", () => {
    const minimized = dialog.classList.toggle("minimized");
    minimize.textContent = minimized ? "□" : "−";
    minimize.setAttribute("aria-label", minimized ? "Expand timer" : "Minimize timer");
  });
  dialog.querySelector("[data-close-dialog]").before(minimize);
  const updateClock = () => {
    const seconds = Math.floor((Date.now() - startedAt) / 1000);
    const clock = dialog.querySelector("#session-clock");
    const timerCard = dialog.querySelector("#session-timer-card");
    const { displaySeconds, cycle, phase, inCycle } = sessionTiming(seconds, timer);
    if (timer.focus) {
      const focusSeconds = timer.focus * 60;
      if (timer.focus > 60 && phase === "focus" && inCycle >= focusSeconds / 2 && cycle !== lastStretchCycle) {
        lastStretchCycle = cycle;
        notify("Halfway through this focus period. A gentle stretch may feel good.");
      }
      timerCard.dataset.phase = phase;
      dialog.querySelector(".dialog-head h2").textContent = `${phase === "focus" ? "Session" : "Break"} ${cycle + 1}`;
      document.getElementById("excerpt-card").classList.toggle("break-highlight", phase === "break");
      const passage = dialog.querySelector("#break-excerpt");
      passage.classList.toggle("hidden", phase !== "break");
      passage.textContent = phase === "break" ? (cycle % 2 === 0 ? currentExcerpt() : breakIdeas[Math.floor(cycle / 2) % breakIdeas.length]) : "";
      if (phase !== lastPhase) {
        notify(phase === "break" ? "Focus complete—take a gentle break." : "Your break has ended; continue only if it feels right.");
        lastPhase = phase;
      }
    }
    if (clock) clock.textContent = `${String(Math.floor(displaySeconds / 60)).padStart(2, "0")}:${String(displaySeconds % 60).padStart(2, "0")}`;
    if (rotationSubjects.length) {
      const position = timer.focus ? cycle : Math.floor(seconds / 600);
      const current = subjectById(rotationSubjects[position % rotationSubjects.length]);
      const upcoming = subjectById(rotationSubjects[(position + (phase === "break" ? 1 : 0)) % rotationSubjects.length]);
      dialog.querySelector("#session-subject-name").textContent = current?.name || "Subject unavailable";
      dialog.querySelector("#rotation-topic").textContent = `${phase === "break" ? "Next rotation" : "Current rotation"}: ${upcoming?.name || "Subject unavailable"}`;
    }
  };
  updateClock();
  sessionTimer = setInterval(() => {
    updateClock();
  }, 1000);
  const cleanupSession = () => {
    if (dialog.open) return;
    document.getElementById("excerpt-card").classList.remove("break-highlight");
    clearInterval(sessionTimer);
    sessionTimer = null;
    startedAt = null;
    dialog.removeEventListener("close", cleanupSession);
    dialog.remove();
  };
  dialog.addEventListener("close", cleanupSession);
  dialog.querySelector("[data-cancel-session]").addEventListener("click", () => {
    dialog.close();
    cleanupSession();
  });
  dialog.querySelector("[data-end-session]").addEventListener("click", () => {
    document.getElementById("excerpt-card").classList.remove("break-highlight");
    const elapsedSeconds = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
    const { focusSeconds } = sessionTiming(elapsedSeconds, timer);
    const duration = Math.max(1, Math.round(focusSeconds / 60));
    const reflection = dialog.querySelector("#session-reflection").value.trim();
    const subject = subjectById(subjectId);
    const now = new Date();
    const dayKey = todayKey(now);
    state.sessions.push({ subjectId, subjectName: subject?.name || "Study session", method, methods, rotationSubjects, duration, durationText: `${duration} min`, date: now.toLocaleDateString(), dayKey, reflection });
    if (state.sessions.length % 10 === 0) state.pendingRewards = (state.pendingRewards || 0) + 1;
    if (reflection) state.reflections.push({ subject: subject?.name || "Study session", text: reflection, date: now.toLocaleDateString(), dayKey });
    save();
    dialog.close();
    cleanupSession();
    render();
    notify("Study session stamped on your checkout card!");
    if (state.pendingRewards) openRewardPicker();
  });
}

function deleteBook(subjectId) {
  const book = subjectById(subjectId);
  if (!book) { notify("That book is no longer available."); return false; }
  if (!window.confirm(`Permanently delete "${book.name}" and all its notebook pages, notes, quizzes, and recordings? Study history and published community copies will remain. This cannot be undone.`)) return false;
  state.sessions.forEach(session => {
    if (session.subjectId === subjectId && !session.subjectName) session.subjectName = book.name;
  });
  state.subjects = state.subjects.filter(subject => subject.id !== subjectId);
  delete state.notes[subjectId];
  if (state.room?.focusSubjectId === subjectId) state.room.focusSubjectId = "";
  if (activeSubjectId === subjectId) activeSubjectId = null;
  save();
  render();
  notify("Book deleted. Your study history is still here.");
  return true;
}

function openOrganizeShelves(subjectId = null) {
  const shelves = availableShelves();
  const books = state.subjects.filter(subject => !subjectId || subject.id === subjectId);
  if (subjectId && !books.length) { notify("That book is no longer available."); return; }
  const rows = books.map((book, index) => {
    const currentShelf = book.shelf || "Electives";
    const unavailable = !shelves.includes(currentShelf);
    const placeholder = book.archivedYear
      ? `Archived: ${book.archivedYear} (keep archived)`
      : `Current shelf: ${currentShelf} (unavailable)`;
    return `<div><label class="field">${escapeHtml(book.name)}${book.detail ? ` — ${escapeHtml(book.detail)}` : ""} <span class="muted">Book ${index + 1}</span>
      <select name="book-${index}">
        ${book.archivedYear || unavailable ? `<option value="" selected>${escapeHtml(placeholder)}</option>` : ""}
        ${shelves.map(shelf => `<option value="${escapeHtml(shelf)}" ${!book.archivedYear && shelf === currentShelf ? "selected" : ""}>${escapeHtml(shelf)}</option>`).join("")}
      </select>
    </label><button type="button" class="button quiet small" data-delete-book="${index}" aria-label="Delete ${escapeHtml(book.name)}, book ${index + 1}">Delete book</button></div>`;
  }).join("");
  const dialog = openDialog(subjectId ? "Move book to shelf" : "Organize shelves", `<p>Choose a bookshelf for each book. Choosing a shelf for an archived book restores it from the archive. Deleting a book discards any unsaved shelf changes in this dialog.</p>
    ${books.length ? `<form id="organize-shelves-form">${rows}<div class="flex"><button type="button" class="button quiet" data-close-dialog>Cancel</button><button class="button" type="submit">Save changes</button></div></form>` : `<p class="muted">Add a subject book before organizing your shelves.</p><button class="button" data-close-dialog>Done</button>`}`);
  dialog.querySelectorAll("[data-delete-book]").forEach(button => button.addEventListener("click", () => {
    if (deleteBook(books[Number(button.dataset.deleteBook)].id)) dialog.close();
  }));
  dialog.querySelector("#organize-shelves-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const moves = books.map((book, index) => ({ book, shelf: String(data.get(`book-${index}`) || "") }));
    if (moves.some(({ shelf }) => shelf && !availableShelves().includes(shelf))) {
      notify("Choose an available bookshelf.");
      return;
    }
    let changed = false;
    moves.forEach(({ book, shelf }) => {
      if (!shelf || (!book.archivedYear && (book.shelf || "Electives") === shelf)) return;
      book.shelf = shelf;
      delete book.archivedYear;
      changed = true;
    });
    if (changed) save();
    dialog.close();
    if (changed) render();
  });
}

function openSubjectForm(existing = null) {
  if (!availableShelves().length) {
    const dialog = openDialog("Create a shelf first", `<p>Give your first shelf a name before adding a subject book.</p><div class="flex"><button type="button" class="button quiet" data-close-dialog>Cancel</button><button type="button" class="button" data-create-shelf>Create a shelf</button></div>`);
    dialog.querySelector("[data-create-shelf]").addEventListener("click", () => {
      dialog.close();
      openShelfForm(true);
    });
    return;
  }
  const dialog = openDialog(existing ? "Edit subject book" : "Add a subject book", `<form id="subject-form">
    <div class="field"><label for="subject-name">Subject</label><input id="subject-name" name="name" required maxlength="50" value="${escapeHtml(existing?.name || "")}" placeholder="e.g. AP Biology"></div>
    <div class="field"><label for="subject-detail">Shelf label</label><input id="subject-detail" name="detail" maxlength="60" value="${escapeHtml(existing?.detail || "")}" placeholder="e.g. Life & cells"></div>
    <label class="field">Bookshelf<select name="shelf">${availableShelves().map(shelf => `<option ${shelf === (existing?.shelf || "Electives") ? "selected" : ""}>${escapeHtml(shelf)}</option>`).join("")}</select></label>
    ${existing?.archivedYear ? `<label class="field"><span><input type="checkbox" name="restore"> Restore from ${escapeHtml(existing.archivedYear)} archive</span></label>` : ""}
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
    const shelf = data.get("shelf");
    if (!availableShelves().includes(shelf)) {
      notify("Choose an available bookshelf.");
      return;
    }
    if (existing) {
      Object.assign(existing, { name, detail, cover, decor, shelf });
      if (data.has("restore")) delete existing.archivedYear;
    } else state.subjects.push({ id: crypto.randomUUID(), name, detail, cover, decor, shelf });
    save();
    dialog.close();
    render();
  });
}

function openShelfForm(continueToBook = false) {
  const dialog = openDialog("Add a bookshelf", `<form id="shelf-form"><label class="field">Shelf name<input name="name" maxlength="50" required></label><button class="button">Add shelf</button></form>`);
  dialog.querySelector("#shelf-form").addEventListener("submit", event => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name") || "").trim();
    if (!name || availableShelves().some(shelf => shelf.toLowerCase() === name.toLowerCase())) {
      notify("Choose a new shelf name.");
      return;
    }
    state.customShelves = [...(state.customShelves || []), name];
    save(); dialog.close(); render();
    if (continueToBook) openSubjectForm();
  });
}

function openPennantForm() {
  const dialog = openDialog("Pin a college pennant", `<form id="pennant-form">
    <label class="field">School name<input name="name" maxlength="50" required></label>
    <label class="field">Felt color<input type="color" name="background" value="#79564b"></label>
    <label class="field">Text color<input type="color" name="ink" value="#f5e7d0"></label>
    <button class="button">Pin pennant</button></form>`);
  dialog.querySelector("#pennant-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") || "").trim();
    if (!name) { notify("Enter a school name."); return; }
    state.pennants = [...(state.pennants || []), { name, background: safeColor(data.get("background"), "#79564b"), ink: safeColor(data.get("ink"), "#f5e7d0") }];
    save(); dialog.close(); render();
  });
}

function openArchiveForm() {
  const dialog = openDialog("Archive a year", `<p>Move your current books to the archive. Your notes stay intact, and you can restore each book later.</p><form id="archive-form"><label class="field">Year label<input name="year" required maxlength="20" placeholder="e.g. 2026"></label><button class="button">Archive current books</button></form>`);
  dialog.querySelector("#archive-form").addEventListener("submit", event => {
    event.preventDefault();
    const year = String(new FormData(event.currentTarget).get("year") || "").trim();
    if (!year) { notify("Enter a year label."); return; }
    if (!window.confirm("Move all current books to the archive? You can restore them later.")) return;
    state.subjects.filter(subject => !subject.archivedYear).forEach(subject => { subject.archivedYear = year; });
    save(); dialog.close(); render();
  });
}

function openRewardPicker() {
  const index = (state.rewards || []).length % 4;
  const dialog = openDialog("A little milestone", `<p>You earned ten more ink stamps. Choose one decoration to keep—your progress never resets.</p>
    <div class="chips">${[["nook", "Book Nook"], ["ends", "Bookends"], ["trinket", "Desk Trinket"]].map(([type, label]) => `<button class="button secondary" data-reward="${escapeHtml(REWARDS[type][index][0])}">${REWARDS[type][index][1]} ${label}: ${escapeHtml(REWARDS[type][index][0])}</button>`).join("")}</div>`);
  dialog.querySelectorAll("[data-reward]").forEach(button => button.addEventListener("click", () => {
    state.rewards = [...(state.rewards || []), button.dataset.reward];
    state.pendingRewards = Math.max(0, (state.pendingRewards || 1) - 1);
    save(); dialog.close(); render();
    if (state.pendingRewards) openRewardPicker();
  }));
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

function renderPostcardDialog() {
  const cards = [
    ...state.assignments.map(task => ({
      message: task.title,
      details: [`${task.subject} · ${task.due}`, task.detail || "A new class assignment", ""],
      source: task.platform
    }))
  ];
  if (!cards.length) cards.push({ message: "Your desk is quiet for now.", details: ["No new reminders", "Your next study session is waiting", ""], source: "Marginalia" });
  let index = 0;
  const dialog = openDialog("The librarian's desk bell 🔔", `<p class="muted">Flip through your latest reminders like a little stack of mail.</p>
    <div class="postcard-nav"><button class="button secondary" data-prev aria-label="Previous notification">←</button><span id="postcard-count" class="muted"></span><button class="button secondary" data-next aria-label="Next notification">→</button></div>
    <article class="postcard"><div class="postcard-top">POSTCARD <span style="float:right;border:1px dotted;padding:4px;font-size:9px;letter-spacing:1px">STAMP<br>HERE</span></div>
      <div class="postcard-body"><div class="postcard-message" id="postcard-message"></div><div class="postcard-details" id="postcard-details"></div></div>
      <div class="muted" style="margin-top:8px;font:12px Georgia,serif;letter-spacing:2px">FROM: <span id="postcard-source"></span></div></article>
    <div class="flex" style="margin-top:14px"><div><button class="button quiet" data-import-calendar>Import .ics calendar</button><button class="button quiet" data-add-reminder>＋ Add assignment reminder</button></div><button class="button" data-close-dialog>Done</button></div>`);
  const show = () => {
    const card = cards[index];
    dialog.querySelector("#postcard-message").textContent = card.message;
    dialog.querySelector("#postcard-source").textContent = card.source;
    dialog.querySelector("#postcard-count").textContent = `Postcard ${index + 1} of ${cards.length}`;
    dialog.querySelector("#postcard-details").innerHTML = card.details.map(detail => `<div>${escapeHtml(detail)}</div>`).join("");
  };
  dialog.querySelector("[data-prev]").addEventListener("click", () => { index = (index - 1 + cards.length) % cards.length; show(); });
  dialog.querySelector("[data-next]").addEventListener("click", () => { index = (index + 1) % cards.length; show(); });
  dialog.querySelector("[data-import-calendar]").addEventListener("click", () => { dialog.close(); openCalendarImport(); });
  dialog.querySelector("[data-add-reminder]").addEventListener("click", () => openAssignmentForm());
  show();
}

function openAssignmentForm(fromWall = false) {
  const dialog = openDialog("Add an assignment postcard", `<form id="assignment-form">
    <div class="field"><label for="assignment-title">Assignment</label><input id="assignment-title" name="title" required maxlength="100" placeholder="Essay due Friday"></div>
    <div class="field"><label for="assignment-subject">Class or subject</label><input id="assignment-subject" name="subject" required maxlength="50" placeholder="English Literature"></div>
    <div class="field"><label for="assignment-due">Due date</label><input id="assignment-due" name="due" type="date" required></div>
    <div class="flex"><button type="button" class="button quiet" data-close-dialog>Cancel</button><button class="button">Save reminder</button></div></form>`);
  dialog.querySelector("#assignment-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    state.assignments.push({
      title: data.get("title").trim(),
      subject: data.get("subject").trim(),
      due: String(data.get("due")),
      platform: "Personal reminder",
      detail: ""
    });
    save();
    dialog.close();
    if (fromWall) {
      const [year, month] = String(data.get("due")).split("-").map(Number);
      const today = new Date();
      widgetCalendarOffset = (year - today.getFullYear()) * 12 + month - 1 - today.getMonth();
      render();
      notify("Reminder saved to your calendar and desk bell.");
    } else {
      render();
      renderPostcardDialog();
    }
  });
}

function openCalendarImport() {
  const dialog = openDialog("Import calendar reminders", `<p>Choose an exported .ics file. It is read on this device; re-importing updates matching events without removing other reminders.</p><p class="muted">Recurring events are skipped; import individual occurrences instead. Dates are shown in the calendar's original time zone.</p><form id="calendar-form"><label class="field">Calendar file<input name="calendar" type="file" accept=".ics,text/calendar" required></label><button class="button" type="submit">Import reminders</button><p id="calendar-status" role="status" aria-live="polite"></p></form>`);
  dialog.querySelector("#calendar-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.elements.calendar.files[0];
    const status = dialog.querySelector("#calendar-status");
    const userId = activeAuthUser?.id;
    const button = form.querySelector("button");
    if (!file || !/\.ics$/i.test(file.name)) { status.textContent = "Choose an .ics file."; return; }
    if (file.size > 2 * 1024 * 1024) { status.textContent = "Choose a calendar file smaller than 2 MB."; return; }
    button.disabled = true;
    try {
      const { events, skipped } = window.MarginaliaCalendar.parseCalendar(await file.text());
      if (!activeAuthUser || activeAuthUser.id !== userId) return;
      let added = 0, updated = 0;
      const existing = new Map(state.assignments.filter(item => item.sourceId?.startsWith("ics:")).map(item => [item.sourceId, item]));
      for (const item of events) {
        const previous = existing.get(item.sourceId);
        if (previous) { Object.assign(previous, item); updated++; }
        else { state.assignments.push(item); existing.set(item.sourceId, item); added++; }
      }
      if (events.length) {
        save();
        if (activeView === "library" && !activeSubjectId) render();
      }
      document.getElementById("bell-count").textContent = getUnreadCount();
      document.getElementById("bell-count").classList.toggle("hidden", getUnreadCount() < 1);
      status.textContent = `Added ${added}, updated ${updated}, skipped ${skipped}. Recurring, cancelled, incomplete or unsupported events are skipped.`;
    } catch (error) {
      console.error("Could not import the calendar.", error);
      status.textContent = error instanceof Error ? error.message : "Couldn't read that calendar.";
    } finally { button.disabled = false; }
  });
}

function bindPageEvents() {
  const content = document.getElementById("page-content");
  content.querySelector("#profile-form")?.addEventListener("submit", saveProfile);
  content.querySelector("#email-form")?.addEventListener("submit", updateAccountEmail);
  content.querySelector("#password-form")?.addEventListener("submit", updateAccountPassword);
  content.querySelector("#focus-room-form")?.addEventListener("submit", event => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    state.room = {
      ...state.room,
      name: String(formData.get("room-name") || "").trim(),
      focusSubjectId: String(formData.get("focus-subject") || "")
    };
    save();
    render();
    notify(isGuest ? "Your study room is saved in this browser." : "Your study room was saved. Check the sync status for account backup.");
  });
  content.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => {
    const action = button.dataset.action;
    if (action === "start-session") openCheckin("methods");
    if (action === "resolve-sync") openSyncOptions();
    if (action === "share-page") shareCommunityPage();
    if (action === "browse-community") browseCommunityShelf();
    if (action === "start-room-session") {
      const formData = new FormData(content.querySelector("#focus-room-form"));
      const roomName = String(formData.get("room-name") || "").trim();
      const subjectId = String(formData.get("focus-subject") || "");
      state.room = { ...state.room, name: roomName || "My focus nook", focusSubjectId: subjectId };
      save();
      openCheckin("methods", subjectId);
    }
    if (action === "checkout-history") setView("checkout");
    if (action === "add-subject") openSubjectForm();
    if (action === "organize-shelves") openOrganizeShelves();
    if (action === "add-shelf") openShelfForm();
    if (action === "add-pennant") openPennantForm();
    if (action === "archive-year") openArchiveForm();
    if (action === "choose-reward") openRewardPicker();
    if (action === "flip-checkout") {
      const card = button.closest(".checkout");
      const flipped = card.classList.toggle("flipped");
      card.querySelector(".checkout-front").inert = flipped;
      card.querySelector(".checkout-back").inert = !flipped;
      card.querySelector(flipped ? ".checkout-back .flip-control" : ".checkout-front .flip-control").focus();
    }
    if (action === "add-reflection") openReflectionForm();
    if (action === "calendar-previous" || action === "calendar-next") {
      widgetCalendarOffset += action === "calendar-previous" ? -1 : 1;
      render();
      document.querySelector(`[data-action="${action}"]`)?.focus();
    }
    if (action === "wall-add-reminder") openAssignmentForm(true);
    if (action === "wall-photo") {
      const userId = activeAuthUser.id;
      uploadImage(image => {
        if (!activeAuthUser || activeAuthUser.id !== userId) return;
        state.widgetWall = { ...wallSettings(), photo: image };
        save(); render();
      });
    }
    if (action === "wall-remove-photo") { state.widgetWall = { ...wallSettings(), photo: "" }; save(); render(); }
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
    if (action === "page-prev" || action === "page-next" || action === "page-add") {
      saveBookNotes();
      const book = state.notes[activeSubjectId];
      if (action === "page-prev") activePage = Math.max(0, activePage - 1);
      if (action === "page-next") activePage = Math.min((book.pages || []).length, activePage + 1);
      if (action === "page-add") {
        if (!Array.isArray(book.pages)) book.pages = [];
        book.pages.push({ html: "", paper: "line" });
        activePage = book.pages.length;
        save();
      }
      render();
    }
    if (action === "edit-subject") openSubjectForm(subjectById(activeSubjectId));
    if (action === "move-book") { saveBookNotes(); openOrganizeShelves(activeSubjectId); }
    if (action === "delete-book") deleteBook(activeSubjectId);
    if (action === "save-notes") { saveBookNotes(); notify("Notes saved."); }
    if (action === "add-flashcard") { saveBookNotes(); addFlashcard(); }
    if (action === "simplify-notes") makeStudyTool("simplify");
    if (action === "make-quiz") makeStudyTool("quiz");
    if (action === "map-add") { saveBookNotes(); editMapShape(); }
    if (action === "map-connect") { saveBookNotes(); connectMapShapes(); }
    if (action === "notes-class" || action === "notes-recall") {
      saveBookNotes(); noteTab = action === "notes-class" ? "class" : "recall"; compareNotes = false; render();
    }
    if (action === "notes-compare") { saveBookNotes(); compareNotes = !compareNotes; render(); }
    if (action === "blur-highlights") { saveBookNotes(); blurHighlights = !blurHighlights; render(); }
    if (action === "highlight") document.execCommand("hiliteColor", false, "#f6df82");
    if (action === "margin-note" || action === "sticky-note") {
      const text = window.prompt(action === "margin-note" ? "Add a margin note:" : "Add a sticky note:");
      if (text?.trim()) document.execCommand("insertHTML", false, `<aside class="${action === "sticky-note" ? "note" : "muted"}">${escapeHtml(text.trim())}</aside>`);
    }
    if (action === "upload-notes") {
      saveBookNotes();
      const subjectId = activeSubjectId;
      const page = activePage;
      const userId = activeAuthUser.id;
      uploadImage(html => {
        if (!activeAuthUser || activeAuthUser.id !== userId || !subjectById(subjectId)) return;
        const note = getNote(subjectId, page);
        note.html = `${note.html || ""}<p>${html}</p>`;
        save();
        if (activeSubjectId === subjectId && activePage === page) { noteTab = "class"; render(); }
      }, ".txt,.md,text/plain");
    }
    if (action === "record") startRecording();
    if (action === "import-calendar") openCalendarImport();
  }));

  content.querySelectorAll("[data-wall-toggle], [data-wall-move]").forEach(button => button.addEventListener("click", () => {
    const wall = wallSettings();
    const id = button.dataset.wallToggle || button.dataset.wallMove;
    if (button.dataset.wallToggle) {
      wall.hidden = wall.hidden.includes(id) ? wall.hidden.filter(item => item !== id) : [...wall.hidden, id];
    } else {
      const index = wall.order.indexOf(id);
      const destination = index + Number(button.dataset.direction);
      if (index >= 0 && destination >= 0 && destination < wall.order.length) {
        [wall.order[index], wall.order[destination]] = [wall.order[destination], wall.order[index]];
      }
    }
    state.widgetWall = wall;
    save(); render();
    content.querySelector(".widget-editor").open = true;
    const selector = button.dataset.wallToggle ? `[data-wall-toggle="${id}"]` : `[data-wall-move="${id}"][data-direction="${button.dataset.direction}"]`;
    const next = content.querySelector(selector);
    (next?.disabled ? content.querySelector(`[data-wall-move="${id}"]:not(:disabled)`) : next)?.focus();
  }));
  content.querySelector("#widget-frame")?.addEventListener("change", event => {
    state.widgetWall = { ...wallSettings(), frame: event.currentTarget.value };
    save(); render();
    content.querySelector("#widget-frame")?.focus();
  });

  content.querySelectorAll("[data-book]").forEach(book => book.addEventListener("click", () => {
    activeSubjectId = book.dataset.book; activePage = 0; noteTab = "class"; compareNotes = false; blurHighlights = false; render();
  }));
  content.querySelector("#book-editor")?.addEventListener("input", saveBookNotes);
  content.querySelector("#recall-editor")?.addEventListener("input", saveBookNotes);
  content.querySelector("#practice-quiz")?.addEventListener("submit", event => {
    event.preventDefault();
    const note = getNote(activeSubjectId);
    const cache = note.studyCache?.quiz;
    const currentText = new DOMParser().parseFromString(note.html || "", "text/html").body.textContent.trim();
    if (!cache || cache.text !== currentText) { notify("Your notes changed. Make a new quiz first."); return; }
    const answers = new FormData(event.currentTarget);
    cache.result.questions.forEach((question, index) => {
      const answer = String(answers.get(`q${index}`) || "").trim();
      const feedback = event.currentTarget.querySelector(`#quiz-feedback-${index}`);
      feedback.textContent = !answer ? "Give it a try when you're ready." : answer.toLocaleLowerCase() === question.answer.trim().toLocaleLowerCase() ? "That's right!" : `Not quite. The suggested answer is: ${question.answer}`;
    });
  });
  content.querySelectorAll("[data-map-id]").forEach(enableMindMapDrag);
  content.querySelectorAll("[data-map-edit]").forEach(button => button.addEventListener("click", () => { saveBookNotes(); editMapShape(button.dataset.mapEdit); }));
  content.querySelectorAll("[data-review-days]").forEach(button => button.addEventListener("click", () => {
    saveBookNotes();
    const review = new Date();
    review.setDate(review.getDate() + Number(button.dataset.reviewDays));
    const note = getNote(activeSubjectId);
    note.reviewDate = `${review.getFullYear()}-${String(review.getMonth() + 1).padStart(2, "0")}-${String(review.getDate()).padStart(2, "0")}`;
    save(); render();
    notify(`Review suggested for ${note.reviewDate}.`);
  }));
  content.querySelectorAll("[data-format]").forEach(button => button.addEventListener("click", () => {
    document.execCommand(button.dataset.format, false);
  }));
  content.querySelector("[data-paper]")?.addEventListener("change", event => {
    getNote(activeSubjectId).paper = event.target.value;
    save();
    const editor = document.getElementById("book-editor");
    if (editor) editor.className = `paper ${event.target.value === "grid" ? "grid-paper" : event.target.value === "dot" ? "dot-paper" : ""} ${blurHighlights ? "blur-highlights" : ""}`;
  });
  content.querySelectorAll("[data-sound]").forEach(button => button.addEventListener("click", () => {
    if (button.dataset.sound === "stop") stopSound();
    else playAmbientSound(button.dataset.sound);
  }));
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
      session.methods?.length ? session.methods.join(" · ") : session.method || "",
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
    const now = new Date();
    state.reflections.push({ subject: data.get("subject").trim(), text: data.get("text").trim(), date: now.toLocaleDateString(), dayKey: todayKey(now) });
    save(); dialog.close(); render();
  });
}

function saveBookNotes() {
  const editor = document.getElementById("book-editor");
  const recallEditor = document.getElementById("recall-editor");
  if (!activeSubjectId || (!editor && !recallEditor)) return;
  const paper = document.querySelector("[data-paper]")?.value || "line";
  const note = getNote(activeSubjectId);
  if (editor) note.html = sanitizeNotes(editor.innerHTML);
  if (recallEditor) note.recall = recallEditor.value;
  note.paper = paper;
  save();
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
  const subjectId = activeSubjectId;
  const page = activePage;
  const userId = activeAuthUser?.id;
  if (!subjectId || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    notify("Audio recording isn't available in this browser.");
    return;
  }
  try {
    recorderStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    let transcript = "";
    const stream = recorderStream;
    const recorder = new MediaRecorder(stream);
    mediaRecorder = recorder;
    recorder.addEventListener("dataavailable", event => { if (event.data.size) chunks.push(event.data); });
    recorder.addEventListener("stop", () => {
      stream.getTracks().forEach(track => track.stop());
      recorderStream = null;
      mediaRecorder = null;
      const blob = new Blob(chunks, { type: (recorder.mimeType || "audio/webm").split(";")[0] });
      if (blob.size > 2 * 1024 * 1024) {
        notify("Recording is over 2 MB and wasn't saved. Try a shorter explanation.");
        return;
      }
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        if (!activeAuthUser || activeAuthUser.id !== userId || !subjectById(subjectId)) return;
        const note = getNote(subjectId, page);
        note.audio = String(reader.result);
        note.transcript = transcript;
        save();
        if (activeSubjectId === subjectId && activePage === page) render();
        notify("Recording saved in your notebook.");
      });
      reader.addEventListener("error", () => notify("Couldn't save the recording."));
      reader.readAsDataURL(blob);
    });
    recorder.start();
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      speechRecognition = new SpeechRecognition();
      speechRecognition.continuous = true;
      speechRecognition.interimResults = true;
      speechRecognition.addEventListener("result", event => {
        transcript = Array.from(event.results).map(result => result[0].transcript).join(" ").trim();
        const live = document.getElementById("live-transcript");
        if (live) live.textContent = transcript;
      });
      speechRecognition.addEventListener("error", event => {
        console.warn("Transcription unavailable.", event.error);
        notify("Live transcription stopped; your audio can still be saved.");
      });
      speechRecognition.start();
    } else {
      notify("Recording started. Live transcription isn't supported in this browser.");
    }
    const dialog = openDialog("Recording your explanation", `<p>Recording is happening on this device. Stop when you are finished.</p><p id="live-transcript" class="muted" aria-live="polite"></p><div class="flex"><button class="button" data-stop-recording>Stop and save</button></div>`);
    const stop = () => {
      speechRecognition?.stop();
      speechRecognition = null;
      if (recorder.state !== "inactive") recorder.stop();
    };
    const cleanupRecording = () => {
      if (dialog.open) return;
      stop();
      dialog.removeEventListener("close", cleanupRecording);
    };
    dialog.addEventListener("close", cleanupRecording);
    dialog.querySelector("[data-stop-recording]").addEventListener("click", () => {
      stop();
      dialog.removeEventListener("close", cleanupRecording);
      dialog.close();
    });
  } catch (error) {
    console.error("Could not start recording.", error);
    if (mediaRecorder?.state !== "inactive") mediaRecorder?.stop();
    recorderStream?.getTracks().forEach(track => track.stop());
    recorderStream = null;
    notify("Microphone permission was denied or recording could not start.");
  }
}

function setAuthMode(mode) {
  authMode = mode;
  const isSignup = mode === "signup";
  const fields = document.getElementById("signup-fields");
  fields.classList.toggle("hidden", !isSignup);
  document.getElementById("auth-form").classList.toggle("signup-mode", isSignup);
  document.getElementById("student-name").required = isSignup;
  document.getElementById("student-username").required = isSignup;
  document.getElementById("student-password").autocomplete = isSignup ? "new-password" : "current-password";
  document.getElementById("auth-submit").textContent = isSignup ? "Sign up" : "Sign in";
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
      if (name.length < 2 || name.length > 40) {
        showAuthMessage("Choose a display name with 2–40 characters.");
        return;
      }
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
  if (sessionTimer !== null) {
    notify("Wrap up or cancel your study session before signing out.");
    return;
  }
  if (!isGuest) {
    clearTimeout(syncTimer);
    await queueSync();
    const { error } = await authClient.auth.signOut();
    if (error) {
      console.error("Could not sign out.", error);
      notify("Sign out failed. Please try again.");
      return;
    }
  }
  activeAuthUser = null;
  syncEpoch++;
  isGuest = false;
  currentProfile = null;
  state = emptyState();
  activeSubjectId = null;
  document.getElementById("app").classList.add("hidden");
  document.getElementById("auth-screen").classList.remove("hidden");
  document.getElementById("auth-form").reset();
  setAuthMode("signin");
}

function startGuestPreview() {
  syncEpoch++;
  isGuest = true;
  activeAuthUser = { id: "guest" };
  currentProfile = null;
  state = loadState("guest");
  state.user = "Guest";
  document.getElementById("auth-screen").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("user-name").textContent = "Guest";
  document.getElementById("user-username").textContent = "";
  document.getElementById("user-avatar").textContent = "🌷";
  document.getElementById("today-label").textContent = dateLabel();
  document.getElementById("sign-out").textContent = "Exit preview";
  setSyncStatus("Guest preview: your work stays in this browser and does not sync.");
  applyTheme();
  render();
}

async function retryLibrarySync() {
  if (!activeAuthUser || isGuest) return;
  retryPendingProfile();
  if (!syncLoadFailed) {
    const metadata = JSON.parse(localStorage.getItem(`${STORAGE_KEY}:sync:${activeAuthUser.id}`) || "null");
    if (!syncBlocked && metadata?.dirty) queueSync();
    return;
  }
  const userId = activeAuthUser.id;
  const epoch = syncEpoch;
  const generation = syncGeneration;
  const previousRevision = syncRevision;
  const loaded = await loadAccountLibrary(userId, false);
  if (!activeAuthUser || isGuest || activeAuthUser.id !== userId || syncEpoch !== epoch) return;
  if (syncLoadFailed) return;
  if (syncGeneration !== generation) {
    syncBlocked = true;
    syncRevision = previousRevision;
    setSyncStatus("Sync paused: local changes occurred while checking the account copy. Review sync options.");
    return;
  }
  state = loaded;
  state.user = currentProfile.display_name;
  if (!syncBlocked) save();
  applyTheme();
  render();
}

async function initializeAuth() {
  const config = window.MARGINALIA_SUPABASE_CONFIG;
  if (!config?.url || !config?.anonKey || !window.supabase?.createClient) {
    document.getElementById("guest-button").disabled = false;
    if (!config?.url || !config?.anonKey) document.getElementById("auth-setup-hint").classList.remove("hidden");
    showAuthMessage(!config?.url || !config?.anonKey
      ? "Add your Supabase project URL and publishable anon key to auth-config.js to enable sign-in."
      : "The sign-in service couldn't load. Check your connection and try again.");
    return;
  }
  authClient = window.supabase.createClient(config.url, config.anonKey, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  });
  document.getElementById("auth-submit").disabled = false;
  authClient.auth.onAuthStateChange(event => {
    if (event === "SIGNED_OUT" && activeAuthUser && !isGuest) {
      document.querySelector(".study-timer-dialog [data-cancel-session]")?.click();
      activeAuthUser = null;
      syncEpoch++;
      currentProfile = null;
      state = emptyState();
      document.getElementById("app").classList.add("hidden");
      document.getElementById("auth-screen").classList.remove("hidden");
    }
  });
  try {
    const { data, error } = await authClient.auth.getSession();
    if (error) throw error;
    if (data.session && !isGuest) {
      await setAuthenticatedUser(data.session.user, false, false);
    }
  } catch (error) {
    console.error("Could not restore the Supabase session.", error);
    showAuthMessage("Couldn't restore your sign-in session. Please sign in again.");
  } finally {
    document.getElementById("guest-button").disabled = false;
  }
}

document.querySelectorAll("[data-auth-mode]").forEach(button => button.addEventListener("click", () => setAuthMode(button.dataset.authMode)));
document.getElementById("auth-form").addEventListener("submit", submitAuth);
document.getElementById("guest-button").addEventListener("click", startGuestPreview);
document.getElementById("sign-out").addEventListener("click", signOut);
document.getElementById("guide-button").addEventListener("click", openWelcomeTour);
document.getElementById("about-button").addEventListener("click", () => openDialog("About / Why I Built Marginalia", `${renderAboutMission()}<button class="button" data-close-dialog>Back to your library</button>`));
document.getElementById("suggestion-button").addEventListener("click", openSuggestionBox);
document.getElementById("theme-button").addEventListener("click", () => {
  state.theme = state.theme === "dusk" ? "warm" : "dusk";
  applyTheme();
  save();
});
document.getElementById("navigation").addEventListener("click", event => {
  const button = event.target.closest("[data-view]");
  if (button) { event.preventDefault(); setView(button.dataset.view); }
});
document.getElementById("bell-button").addEventListener("click", renderPostcardDialog);
window.addEventListener("online", retryLibrarySync);
document.getElementById("next-excerpt").addEventListener("click", () => { excerptIndex = (excerptIndex + 1) % EXCERPTS.length; showExcerpt(); });
document.getElementById("save-excerpt").addEventListener("click", () => {
  state.boardItems.push({ text: currentExcerpt(), font: "Georgia", x: 8 + Math.random() * 48, y: 8 + Math.random() * 45 });
  save();
  notify("Passage saved to your vision board.");
});
showExcerpt();

setAuthMode("signin");
initializeAuth();
setInterval(checkDailyReminder, 30000);
refreshDailySlips();
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshDailySlips(); });
