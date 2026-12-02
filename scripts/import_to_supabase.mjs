import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.IMPORT_EMAIL;

if (!url || !serviceKey || !email) {
  console.error("Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or IMPORT_EMAIL.");
  process.exit(1);
}

const host = new URL(url).hostname;
if (!host.endsWith(".supabase.co") && process.env.ALLOW_CUSTOM_URL !== "1") {
  console.error(`Refusing ${host}. Set ALLOW_CUSTOM_URL=1 for a self-hosted instance.`);
  process.exit(1);
}

console.log(`Target: ${host}`);

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const payload = JSON.parse(readFileSync(new URL("../data/export.json", import.meta.url)));

async function findUser(address) {
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const user = data.users.find((item) => item.email?.toLowerCase() === address.toLowerCase());
    if (user) return user;
    if (data.users.length < 1000) return null;
  }
}

function iso(value) {
  if (!value) return undefined;
  const text = String(value);
  return new Date(text.includes("T") ? text : `${text.replace(" ", "T")}Z`).toISOString();
}

const user = await findUser(email);
if (!user) {
  console.error(`No user found for ${email}. Sign up in the app first.`);
  process.exit(1);
}

const habitRows = payload.habits.map((habit) => ({
  user_id: user.id,
  source_id: String(habit.id),
  name: habit.name,
  color: /^#[0-9a-f]{6}$/i.test(habit.color) ? habit.color : "#f5c518",
  created_at: iso(habit.created_at),
}));

const { data: savedHabits, error: habitError } = await admin
  .from("habits")
  .upsert(habitRows, { onConflict: "user_id,source_id" })
  .select("id,source_id");

if (habitError) throw habitError;

const idMap = new Map(savedHabits.map((habit) => [Number(habit.source_id), habit.id]));

const rows = payload.entries
  .filter((entry) => idMap.has(entry.habit_id) && entry.value >= 1 && entry.value <= 4)
  .map((entry) => ({
    user_id: user.id,
    habit_id: idMap.get(entry.habit_id),
    date: entry.date,
    value: entry.value,
    updated_at: iso(entry.updated_at),
  }));

for (let i = 0; i < rows.length; i += 500) {
  const { error } = await admin
    .from("entries")
    .upsert(rows.slice(i, i + 500), { onConflict: "user_id,habit_id,date" });
  if (error) throw error;
}

console.log(`Imported ${idMap.size} habits and ${rows.length} entries for ${email}.`);
