# Guía: publicar Safe Bite en la web (dominio propio)

Documento de lo hecho el **21–22 nov 2026** (y actualizado dic 2026): dominio propio, hosting, Supabase Auth, Google Login, QR y cómo volver a publicar.

**Flujo git / prueba / prod:** ver [`WORKFLOW.md`](./WORKFLOW.md) — trabajar en `develop`, prueba en Expo, producción solo con OK explícito.

**Producción actual:** https://safebiteintolerance.com vía **GitHub Pages** (DNS en Cloudflare, sin proxy). Expo = entorno de prueba.

---

## 1. Mapa rápido: qué es cada cosa

| Pieza | URL / dónde | Para qué sirve |
|-------|-------------|----------------|
| **App web (producción)** | https://safebiteintolerance.com | Entrada pública (también QR). |
| **www** | https://www.safebiteintolerance.com | Misma app; Custom Domain en Cloudflare. |
| **Workers.dev (preview CF)** | https://safebite.solobatida.workers.dev | URL técnica del Worker `safebite` en Cloudflare. |
| **Expo Hosting (sigue activa)** | https://solobatida-safebite.expo.app | Deploy EAS / pruebas; **no** es el dominio propio. |
| **Dominio comprado** | Squarespace Domains | Registro del nombre `safebiteintolerance.com`. |
| **DNS + hosting web** | Cloudflare | Nameservers, SSL, Worker que sirve `dist/`. |
| **Auth + DB** | Supabase | Login email/Google, perfiles, ingredientes. |
| **OAuth Google** | Google Cloud Console | Client ID/secret que usa el provider Google de Supabase. |
| **Código / builds Expo** | https://expo.dev | Proyecto, env vars EAS, workflows. |
| **QR del dominio** | [`docs/assets/safebite-web-qr.png`](./assets/safebite-web-qr.png) | Carteles / WhatsApp → dominio propio. |

---

## 2. Enlaces de paneles (los que usamos hoy)

### Dominio y DNS

| Servicio | Link | Uso hoy |
|----------|------|---------|
| **Squarespace Domains** | https://account.squarespace.com/domains (o Domains en tu cuenta Squarespace) | Dominio **registrado** aquí. Cambiar **nameservers** a los de Cloudflare y **desactivar DNSSEC** (si DNSSEC queda activo, Cloudflare no puede activar la zona). |
| **Cloudflare Dashboard** | https://dash.cloudflare.com | Zona del dominio, Workers, Custom Domains, SSL, tokens API. |
| Docs Cloudflare Workers Assets | https://developers.cloudflare.com/workers/static-assets/ | Cómo se sirven SPAs desde un Worker. |
| Docs Custom Domains (Workers) | https://developers.cloudflare.com/workers/configuration/routing/custom-domains/ | Apex + www → Worker (recomendado frente a “Routes” en este proyecto). |
| Docs Direct Upload (API) | https://developers.cloudflare.com/workers/static-assets/direct-upload/ | Subir `dist/` sin Wrangler (lo usamos vía MCP). |

### App / hosting / auth

| Servicio | Link | Uso hoy |
|----------|------|---------|
| **Expo** (proyecto) | https://expo.dev/accounts/solobatida/projects/safebite | Hosting Expo, GitHub, env vars. Custom domain en Expo pedía plan de pago → **no** lo usamos para el dominio propio. |
| Docs Expo Hosting | https://docs.expo.dev/eas/hosting/introduction/ | Referencia; producción pública va por Cloudflare. |
| **Supabase Dashboard** | https://supabase.com/dashboard | Proyecto Safe Bite (`yzuifneoymnrtrbawnwm`). |
| Auth URL config (Supabase) | Dashboard → **Authentication** → **URL Configuration** | Site URL + Redirect URLs del dominio. |
| Providers (Supabase) | Dashboard → **Authentication** → **Providers** | Email + Google. |
| **Google Cloud Console** | https://console.cloud.google.com/ | OAuth client; orígenes JS y redirect URIs. |
| Open Food Facts (API productos) | https://world.openfoodfacts.org/ | Datos de productos (no es hosting). |

### Tiendas (otro día; checklist aparte)

| Servicio | Link |
|----------|------|
| Google Play Console | https://play.google.com/console/ |
| Apple Developer | https://developer.apple.com/ |
| Guía stores | [`PUBLISH.md`](./PUBLISH.md) |

### Bookmarks del navegador (lo que necesitas a mano)

Para el día a día de la **web**, estos bookmarks cubren lo esencial. Conviene tener **dos** de Cloudflare (app en vivo + panel) y **añadir Google Cloud** (OAuth).

| Bookmark (nombre sugerido) | Debe apuntar a… | Notas |
|----------------------------|-----------------|-------|
| `@solobatida` — Expo | https://expo.dev/accounts/solobatida/projects/safebite | Proyecto, env vars EAS, hosting Expo. |
| Expo dev (app Expo) | https://solobatida-safebite.expo.app | Preview / hosting Expo (no es el dominio propio). |
| Cloudflare — ver la app | https://safebiteintolerance.com | Producción pública (+ QR). |
| Cloudflare — panel | https://dash.cloudflare.com | Workers, DNS, Custom Domains, SSL, API tokens. |
| Squarespace Domains — registro dominio | https://account.squarespace.com/domains | Renovación, nameservers, DNSSEC. |
| db — Supabase | https://supabase.com/dashboard | Auth URLs, providers, DB, usuarios. |
| Google Cloud — OAuth | https://console.cloud.google.com/ | Client OAuth de Google Login (**imprescindible**; a menudo falta en la barra de favoritos). |

**Más adelante (tiendas, no hace falta para la web):**

| Bookmark | Link |
|----------|------|
| Google Play Console | https://play.google.com/console/ |
| Apple Developer | https://developer.apple.com/ |

Resumen: con Expo + Cloudflare (app + panel) + Squarespace + Supabase + Google Cloud estás cubierto para dominio, hosting, auth y deploys.

---

## 3. Arquitectura final (cómo queda publicado)

```
Usuario / QR
    │
    ▼
https://safebiteintolerance.com   (y www)
    │  DNS: nameservers Cloudflare
    │  Custom Domains → Worker "safebite"
    ▼
Cloudflare Worker "safebite"
    │  worker.js → env.ASSETS.fetch(request)
    │  assets = carpeta dist/ (export Expo web)
    ▼
SPA Safe Bite (JS en el navegador)
    │
    ├── Supabase Auth (email + Google)
    ├── Supabase DB (perfiles, avoid list, …)
    └── Open Food Facts (escaneo / búsqueda)
```

**Importante:** el dominio **no** apunta a Expo Hosting. Expo sigue vivo en `*.expo.app` para desarrollo/EAS; la web “oficial” es Cloudflare.

Archivos clave en el repo:

| Archivo | Rol |
|---------|-----|
| `wrangler.toml` | Nombre Worker, `dist/`, SPA handling. |
| `worker.js` | Worker mínimo que sirve assets. |
| `dist/` | Salida de `npx expo export --platform web` (no olvidar `.env` / keys al exportar). |
| `app/_layout.tsx` | En web, la UI pinta **sin bloquear** en `getSession` (evita pantalla en blanco / spinner infinito). |

---

## 4. Cronología: qué hicimos y qué funcionó

### 4.1 Dominio (Squarespace → Cloudflare)

1. Dominio comprado/registrado en **Squarespace**: `safebiteintolerance.com`.
2. En Cloudflare se añadió la **zona** del dominio.
3. En Squarespace se cambiaron los **nameservers** a los que da Cloudflare.
4. Se **desactivó DNSSEC** en Squarespace (si no, la zona Cloudflare se queda *Pending* / falla).
5. Zona Cloudflare pasó a **Active**. SSL del dominio → **Active**.

### 4.2 Por qué no Expo Custom Domain

- En Expo Hosting, custom domain pedía plan **Starter+**.
- Decisión: servir la export web (`dist/`) en **Cloudflare Workers** (assets + Worker), gratis/adecuado para SPA.

### 4.3 Worker + dominio

1. Export web → `dist/`.
2. Deploy del Worker **`safebite`** con assets SPA (`not_found_handling = single-page-application`).
3. Conectar dominio con **Custom Domains** del Worker:
   - `safebiteintolerance.com`
   - `www.safebiteintolerance.com`
4. Cloudflare crea/gestiona los registros necesarios (p. ej. AAAA `100::` en hosts gestionados por Workers).

**Lo que NO funcionó bien:**

- Mezclar **Custom Domains + Routes `/*`** a la vez.
- Worker sin `worker.js` / binding `ASSETS` + `env.ASSETS.fetch`.
- Redeploy a medias o `dist/` viejo (sin keys Supabase / sin UI nueva).
- **No es el API token** el que “sirve” la web: el token solo autentica `wrangler deploy`. Si la web cuelga, mirar Domains/Routes/`dist`, no el token.

**Solución que funcionó (21–22 nov):** **Custom Domains** en apex + www → Worker `safebite`, con `worker.js` + assets SPA. En `wrangler.toml`:

```toml
[[routes]]
pattern = "safebiteintolerance.com"
custom_domain = true

[[routes]]
pattern = "www.safebiteintolerance.com"
custom_domain = true
```

(Custom Domains crean `AAAA 100::` gestionados; no añadir Routes `/*` encima.)

### 4.4 Pantalla que “cargaba infinito”

Síntomas: Expo (`*.expo.app`) OK; dominio Cloudflare en blanco / spinner.

Causas que vimos / corregimos:

1. Build en CF **sin** `EXPO_PUBLIC_SUPABASE_*` → auth/Google rotos (“already registered” / no Google).
2. Boot de la app en web **esperando** `getSession` antes de pintar → cuelga si la red/auth falla o tarda.
3. Problemas de routing (Custom Domains vs Routes) en algún momento.

Fix de código: en web, pintar UI al instante e hidratar sesión en segundo plano (`app/_layout.tsx`).

### 4.5 Supabase + Google (URLs)

En Supabase → **Authentication** → **URL Configuration** (mantener también las de Expo):

- **Site URL:** `https://safebiteintolerance.com`
- **Redirect URLs** (añadir, no borrar las de Expo):
  - `https://safebiteintolerance.com/**`
  - `https://safebiteintolerance.com/auth/callback`
  - `https://safebiteintolerance.com/auth/reset`
  - `https://www.safebiteintolerance.com/**`
  - `https://www.safebiteintolerance.com/auth/callback`
  - (seguir con) `https://solobatida-safebite.expo.app` y su `/auth/callback`
  - schemes app: `safebite://auth/callback`, localhost si desarrollas

En **Google Cloud Console** (cliente OAuth web):

- Orígenes JS autorizados: dominio propio + Expo + localhost según uses.
- Redirect URIs: los de callback de Supabase / dominio.

Detalle histórico también en [`../supabase/SETUP.md`](../supabase/SETUP.md).

### 4.6 QR

```bash
npx qrcode -o docs/assets/safebite-web-qr.png -w 512 'https://safebiteintolerance.com'
npx qrcode -o docs/assets/safebite-web-qr.svg 'https://safebiteintolerance.com'
```

Archivos: [`docs/assets/safebite-web-qr.png`](./assets/safebite-web-qr.png), [`.svg`](./assets/safebite-web-qr.svg).

### 4.7 Tokens Wrangler / API (lección del día)

- Un **User API Token** de Cloudflare con “Specific Workers” vacío → Wrangler ve `scripts: []` / *No access to the specified service*.
- Hace falta algo como **Account** (Include All) + permiso **Workers Scripts Edit** con **All Workers** (no lista vacía de workers concretos).
- **No pegar tokens en el chat**; si se filtran, **revocarlos** en el dashboard.
- **MCP Cloudflare** (Cursor) puede desplegar el Worker **sin** crear ese token (OAuth de MCP ≠ token de Wrangler).
- Crear tokens *desde* MCP requiere permiso OAuth `account-api-tokens.write` (pendiente de reconectar MCP mañana si se quiere).

**Decisión actual:** la web funciona desplegada por MCP; el token Wrangler se puede crear **mañana** solo por comodidad de `npx wrangler deploy` local.

### 4.8 Deploy que sí funcionó (via Cloudflare MCP)

Sin token Wrangler:

1. Export local `dist/` con keys de Supabase en el entorno al exportar.
2. Crear **assets upload session** (manifest con hash SHA-256 truncado a 32 hex).
3. Subir buckets de assets a la API de Workers Assets (JWT de sesión).
4. `PUT` del script `safebite` con `worker.js` + completion JWT + binding `ASSETS` + config SPA.
5. Custom Domains ya existentes siguen apuntando al Worker.

Resultado: versión en producción con mensaje tipo `MCP deploy: Expo dist + ASSETS SPA fix`.

---

## 5. Guía paso a paso: volver a publicar (cuando cambies código)

### A) Preparar el build web

```bash
cd /Users/718575/Projects/app/safebite

# Asegura .env local con:
# EXPO_PUBLIC_SUPABASE_URL=https://yzuifneoymnrtrbawnwm.supabase.co
# EXPO_PUBLIC_SUPABASE_ANON_KEY=...

npx expo export --platform web
```

Comprueba que en `dist/` el JS grande contiene la URL de Supabase:

```bash
rg -o "https://[a-z0-9]+\.supabase\.co" dist/_expo/static/js/web/*.js | head
```

### B) Opción 1 — Deploy con el agente (MCP Cloudflare)

1. Cursor con MCP **user-cloudflare** autenticado.
2. Pedir: “despliega safebite a producción” (mismo flujo assets session + PUT Worker).
3. Verificar https://safebiteintolerance.com (hard refresh / ventana privada).

### C) Opción 2 — Deploy con Wrangler (cuando tengamos token)

1. Crear token en https://dash.cloudflare.com/profile/api-tokens  
   - Plantilla Edit Cloudflare Workers **o** custom:  
     - Account → Workers Scripts → Edit  
     - **All Workers** (no “Specific” vacío)  
     - Account Resources / Zone Resources según pida el asistente (Include All si puedes).
2. En la máquina (nunca en git / chat):

```bash
export CLOUDFLARE_API_TOKEN="…"   # o wrangler login / .env local ignorado por git
npx wrangler deploy
```

3. Confirmar Custom Domains siguen en el Worker `safebite`.

> Nota: `wrangler.toml` tiene bloques `[[routes]]`. En producción **estable** usamos **Custom Domains**. Si un deploy con Routes vuelve a romper el sitio, quita/comenta los `[[routes]]`, redespliega y reasegura Custom Domains en el dashboard.

### D) Checklist post-deploy (2 minutos)

- [ ] https://safebiteintolerance.com abre la welcome (logo / botones), no spinner eterno
- [ ] Login email OK
- [ ] Login Google OK (vuelve a `/auth/callback` y entra)
- [ ] https://www.safebiteintolerance.com igual
- [ ] (Opcional) https://safebite.solobatida.workers.dev responde

---

## 6. Checklist de configuración “una sola vez” (referencia)

### Squarespace

- [x] Dominio `safebiteintolerance.com` registrado
- [x] Nameservers → Cloudflare
- [x] DNSSEC desactivado (mientras CF gestiona DNS)

### Cloudflare

- [x] Zona Active
- [x] Worker `safebite` con assets + `worker.js`
- [x] Custom Domains: apex + www
- [x] SSL Active
- [ ] (Opcional mañana) API token Wrangler con All Workers

### Supabase

- [x] Site URL = dominio propio
- [x] Redirect URLs dominio + Expo + app scheme
- [x] Provider Google habilitado

### Google Cloud

- [x] OAuth client configurado para esos orígenes / redirects

### Repo

- [x] `worker.js` + `wrangler.toml`
- [x] Boot web no bloqueante
- [x] QR en `docs/assets/`
- [ ] Commit/push de estos cambios cuando quieras (no se hizo commit automático)

---

## 7. Problemas frecuentes (y qué hacer)

| Síntoma | Qué mirar |
|---------|-----------|
| Zona Cloudflare *Pending* | Nameservers Squarespace + **DNSSEC off** |
| Dominio carga, Expo no / al revés | Son hosts distintos; mirar el que estás abriendo |
| Spinner infinito en dominio | Build sin Supabase keys; o `_layout` bloqueando; o Custom Domains rotos |
| Google no vuelve / “already registered” raro | Redirect URLs + export con anon key; Site URL |
| Wrangler: *No access* / workers `[]` | Token con **All Workers**, no Specific vacío |
| Routes vs Custom Domains | Preferir **Custom Domains**; si Routes rompe, quitar Routes y restaurar CD |
| Token pegado en chat | Revocar al momento en Cloudflare |

---

## 8. Cuentas / IDs útiles (no secretos)

| Concepto | Valor |
|----------|--------|
| Dominio | `safebiteintolerance.com` |
| Registrador | Squarespace Domains |
| DNS / CDN / Worker | Cloudflare |
| Worker name | `safebite` |
| Cuenta Expo | `solobatida` |
| Proyecto Expo | `safebite` |
| URL Expo web | https://solobatida-safebite.expo.app |
| URL CF workers.dev | https://safebite.solobatida.workers.dev |
| Supabase project ref | `yzuifneoymnrtrbawnwm` |
| Supabase URL | https://yzuifneoymnrtrbawnwm.supabase.co |

Las **keys** (anon, service role, API tokens) solo en `.env` local / EAS secrets / Cloudflare tokens — **nunca** en este markdown.

---

## 9. Relación con otras guías del repo

| Doc | Contenido |
|-----|-----------|
| **Esta guía** | Web + dominio + Cloudflare + lo de hoy |
| [`PUBLISH.md`](./PUBLISH.md) | Play Store / App Store / EAS / privacidad |
| [`STORE_LISTING.md`](./STORE_LISTING.md) | Textos y capturas de tienda |
| [`../supabase/SETUP.md`](../supabase/SETUP.md) | Setup Supabase, Google, redirects |

---

## 10. Pendiente para mañana (acordado)

1. Reconectar MCP Cloudflare con permiso `account-api-tokens.write` **o** crear a mano un token Wrangler (All Workers).
2. Guardar el token solo en entorno local / secret manager.
3. Probar `npx wrangler deploy` de punta a punta.
4. (Opcional) Commit de `worker.js`, `wrangler.toml`, `_layout`, docs y assets QR.
