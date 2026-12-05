const DICT = {
  en: {
    "sh.logout": "sign out",
    "sh.access": "access",
    "sh.title": "habit tracker",
    "sh.subtitle": "One account, your data. No frills.",
    "sh.user": "user",
    "sh.password": "password",
    "sh.signin": "sign in",
    "sh.adminAccount": "Accounts are created by the administrator.",
    "sh.panel": "panel",
    "sh.habits": "habits",
    "sh.newHabit": "new habit",
    "sh.add": "add",
    "sh.delete": "delete",
    "sh.deleteTitle": "Delete habit",
    "sh.gridLabel": "Yearly log",
    "sh.gridLabelMonth": "Monthly log",
    "sh.viewYear": "year",
    "sh.viewMonth": "month",
    "sh.viewTitle": "Show the whole year or only this month",
    "sh.themeTitle": "Change theme",
    "sh.legend0": "no entry",
    "sh.legend1": "low",
    "sh.legend2": "medium",
    "sh.legend3": "high",
    "sh.legend4": "full",
    "sh.loading": "loading...",
    "sh.count": "{n} habits · {e} entries in {year}",
    "sh.countOne": "1 habit · {e} entries in {year}",
    "sh.signingIn": "signing in...",
    "sh.configMissing": "config.js has no Supabase credentials.",
    "sh.confirmDelete": "Delete \"{name}\" and all its entries?",
    "sh.noEntry": "no entry",
    "sh.level": "level {v}",
    "sh.dbError": "could not reach the database",
    "sh.authError": "could not sign in",
    "sh.invalidCredentials": "wrong user or password",
    "sh.userExists": "that account already exists",
    "sh.emailNotConfirmed": "confirm your email first"
  },
  es: {
    "sh.logout": "salir",
    "sh.access": "acceso",
    "sh.title": "registro de hábitos",
    "sh.subtitle": "Una cuenta, tus datos. Sin adornos.",
    "sh.user": "usuario",
    "sh.password": "contraseña",
    "sh.signin": "entrar",
    "sh.adminAccount": "Las cuentas las crea el administrador.",
    "sh.panel": "panel",
    "sh.habits": "hábitos",
    "sh.newHabit": "nuevo hábito",
    "sh.add": "añadir",
    "sh.delete": "eliminar",
    "sh.deleteTitle": "Eliminar hábito",
    "sh.gridLabel": "Registro anual",
    "sh.gridLabelMonth": "Registro mensual",
    "sh.viewYear": "año",
    "sh.viewMonth": "mes",
    "sh.viewTitle": "Ver el año completo o solo este mes",
    "sh.themeTitle": "Cambiar tema",
    "sh.legend0": "sin registro",
    "sh.legend1": "bajo",
    "sh.legend2": "medio",
    "sh.legend3": "alto",
    "sh.legend4": "pleno",
    "sh.loading": "cargando...",
    "sh.count": "{n} hábitos · {e} registros en {year}",
    "sh.countOne": "1 hábito · {e} registros en {year}",
    "sh.signingIn": "entrando...",
    "sh.configMissing": "config.js sin credenciales de Supabase.",
    "sh.confirmDelete": "¿Eliminar \"{name}\" y todos sus registros?",
    "sh.noEntry": "sin registro",
    "sh.level": "nivel {v}",
    "sh.dbError": "no se pudo conectar con la base de datos",
    "sh.authError": "no se pudo iniciar sesión",
    "sh.invalidCredentials": "usuario o contraseña incorrectos",
    "sh.userExists": "esa cuenta ya existe",
    "sh.emailNotConfirmed": "confirma tu correo primero"
  }
};

export function detectLang() {
  const saved = localStorage.getItem("lang");
  if (saved === "en" || saved === "es") return saved;
  return (navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en";
}

export function t(lang, key, vars = {}) {
  let value = DICT[lang]?.[key] ?? DICT.en[key] ?? key;
  for (const [name, replacement] of Object.entries(vars)) {
    value = value.replaceAll(`{${name}}`, String(replacement));
  }
  return value;
}

export function applyTranslations(lang) {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-i18n]")) {
    el.textContent = t(lang, el.dataset.i18n);
  }
  for (const el of document.querySelectorAll("[data-i18n-placeholder]")) {
    el.placeholder = t(lang, el.dataset.i18nPlaceholder);
  }
  for (const el of document.querySelectorAll("[data-i18n-title]")) {
    el.title = t(lang, el.dataset.i18nTitle);
  }
}

export function setLang(lang) {
  localStorage.setItem("lang", lang);
}
