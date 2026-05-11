# 🦊 PhotoFinder V2 — Frontend

The React 19 single-page app for **Enterprise Lens / PhotoFinder V2**. This is the user-facing layer — the bit you see at [photofinderv2.vercel.app](https://photofinderv2.vercel.app). It talks to the FastAPI inference backend hosted on Hugging Face Spaces and uses Supabase for auth and per-user key storage.

> Source of truth for this folder lives on **GitLab**. Production deployments are pushed to **Vercel** automatically on every commit to `main`.

For project-wide context (architecture, AI pipeline, author info), see the [parent README](../readme.md).

---

## 🚀 Live Deployment

| | |
|---|---|
| Production URL | [photofinderv2.vercel.app](https://photofinderv2.vercel.app) |
| Hosting | Vercel (auto-deploy from GitLab `main`) |
| Backend it talks to | [adarshdrc-visual-search-api.hf.space](https://adarshdrc-visual-search-api.hf.space) |

---

## 🧑‍💻 Local Development

### Prerequisites
- **Node 18+** (Node 20 LTS recommended)
- An npm-flavoured package manager (`npm`, `pnpm`, or `yarn`)
- A **Supabase** project (free tier is fine) with Google OAuth enabled

### Install & Run

```bash
cd frontend
npm install
cp .env.local.example .env.local   # then fill it in (see below)
npm run dev                        # → http://localhost:5173
```

### Environment variables

Create a `.env.local` file in `frontend/`:

```env
# Supabase — get from https://supabase.com/dashboard → Project Settings → API
VITE_SUPABASE_URL=https://xxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...

# Optional — point at a local backend instead of the deployed one
# Defaults to https://adarshdrc-visual-search-api.hf.space
VITE_API_BASE_URL=http://localhost:7860
```

> The Pinecone / Cloudinary keys are **not** env vars — users supply their own through the UI. They get encrypted and saved to `user_settings` in Supabase.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server with HMR on port 5173 |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint over the whole `src/` tree |

---

## 🏗 How It's Built

- **React 19** with hooks-only components (no class components anywhere). The whole app is one tab-switching state machine in [`src/App.jsx`](src/App.jsx).
- **Vite 7** — fast HMR, ES modules, no Webpack overhead. Build output goes to `dist/`.
- **Vanilla CSS** — no Tailwind, no styled-components. Theming is handled with CSS custom properties (`data-theme="dark|light"` on `<html>`). Per-feature stylesheets live next to their components (e.g. `Search.css`, `PeopleView.css`).
- **Supabase JS SDK** with **PKCE flow** — see [`src/supabaseClient.js`](src/supabaseClient.js). PKCE prevents the double `SIGNED_IN` event you get with implicit flow in SPAs.
- **No Redux / Zustand** — global state is split across two React Contexts (`GlobalDBContext` for encrypted key storage, `ToastContext` for notifications) plus prop drilling for the rest. Keeps the bundle tiny.

---

## 📂 Folder Structure

```
src/
├── App.jsx                  # Top-level component, tab router, auth subscription
├── App.css                  # 1300+ lines of theme tokens + global styles
├── main.jsx                 # ReactDOM.createRoot + StrictMode
├── supabaseClient.js        # PKCE Supabase client
├── index.css                # Reset + base styles
│
├── components/
│   ├── home/                # Landing page hero + feature cards
│   ├── search/              # Drop-image search UI + multi-angle face search
│   ├── upload/              # Drag-drop / Drive picker / category picker
│   ├── people/              # HDBSCAN cluster gallery — "album per person"
│   ├── explorer/            # Cloudinary folder browser, lightbox, infinite scroll
│   ├── settings/            # Profile, API keys, danger zone (reset / delete account)
│   ├── admin/               # Admin-only system dashboard
│   ├── blog/                # In-app engineering blog (data in components/blog/data/)
│   ├── docs/                # In-app docs page
│   ├── modals/              # LoginModal, OnboardingModal
│   ├── layouts/             # Navbar, AppShell
│   └── common/              # Lightbox, Toast, MuteButton, MobileDrawer
│
├── context/
│   ├── GlobalDBContext.jsx  # Loads + decrypts per-user Pinecone/Cloudinary keys
│   └── ToastContext.js      # Global toast queue
│
├── hooks/
│   ├── useDrivePicker.js    # Google Drive Picker integration
│   ├── useLogger.js         # Pipes frontend events → POST /api/log on the backend
│   ├── useTheme.js          # Reads/writes localStorage theme
│   ├── useSound.js          # SFX hooks (login chime, click, toggle)
│   └── useReveal.js         # IntersectionObserver scroll-reveal
│
├── utils/
│   ├── api.js               # Thin fetch wrappers for every backend endpoint
│   ├── constants.js         # API_BASE_URL + blog data + feature flags
│   ├── soundEngine.js       # WebAudio sound engine (shared singleton)
│   ├── sound.js             # Pre-baked sound assets
│   └── helpers.js           # Misc utilities (formatters, classnames, etc.)
│
└── assets/                  # Static images / icons
```

---

## 🔐 Auth & State Flow

1. User lands on `/` → `App.jsx` calls `supabase.auth.getSession()`.
2. If no session, the **OnboardingModal** stays hidden and the Home page renders with a "Sign In" CTA.
3. User clicks **Sign In** → `LoginModal` triggers `supabase.auth.signInWithOAuth({ provider: 'google' })` (PKCE).
4. After redirect, Supabase parses the URL fragment automatically and fires `SIGNED_IN`.
5. `GlobalDBContext` loads the user's encrypted Pinecone/Cloudinary keys from the `user_settings` table.
6. If keys are missing → **OnboardingModal** prompts the user to enter and verify them.
7. Verification calls `POST /api/verify-keys` on the backend, which pings Cloudinary and creates Pinecone indexes if needed.
8. Once `hasPersonalKeys === true`, all tabs (Search, Upload, People, Explorer) become available.

---

## 🌐 API Integration

All backend calls live in [`src/utils/api.js`](src/utils/api.js). The base URL is read from `VITE_API_BASE_URL` and falls back to the deployed HF Spaces URL.

Key endpoints we hit:

| Endpoint | When |
|---|---|
| `POST /api/verify-keys` | Onboarding + Settings save |
| `POST /api/categories` | Listing Cloudinary folders for the upload picker |
| `POST /api/upload` | Each file in an upload batch |
| `POST /api/search` | Standard "drop one image" search |
| `POST /api/search-by-face` | Multi-angle face search (front/left/right) |
| `POST /api/people` | People View — list identity clusters |
| `POST /api/people/{id}` | People View — open a single cluster |
| `POST /api/people/{id}/rename` | Renaming a cluster |
| `POST /api/reindex-clusters` | Manual HDBSCAN re-cluster trigger |
| `POST /api/cloudinary/folder-images` | File Explorer pagination |
| `POST /api/delete-image` / `delete-folder` / `reset-database` / `delete-account` | Settings → Danger Zone |
| `POST /api/log` | Frontend telemetry |

CORS is locked to `https://photofinderv2.vercel.app` on the backend (see [`../backend/main.py`](../backend/main.py)). If you're running the backend locally, edit that allowlist or temporarily set it to `*`.

---

## 🚢 Deployment (Vercel)

The frontend auto-deploys from the GitLab `main` branch via Vercel's GitLab integration:

1. Push to `main` on GitLab.
2. Vercel detects the push, runs `npm install && npm run build`.
3. The `dist/` folder is served from Vercel's edge network.

To set up your own Vercel deploy:

1. Import the GitLab repo into Vercel.
2. Framework preset: **Vite**.
3. Build command: `npm run build`.
4. Output dir: `dist`.
5. Add env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, optionally `VITE_API_BASE_URL`.
6. Deploy.

> **CORS reminder:** if you change the production frontend URL, update `allow_origins` in the backend's `main.py` to match.

---

## 🐛 Common Issues

| Symptom | Fix |
|---|---|
| `Invalid Pinecone API Key` toast | Re-check the key, region, and that the project is on Pinecone Serverless (legacy pod-based projects need migration) |
| `Invalid Cloudinary Environment URL` | Format is `cloudinary://api_key:api_secret@cloud_name` — copy it from the Cloudinary console verbatim |
| OAuth redirect lands on a 404 | Add the production URL to **Supabase → Auth → URL Configuration → Redirect URLs** |
| CORS error from the backend | The HF Spaces backend whitelists exactly one origin — `https://photofinderv2.vercel.app`. For local dev, run the backend yourself and point `VITE_API_BASE_URL` at it |
| Sounds don't play | Browsers block autoplay until first user interaction — sounds will start working after the first click |

---

## 👋 Author

Adarsh — [adarshworksindata@gmail.com](mailto:adarshworksindata@gmail.com)

See the [parent README](../readme.md) for full contact / social links.
