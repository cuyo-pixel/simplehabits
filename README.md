# SimpleHabits

Static habit tracker. Supabase handles auth and Postgres; there is no backend.

## How to use

1. Open the site and sign in with the account created in Supabase.
2. Add a habit with a name and a color.
3. Click a day cell to cycle through `1 → 2 → 3 → 4 → clear`. Each click saves immediately.
4. Use `AMOLED` / `paper` for the theme and `EN` / `ES` for the language.
5. Press `delete` on a habit to remove it and its entries.

The grid shows the current year. Values are stored per day and per habit.

## Supabase setup

1. Create a project at supabase.com.
2. Open the SQL editor and run `supabase/schema.sql`.
3. In Authentication → Providers → Email, enable Email. For private use, disable email confirmation.
4. In Project Settings → API, copy the Project URL and the `anon` public key into `public/config.js`.
5. In Authentication → Users, add the user. The login accepts a username; without `@`, the app maps it to `<username>@simplehabits.local`. Create the Supabase user with that email.

The app has no public sign-up. Disable “Allow new users to sign up” in Authentication → Sign In / Providers if the project is public.

Never put the `service_role` key in `public/config.js` or anywhere in the repository.

## Import old data

The import reads `data/export.json` and needs the `service_role` key locally:

```sh
npm install
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... IMPORT_EMAIL=... npm run import
```

The key stays in the shell. It is never shipped to the browser. The import is idempotent: habits carry a `source_id`, so a re-run updates instead of duplicating.

## Deploy

Publish `public/` on GitHub Pages or Netlify. The included workflow deploys `public/` to Pages; `netlify.toml` sets the same folder and security headers. No build step.

## Security

Only the `anon` key is shipped. RLS limits every row to `auth.uid()`, and a composite foreign key prevents entries from pointing at another user's habit. `data/` is ignored by git. Netlify sends `X-Frame-Options` and `frame-ancestors`; GitHub Pages cannot set headers.

## Languages

English by default; Spanish when the browser language starts with `es`. The `EN`/`ES` button stores the choice in `localStorage`.

## License

AGPL-3.0

---

## Español

Seguimiento de hábitos estático. Supabase aporta autenticación y Postgres; no hay backend.

### Cómo se usa

1. Abre la web e inicia sesión con la cuenta creada en Supabase.
2. Añade un hábito con nombre y color.
3. Pulsa una celda del día para recorrer `1 → 2 → 3 → 4 → borrar`. Cada clic se guarda al momento.
4. Usa `AMOLED` / `paper` para el tema y `EN` / `ES` para el idioma.
5. Pulsa `eliminar` en un hábito para borrarlo junto con sus entradas.

La rejilla muestra el año actual. Los valores se guardan por día y por hábito.

### Configurar Supabase

1. Crea un proyecto en supabase.com.
2. Abre el editor SQL y ejecuta `supabase/schema.sql`.
3. En Authentication → Providers → Email, activa Email. Para uso privado, desactiva la confirmación por correo.
4. En Project Settings → API, copia la Project URL y la `anon` public key en `public/config.js`.
5. En Authentication → Users, añade el usuario. El acceso acepta un usuario; sin `@`, la app lo convierte en `<usuario>@simplehabits.local`. Crea el usuario de Supabase con ese correo.

La app no tiene registro público. Desactiva “Allow new users to sign up” en Authentication → Sign In / Providers si el proyecto es público.

Nunca pongas la clave `service_role` en `public/config.js` ni en el repositorio.

### Importar datos antiguos

La importación lee `data/export.json` y necesita la clave `service_role` en local:

```sh
npm install
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... IMPORT_EMAIL=... npm run import
```

La clave se queda en la shell y nunca llega al navegador. La importación es idempotente: los hábitos llevan `source_id`, así que repetirla actualiza en lugar de duplicar.

### Despliegue

Publica `public/` en GitHub Pages o Netlify. El workflow incluido despliega `public/` en Pages; `netlify.toml` apunta a la misma carpeta y añade cabeceras de seguridad. No hay build.

### Seguridad

Solo se publica la `anon` key. RLS limita cada fila a `auth.uid()`, y una clave foránea compuesta impide que un registro apunte al hábito de otro usuario. `data/` está ignorado por git. Netlify envía `X-Frame-Options` y `frame-ancestors`; GitHub Pages no permite cabeceras.

### Idiomas

Inglés por defecto; español si el navegador empieza por `es`. El botón `EN`/`ES` guarda la elección.

### Licencia

AGPL-3.0.
