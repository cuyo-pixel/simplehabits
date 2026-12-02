# SimpleHabits

Static habit tracker. Supabase handles auth and Postgres; there is no backend.

## Setup

1. Create a Supabase project and run `supabase/schema.sql`.
2. Enable Email auth. Disable email confirmation for private use.
3. Set the project URL and anon key in `public/config.js`.
4. Sign up in the app.
5. Optional import of the old SQLite data:

```sh
npm install
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... IMPORT_EMAIL=... npm run import
```

The service role key stays local. It never reaches the browser or the repo. The import is idempotent: habits carry a `source_id`, so a re-run updates instead of duplicating.

## Deploy

Publish `public/` on GitHub Pages or Netlify. The included workflow deploys `public/` to Pages; `netlify.toml` sets the same folder and security headers. No build step.

## Security

Only the anon key is shipped. RLS limits every row to `auth.uid()`, and a composite foreign key prevents entries from pointing at another user's habit. `data/` is ignored by git. Netlify sends `X-Frame-Options` and `frame-ancestors`; GitHub Pages cannot set headers.

## Languages

English by default; Spanish when the browser language starts with `es`. The `EN`/`ES` button stores the choice in `localStorage`.

## License

AGPL-3.0

---

## Español

Seguimiento de hábitos estático. Supabase aporta autenticación y Postgres; no hay backend.

### Puesta en marcha

1. Crea un proyecto en Supabase y ejecuta `supabase/schema.sql`.
2. Activa Email. Para uso privado, desactiva la confirmación por correo.
3. Pon la URL y la anon key en `public/config.js`.
4. Regístrate en la app.
5. Importación opcional de los datos del SQLite antiguo:

```sh
npm install
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... IMPORT_EMAIL=... npm run import
```

La service role key se queda en local. Nunca llega al navegador ni al repositorio. La importación es idempotente: los hábitos llevan `source_id`, así que repetirla actualiza en lugar de duplicar.

### Despliegue

Publica `public/` en GitHub Pages o Netlify. El workflow incluido despliega `public/` en Pages; `netlify.toml` apunta a la misma carpeta y añade cabeceras de seguridad. No hay build.

### Seguridad

Solo se publica la anon key. RLS limita cada fila a `auth.uid()`, y una clave foránea compuesta impide que un registro apunte al hábito de otro usuario. `data/` está ignorado por git. Netlify envía `X-Frame-Options` y `frame-ancestors`; GitHub Pages no permite cabeceras.

### Idiomas

Inglés por defecto; español si el navegador empieza por `es`. El botón `EN`/`ES` guarda la elección.

### Licencia

AGPL-3.0.
