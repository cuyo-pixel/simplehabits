import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { detectLang, applyTranslations, setLang, t } from "./i18n.js";

const { createClient } = window.supabase;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const authView = document.querySelector("#authView");
const appView = document.querySelector("#appView");
const authForm = document.querySelector("#authForm");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const signupBtn = document.querySelector("#signupBtn");
const logoutBtn = document.querySelector("#logoutBtn");
const authMsg = document.querySelector("#authMsg");
const appMsg = document.querySelector("#appMsg");
const habitForm = document.querySelector("#habitForm");
const habitName = document.querySelector("#habitName");
const habitColor = document.querySelector("#habitColor");
const habitsEl = document.querySelector("#habits");
const habitTemplate = document.querySelector("#habitTemplate");
const themeToggle = document.querySelector("#themeToggle");
const langToggle = document.querySelector("#langToggle");

const YEAR = new Date().getFullYear();
const YEAR_START = `${YEAR}-01-01`;
const YEAR_END = `${YEAR}-12-31`;

let session = null;
let habits = [];
let entries = new Map();
let lang = detectLang();
const CONFIG_MISSING =
  SUPABASE_URL.includes("YOUR-PROJECT") || SUPABASE_ANON_KEY.includes("YOUR-ANON");
let configWarningShown = false;

function showStatus(el, message, error = false) {
  el.textContent = message || "";
  el.classList.toggle("error", Boolean(error));
}

function isoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function entryKey(habitId, date) {
  return `${habitId}|${date}`;
}

function syncLanguage() {
  applyTranslations(lang);
  langToggle.textContent = lang.toUpperCase();
  if (configWarningShown && !session) showStatus(authMsg, t(lang, "sh.configMissing"), true);
  if (session) renderHabits();
}

langToggle.addEventListener("click", () => {
  lang = lang === "en" ? "es" : "en";
  setLang(lang);
  syncLanguage();
});

function renderSession(nextSession) {
  session = nextSession;
  const authenticated = Boolean(session);
  authView.hidden = authenticated;
  appView.hidden = !authenticated;
  logoutBtn.hidden = !authenticated;
  if (authenticated) {
    loadHabits();
  } else {
    habits = [];
    entries = new Map();
    habitsEl.replaceChildren();
  }
}

async function signIn() {
  showStatus(authMsg, t(lang, "sh.signingIn"));
  const { error } = await supabase.auth.signInWithPassword({
    email: emailInput.value.trim(),
    password: passwordInput.value,
  });
  if (error) showStatus(authMsg, error.message, true);
  else showStatus(authMsg, "");
}

async function signUp() {
  showStatus(authMsg, t(lang, "sh.creating"));
  const { error } = await supabase.auth.signUp({
    email: emailInput.value.trim(),
    password: passwordInput.value,
  });
  if (error) showStatus(authMsg, error.message, true);
  else showStatus(authMsg, t(lang, "sh.created"));
}

async function loadHabits() {
  showStatus(appMsg, t(lang, "sh.loading"));
  const { data: habitRows, error: habitError } = await supabase
    .from("habits")
    .select("id,name,color,created_at")
    .order("created_at", { ascending: false });

  if (habitError) {
    showStatus(appMsg, habitError.message, true);
    return;
  }

  const { data: entryRows, error: entryError } = await supabase
    .from("entries")
    .select("habit_id,date,value")
    .gte("date", YEAR_START)
    .lte("date", YEAR_END);

  if (entryError) {
    showStatus(appMsg, entryError.message, true);
    return;
  }

  habits = habitRows || [];
  entries = new Map();
  for (const entry of entryRows || []) {
    entries.set(entryKey(entry.habit_id, entry.date), Number(entry.value));
  }

  renderHabits();
  showStatus(
    appMsg,
    habits.length === 1
      ? t(lang, "sh.countOne", { e: entries.size, year: YEAR })
      : t(lang, "sh.count", { n: habits.length, e: entries.size, year: YEAR })
  );
}

function renderHabits() {
  habitsEl.replaceChildren();

  for (const habit of habits) {
    const node = habitTemplate.content.cloneNode(true);
    const article = node.querySelector(".habit");
    article.dataset.habitId = habit.id;
    node.querySelector(".habit-dot").style.background = habit.color;
    node.querySelector(".habit-name").textContent = habit.name;

    const deleteBtn = node.querySelector(".habit-delete");
    deleteBtn.textContent = t(lang, "sh.delete");
    deleteBtn.title = t(lang, "sh.deleteTitle");

    const grid = node.querySelector(".year-grid");
    grid.setAttribute("aria-label", t(lang, "sh.gridLabel"));
    buildGrid(grid, habit);

    deleteBtn.addEventListener("click", async () => {
      if (!confirm(t(lang, "sh.confirmDelete", { name: habit.name }))) return;
      const { error } = await supabase.from("habits").delete().eq("id", habit.id);
      if (error) {
        showStatus(appMsg, error.message, true);
        return;
      }
      await loadHabits();
    });

    habitsEl.appendChild(node);
  }
}

function buildGrid(grid, habit) {
  grid.replaceChildren();

  const first = new Date(YEAR, 0, 1);
  const offset = (first.getDay() + 6) % 7;
  for (let i = 0; i < offset; i += 1) {
    const blank = document.createElement("span");
    blank.className = "cell blank";
    grid.appendChild(blank);
  }

  const cursor = new Date(YEAR, 0, 1);
  while (cursor.getFullYear() === YEAR) {
    const date = isoDate(cursor);
    const value = entries.get(entryKey(habit.id, date)) || 0;
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    cell.dataset.date = date;
    cell.dataset.v = String(value);
    cell.title =
      value === 0
        ? `${date} · ${t(lang, "sh.noEntry")}`
        : `${date} · ${t(lang, "sh.level", { v: value })}`;
    cell.addEventListener("click", () => cycleEntry(habit.id, date, value, cell));
    grid.appendChild(cell);
    cursor.setDate(cursor.getDate() + 1);
  }
}

async function cycleEntry(habitId, date, current, cell) {
  const next = (current + 1) % 5;
  cell.dataset.v = String(next);

  if (next === 0) {
    const { error } = await supabase
      .from("entries")
      .delete()
      .eq("habit_id", habitId)
      .eq("date", date);
    if (error) {
      cell.dataset.v = String(current);
      showStatus(appMsg, error.message, true);
      return;
    }
    entries.delete(entryKey(habitId, date));
    return;
  }

  const { error } = await supabase.from("entries").upsert(
    { user_id: session.user.id, habit_id: habitId, date, value: next },
    { onConflict: "user_id,habit_id,date" }
  );

  if (error) {
    cell.dataset.v = String(current);
    showStatus(appMsg, error.message, true);
    return;
  }

  entries.set(entryKey(habitId, date), next);
}

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  signIn();
});

signupBtn.addEventListener("click", signUp);

logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
  showStatus(authMsg, "");
});

habitForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = habitName.value.trim();
  if (!name) return;
  const { error } = await supabase.from("habits").insert({
    user_id: session.user.id,
    name,
    color: habitColor.value,
  });
  if (error) {
    showStatus(appMsg, error.message, true);
    return;
  }
  habitName.value = "";
  await loadHabits();
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === "amoled" ? "amoled" : "paper";
  localStorage.setItem("simplehabits-theme", theme);
}

themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "amoled" ? "paper" : "amoled";
  applyTheme(next);
});

syncLanguage();
applyTheme(localStorage.getItem("simplehabits-theme") || "amoled");

if (CONFIG_MISSING) {
  configWarningShown = true;
  showStatus(authMsg, t(lang, "sh.configMissing"), true);
}

supabase.auth.getSession().then(({ data }) => renderSession(data.session));
supabase.auth.onAuthStateChange((_event, nextSession) => renderSession(nextSession));
