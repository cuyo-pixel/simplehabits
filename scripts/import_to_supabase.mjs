import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.IMPORT_EMAIL;

if (!url || !serviceKey || !email) {
  console.error("Missing SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or IMPORT_EMAIL.");
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const payload = JSON.parse(readFileSync(new URL("../data/export.json", import.meta.url)));

const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (listError) throw listError;

const user = list.users.find((item) => item.email?.toLowerCase() === email.toLowerCase());
if (!user) {
  console.error(`No user found for ${email}. Sign up in the app first.`);
  process.exit(1);
}

const idMap = new Map();

for (const habit of payload.habits) {
  const { data, error } = await admin
    .from("habits")
    .insert({
      user_id: user.id,
      name: habit.name,
      color: habit.color,
      created_at: habit.created_at,
    })
    .select("id")
    .single();

  if (error) throw error;
  idMap.set(habit.id, data.id);
}

const rows = payload.entries
  .filter((entry) => idMap.has(entry.habit_id))
  .map((entry) => ({
    user_id: user.id,
    habit_id: idMap.get(entry.habit_id),
    date: entry.date,
    value: entry.value,
    updated_at: entry.updated_at,
  }));

for (let i = 0; i < rows.length; i += 500) {
  const { error } = await admin
    .from("entries")
    .upsert(rows.slice(i, i + 500), { onConflict: "user_id,habit_id,date" });
  if (error) throw error;
}

console.log(`Imported ${idMap.size} habits and ${rows.length} entries for ${email}.`);
