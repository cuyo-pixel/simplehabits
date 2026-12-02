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

const DEFAULT_COLOR = "#f5c518";
const PAGE_SIZE = 1000;
const CONFIG_MISSING =
  SUPABASE_URL.includes("YOUR-PROJECT") || SUPABASE_ANON_KEY.includes("YOUR-ANON");

let session = null;
let loadedUserId = null;
let habits = [];
let entries = new Map();
let year = new Date().getFullYear();
let lang = detectLang();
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

function validColor(value) {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : DEFAULT_COLOR;
}

function reportDbError(error) {
  console.error(error);
  showStatus(appMsg, t(lang, "sh.dbError"), true);
}

function reportAuthError(error) {
  console.error(error);
  const message = String(error?.message || "");
  let key = "sh.authError";
  if (/invalid login credentials/i.test(message)) key = "sh.invalidCredentials";
  else if (/already registered|already exists/i.test(message)) key = "sh.userExists";
  else if (/email not confirmed/i.test(message)) key = "sh.emailNotConfirmed";
  showStatus(authMsg, t(lang, key), true);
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

  if (!authenticated) {
    loadedUserId = null;
    habits = [];
    entries = new Map();
    habitsEl.replaceChildren();
    showStatus(appMsg, "");
    return;
  }

  const userId = session.user.id;
  if (userId !== loadedUserId) {
    loadedUserId = userId;
    loadHabits();
  }
}

async function signIn() {
  showStatus(authMsg, t(lang, "sh.signingIn"));
  const { error } = await supabase.auth.signInWithPassword({
    email: emailInput.value.trim(),
    password: passwordInput.value,
  });
  if (error) reportAuthError(error);
  else showStatus(authMsg, "");
}

async function signUp() {
  showStatus(authMsg, t(lang, "sh.creating"));
  const { error } = await supabase.auth.signUp({
    email: emailInput.value.trim(),
    password: passwordInput.value,
  });
  if (error) reportAuthError(error);
  else showStatus(authMsg, t(lang, "sh.created"));
}

async function fetchEntries(userId) {
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("entries")
      .select("habit_id,date,value")
      .eq("user_id", userId)
      .gte("date", `${year}-01-01`)
      .lte("date", `${year}-12-31`)
      .order("date", { ascending: true })
      .order("habit_id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < PAGE_SIZE) break;
  }
  return rows;
}

async function loadHabits() {
  if (!session) return;
  const userId = session.user.id;
  year = new Date().getFullYear();
  showStatus(appMsg, t(lang, "sh.loading"));

  const { data: habitRows, error: habitError } = await supabase
    .from("habits")
    .select("id,name,color,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (session?.user?.id !== userId) return;
  if (habitError) {
    reportDbError(habitError);
    return;
  }

  let entryRows;
  try {
    entryRows = await fetchEntries(userId);
  } catch (error) {
    if (session?.user?.id === userId) reportDbError(error);
    return;
  }

  if (session?.user?.id !== userId) return;

  habits = habitRows || [];
  entries = new Map();
  for (const entry of entryRows) {
    entries.set(entryKey(entry.habit_id, entry.date), Number(entry.value));
  }

  renderHabits();
  showStatus(
    appMsg,
    habits.length === 1
      ? t(lang, "sh.countOne", { e: entries.size, year })
      : t(lang, "sh.count", { n: habits.length, e: entries.size, year })
  );
}

function renderHabits() {
  habitsEl.replaceChildren();

  for (const habit of habits) {
    const node = habitTemplate.content.cloneNode(true);
    const article = node.querySelector(".habit");
    article.dataset.habitId = habit.id;
    node.querySelector(".habit-dot").style.background = validColor(habit.color);
    node.querySelector(".habit-name").textContent = habit.name;

    const deleteBtn = node.querySelector(".habit-delete");
    deleteBtn.textContent = t(lang, "sh.delete");
    deleteBtn.title = t(lang, "sh.deleteTitle");

    const grid = node.querySelector(".year-grid");
    grid.setAttribute("aria-label", t(lang, "sh.gridLabel"));
    buildGrid(grid, habit);

    deleteBtn.addEventListener("click", async () => {
      if (!session) return;
      if (!confirm(t(lang, "sh.confirmDelete", { name: habit.name }))) return;
      const { error } = await supabase
        .from("habits")
        .delete()
        .eq("user_id", session.user.id)
        .eq("id", habit.id);
      if (error) {
        reportDbError(error);
        return;
      }
      await loadHabits();
    });

    habitsEl.appendChild(node);
  }
}

function updateCellTitle(cell, date, value) {
  cell.title = value === 0
    ? `${date} · ${t(lang, "sh.noEntry")}`
    : `${date} · ${t(lang, "sh.level", { v: value })}`;
}

function buildGrid(grid, habit) {
  grid.replaceChildren();

  const first = new Date(year, 0, 1);
  const offset = (first.getDay() + 6) % 7;
  for (let i = 0; i < offset; i += 1) {
    const blank = document.createElement("span");
    blank.className = "cell blank";
    grid.appendChild(blank);
  }

  const cursor = new Date(year, 0, 1);
  while (cursor.getFullYear() === year) {
    const date = isoDate(cursor);
    const value = entries.get(entryKey(habit.id, date)) || 0;
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    cell.dataset.date = date;
    cell.dataset.v = String(value);
    updateCellTitle(cell, date, value);
    cell.addEventListener("click", () => cycleEntry(habit.id, date, cell));
    grid.appendChild(cell);
    cursor.setDate(cursor.getDate() + 1);
  }
}

async function cycleEntry(habitId, date, cell) {
  if (!session) return;
  const userId = session.user.id;
  const current = Number(cell.dataset.v) || 0;
  const next = (current + 1) % 5;
  cell.dataset.v = String(next);
  cell.disabled = true;

  try {
    if (next === 0) {
      const { error } = await supabase
        .from("entries")
        .delete()
        .eq("user_id", userId)
        .eq("habit_id", habitId)
        .eq("date", date);
      if (error) {
        cell.dataset.v = String(current);
        reportDbError(error);
        return;
      }
      entries.delete(entryKey(habitId, date));
    } else {
      const { error } = await supabase.from("entries").upsert(
        { user_id: userId, habit_id: habitId, date, value: next },
        { onConflict: "user_id,habit_id,date" }
      );
      if (error) {
        cell.dataset.v = String(current);
        reportDbError(error);
        return;
      }
      entries.set(entryKey(habitId, date), next);
    }
    updateCellTitle(cell, date, next);
  } finally {
    cell.disabled = false;
  }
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
  if (!session) return;
  const name = habitName.value.trim();
  if (!name) return;

  const { error } = await supabase.from("habits").insert({
    user_id: session.user.id,
    name,
    color: validColor(habitColor.value),
  });
  if (error) {
    reportDbError(error);
    return;
  }
  habitName.value = "";
  await loadHabits();
});

function applyTheme(theme) {
  const next = theme === "paper" ? "paper" : "amoled";
  document.documentElement.dataset.theme = next;
  themeToggle.textContent = next;
  localStorage.setItem("simplehabits-theme", next);
}

themeToggle.addEventListener("click", () => {
  applyTheme(document.documentElement.dataset.theme === "amoled" ? "paper" : "amoled");
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && session && new Date().getFullYear() !== year) loadHabits();
});

syncLanguage();
applyTheme(localStorage.getItem("simplehabits-theme") || "amoled");

if (CONFIG_MISSING) {
  configWarningShown = true;
  showStatus(authMsg, t(lang, "sh.configMissing"), true);
} else {
  supabase.auth.onAuthStateChange((event, nextSession) => {
    if (event === "TOKEN_REFRESHED" || event === "USER_UPDATED") return;
    setTimeout(() => renderSession(nextSession), 0);
  });
}
