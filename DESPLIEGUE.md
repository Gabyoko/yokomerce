# Despliegue de Yokomerce

Guía paso a paso para poner la app en internet. Se puede hacer sin dominio propio: al inicio se usan las
direcciones gratis de Vercel y Render, y el dominio se agrega después.

| Parte | Dónde | Costo para empezar |
| --- | --- | --- |
| Front (Next.js) | Vercel | Gratis |
| Back (FastAPI) | Render, con el `backend/Dockerfile` | Gratis (se duerme) o Starter US$ 7/mes |
| Base de datos | Supabase (el mismo proyecto del login) | Gratis |
| Fotos | Supabase Storage, bucket `imagenes` | Gratis |
| Login | Supabase Auth (ya configurado) | Gratis |

**Antes de empezar:** haz commit y push de todo a GitHub. Vercel y Render despliegan desde tu repositorio.

> **Las claves secretas** (contraseña de la base y `sb_secret_...`) se pegan directo en Render.
> Nunca van en el código, en GitHub ni en un chat.

---

## 1. Base de datos de producción (Supabase)

1. En Supabase, arriba, toca **Connect**.
2. Elige **Session pooler** (funciona con Render; la conexión "Direct" usa IPv6 y Render no la soporta).
3. Copia la dirección. Se ve así:
   `postgresql://postgres.jpxrfreyzcniazspsjxh:[YOUR-PASSWORD]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`
4. Arma tu `DATABASE_URL` cambiando dos cosas:
   - el inicio `postgresql://` por `postgresql+psycopg://`
   - `[YOUR-PASSWORD]` por la contraseña de la base que guardaste al crear el proyecto.
     Si no la recuerdas: **Project Settings → Database → Reset database password**.
     Si tiene símbolos como `@`, `#`, `/` o `%`, mejor genera otra solo con letras y números.
5. Guárdala en un lugar seguro: la usarás en el paso 2.

No hace falta crear tablas: el back las crea solo al arrancar (migraciones) y les activa RLS, para que la
API pública de Supabase no pueda leerlas.

## 2. Back en Render

> **Sobre la velocidad:** tu base de Supabase está en São Paulo y Render no tiene servidores en Sudamérica
> (el más cercano está en EE. UU.). Funciona bien, pero cada página tarda alrededor de 1 segundo más, porque
> el back consulta la base varias veces por pedido. Para empezar está bien. Si luego quieres más velocidad,
> el mismo `Dockerfile` sirve en **Fly.io** (tiene región São Paulo, `gru`, desde ~US$ 3–5/mes) o en
> **Google Cloud Run** (región `southamerica-east1`). En ese caso, pon también el front en São Paulo:
> **Vercel → Settings → Functions → Function Region → São Paulo (gru1)**.

1. Entra a **render.com** con tu cuenta de GitHub.
2. **New → Web Service** y elige tu repositorio.
3. Llena:
   - **Name:** `yokomerce-api` (será parte de la dirección: `https://yokomerce-api.onrender.com`)
   - **Region:** la más cercana disponible (por ejemplo, Virginia / US East)
   - **Root Directory:** `backend`
   - **Runtime / Language:** `Docker` (usa el `backend/Dockerfile`)
   - **Instance type:** `Free` para probar. El gratis se duerme a los 15 minutos sin uso y tarda ~1 minuto
     en despertar; para negocios reales usa `Starter`.
4. En **Advanced → Health Check Path** pon `/health`.
5. En **Environment Variables** agrega (botón **Add Environment Variable**):

   | Variable | Valor |
   | --- | --- |
   | `APP_ENV` | `production` |
   | `DATABASE_URL` | La del paso 1 (`postgresql+psycopg://...`) |
   | `CORS_ORIGINS` | Por ahora `https://yokomerce.vercel.app` (la corriges en el paso 4) |
   | `AUTH_JWKS_URL` | `https://jpxrfreyzcniazspsjxh.supabase.co/auth/v1/.well-known/jwks.json` |
   | `AUTH_ISSUER` | `https://jpxrfreyzcniazspsjxh.supabase.co/auth/v1` |
   | `PUBLIC_BASE_URL` | `https://yokomerce-api.onrender.com` (la dirección que te dé Render) |
   | `STORAGE_BACKEND` | `supabase` |
   | `SUPABASE_URL` | `https://jpxrfreyzcniazspsjxh.supabase.co` |
   | `SUPABASE_SERVICE_KEY` | Tu clave `sb_secret_...` (la misma de tu `backend/.env`) |
   | `SUPABASE_BUCKET` | `imagenes` |
   | `TRUSTED_PROXY_HOPS` | `1` |
   | `PLANS_ENFORCED` | `false` (beta: todos son Pro) |

   **No agregues** `AUTH_DEV_SECRET`: en producción el back no arranca si existe.
6. **Create Web Service**. Espera a que diga **Live** (unos minutos).
7. Prueba: abre `https://yokomerce-api.onrender.com/health`. Debe decir `"status":"ok"` y `"database":"ok"`.

## 3. Front en Vercel

1. Entra a **vercel.com** con tu cuenta de GitHub.
2. **Add New → Project** e importa tu repositorio.
3. **Root Directory:** `frontend`. El framework (Next.js) lo detecta solo.
4. En **Environment Variables** agrega:

   | Variable | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_API_URL` | `https://yokomerce-api.onrender.com` (la de Render, sin `/` al final) |
   | `NEXT_PUBLIC_SITE_URL` | `https://yokomerce.vercel.app` (la que te dé Vercel; si no la sabes aún, pon esta y la corriges después) |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://jpxrfreyzcniazspsjxh.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Tu clave `sb_publishable_...` |
   | `NEXT_PUBLIC_PLANS_ENFORCED` | `false` |
   | `NEXT_PUBLIC_SUPPORT_WHATSAPP` | Opcional: tu WhatsApp (9 dígitos) para que te pidan el Pro |

   `E2E_OWNER_PASSWORD` **no** va: es solo para las pruebas en tu compu.
5. **Deploy**. Al terminar, Vercel te da la dirección (por ejemplo `https://yokomerce.vercel.app`).
6. Si la dirección no es la que pusiste en `NEXT_PUBLIC_SITE_URL`: corrígela en
   **Settings → Environment Variables** y haz **Deployments → … → Redeploy**
   (las variables `NEXT_PUBLIC_` se graban al construir).

## 4. Conectar las piezas

1. **Render:** en `CORS_ORIGINS` pon la dirección exacta de Vercel (`https://...vercel.app`, sin `/` al final).
   Render se vuelve a desplegar solo.
2. **Supabase → Authentication → URL Configuration:**
   - **Site URL:** la dirección de Vercel.
   - **Redirect URLs → Add URL:** `https://TU-DIRECCION.vercel.app/auth/confirm` y también
     `http://localhost:3000/auth/confirm` (para seguir probando en tu compu).

## 5. Probar en producción

1. Abre tu dirección de Vercel: se ve la landing.
2. **Registro:** crea una cuenta y tu tienda en `/registro`. Llegas al panel.
3. **Producto con foto:** crea uno con foto. Debe verse en el panel y en tu tienda.
   (La foto queda en Supabase → Storage → `imagenes`.)
4. **Compra:** abre tu tienda en una ventana de incógnito o en tu celular, haz un pedido y toca el botón de
   WhatsApp.
5. **Panel:** el pedido aparece; confírmalo, prepáralo y entrégalo.
6. **Cerrar sesión y volver a entrar.**

Si algo falla:
- **Render → Logs**: errores del back (por ejemplo, `DATABASE_URL` mal escrita).
- **Vercel → Deployments → Logs**: errores del front.
- En el navegador, **F12 → Console**: si dice `CORS`, revisa `CORS_ORIGINS` en Render.

## 6. Después (cuando tengas dominio)

1. **Dominio:** cómpralo (por ejemplo `yokomerce.pe`) y agrégalo en **Vercel → Settings → Domains**.
   Luego actualiza `NEXT_PUBLIC_SITE_URL` (Vercel, y redeploy), `CORS_ORIGINS` (Render) y la Site URL y
   Redirect URLs de Supabase.
2. **Correos (Resend):** verifica el dominio en Resend y conéctalo en
   **Supabase → Authentication → Emails → SMTP Settings** (host `smtp.resend.com`, puerto `465`,
   usuario `resend`, contraseña tu clave `re_...`). Sube el límite en **Rate Limits**.
3. **Plantillas de correo** (Authentication → Emails), para que los links funcionen en cualquier celular:
   - Reset Password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/nueva-clave`
   - Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/registro`
4. Con el correo funcionando, enciende **Confirm email**.

## Activar el Pro de una tienda (cobro manual)

Durante la beta no hace falta (`PLANS_ENFORCED=false`). Cuando cobres, desde tu compu, apuntando a la base
de producción (sin guardar la clave en ningún archivo):

```
cd backend
$env:DATABASE_URL="postgresql+psycopg://..."   # PowerShell; la de producción
python -m uv run python set_plan.py nombre-de-la-tienda pro --dias 30
```
