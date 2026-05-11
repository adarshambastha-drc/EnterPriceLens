---
title: Visual Search Api
emoji: ⚡
colorFrom: blue
colorTo: green
sdk: docker
pinned: false
license: mit
---

# 🤗 Visual Search API — Enterprise Lens Backend

The FastAPI inference service that powers **PhotoFinder V2 / Enterprise Lens**. This is the brain of the operation — it runs the dual-lane AI pipeline (face + object), talks to per-user Pinecone and Cloudinary projects, clusters identities with HDBSCAN, and exposes a clean REST API to the React frontend.

> 🌍 **Live API:** [`https://adarshdrc-visual-search-api.hf.space`](https://adarshdrc-visual-search-api.hf.space)
> 🏠 **Hosted on:** Hugging Face Spaces (Docker SDK, free CPU tier — 2 vCPU, 16 GB RAM)
> 📱 **Frontend that consumes it:** [photofinderv2.vercel.app](https://photofinderv2.vercel.app)

For project-wide context (architecture diagram, end-user instructions, author bio), see the [parent project README](../photofinderv2/readme.md).

---

## ⚡ What Lives Here

| | |
|---|---|
| **Framework** | FastAPI 0.115 + Uvicorn |
| **Runtime** | Python 3.10 in a Docker image |
| **Inference** | PyTorch CPU + ONNX Runtime (quantised models for speed on free-tier CPU) |
| **Models** | SCRFD, ArcFace-R100, AdaFace, SigLIP-B/16, DINOv2-base, YOLOv11-seg |
| **Vector DB** | Pinecone Serverless (per-user keys via BYOK) |
| **Object store** | Cloudinary (per-user URLs via BYOK) |
| **Metadata DB** | Supabase Postgres (user settings + face cluster table) |
| **Cache / Queue** | Upstash Redis (HTTP REST — no TCP socket needed) |
| **Logging** | Loguru + structured JSON logs piped to Supabase |

---

## 📡 API Endpoints

All "secure" endpoints accept Pinecone + Cloudinary creds via `multipart/form-data` and verify them on every call (`get_verified_keys` dependency). The frontend never persists creds in localStorage — it pulls them from Supabase on every login and forwards them per request.

### System

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Liveness probe (`{ "status": "ok" }`) |
| GET | `/api/health` | Health + UTC timestamp |
| POST | `/api/verify-keys` | Pings Cloudinary, creates Pinecone indexes if missing |
| POST | `/api/log` | Frontend telemetry sink |

### Search

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/search` | Drop-one-image search — runs face + object lanes in parallel |
| POST | `/api/search-by-face` | Multi-angle face search (front/left/right fused server-side) |

### Upload

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/upload` | Batch upload — Cloudinary upload + AI inference + Pinecone upsert |
| POST | `/api/upload?async=true` | Returns `job_id` immediately; processed by background worker |
| POST | `/api/categories` | List the user's Cloudinary folders |

### Explorer

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/cloudinary/folder-images` | Paginated images for a folder (cursor-based) |

### People (Phase 3)

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/people` | List identity clusters (HDBSCAN-derived "albums") |
| POST | `/api/people/{cluster_id}` | All images in one cluster |
| POST | `/api/people/{cluster_id}/rename` | Assign a human name to a cluster |
| POST | `/api/reindex-clusters` | Trigger a fresh HDBSCAN run |

### Jobs

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/jobs/{job_id}` | Status of an async upload job |

### Danger Zone

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/delete-image` | Delete a single image + its vectors |
| POST | `/api/delete-folder` | Delete a Cloudinary folder + all related vectors |
| POST | `/api/reset-database` | Wipe all of a user's Pinecone vectors + Supabase clusters |
| POST | `/api/delete-account` | Full nuke — vectors + Supabase rows |

---

## 🧠 The AI Pipeline

```
                    ┌─────────────────────────┐
                    │   Image bytes arrive    │
                    └────────────┬────────────┘
                                 │
                ┌────────────────┴────────────────┐
                │                                 │
                ▼                                 ▼
       ┌─────────────────┐              ┌─────────────────┐
       │   FACE LANE     │              │  OBJECT LANE    │
       │ (face_semaphore)│              │(object_semaphore)│
       └────────┬────────┘              └────────┬────────┘
                │                                │
                ▼                                ▼
       ┌─────────────────┐              ┌─────────────────┐
       │  SCRFD detect   │              │ YOLOv11-seg     │
       │  → align (5pt)  │              │ → crop salients │
       └────────┬────────┘              └────────┬────────┘
                │                                │
        ┌───────┴────────┐                       ▼
        ▼                ▼              ┌─────────────────┐
   ┌────────┐      ┌──────────┐         │ SigLIP + DINOv2 │
   │ArcFace │      │ AdaFace  │         │ (parallel)      │
   │  512-D │      │  512-D   │         │ → fuse 768-D    │
   └────┬───┘      └────┬─────┘         └────────┬────────┘
        │               │                        │
        ▼               ▼                        ▼
  ┌─────────────────────────┐         ┌──────────────────────┐
  │  Pinecone               │         │  Pinecone            │
  │  faces-arcface (512-D)  │         │  enterprise-objects  │
  │  faces-adaface (512-D)  │         │      (768-D)         │
  └─────────────────────────┘         └──────────────────────┘
```

At **query time**, scores from both face indexes are fused (`0.6 × ArcFace + 0.4 × AdaFace` — NIST-FRVT standard). When `USE_CLUSTER_AWARE_SEARCH=1`, high-confidence face matches are expanded by joining against the HDBSCAN cluster table in Supabase, giving near-100% recall on people who already have a stable cluster.

---

## 📂 Folder Structure

```
visual-search-api/
├── main.py                       # FastAPI app + lifespan (model loading, semaphores, worker)
├── Dockerfile                    # Python 3.10-slim base, pre-downloads SigLIP/DINOv2/YOLO at build
├── requirements.txt
├── .gitlab-ci.yml                # CI: lints + pushes the image to HF Spaces
├── onnx_models/                  # Pre-converted ONNX models (run scripts/convert_to_onnx.py)
├── scripts/                      # Conversion + maintenance scripts
└── src/
    ├── api/                      # FastAPI routers (one per concern)
    │   ├── system.py             # /, /health, /verify-keys, /log
    │   ├── upload.py             # /upload, /categories
    │   ├── search.py             # /search, /search-by-face
    │   ├── explorer.py           # /cloudinary/folder-images
    │   ├── people.py             # /people, /people/{id}, /reindex-clusters
    │   ├── jobs.py               # /jobs/{id}
    │   └── danger.py             # /delete-*, /reset-database, /delete-account
    │
    ├── core/
    │   ├── config.py             # Every env var + tunable knob (~60 of them)
    │   ├── security.py           # get_verified_keys dependency, key parsing
    │   └── logging.py            # Loguru → Supabase logging session
    │
    ├── services/
    │   ├── ai_manager.py         # Loads + runs SCRFD/ArcFace/AdaFace/SigLIP/DINOv2/YOLO
    │   ├── db_client.py          # Pinecone pool, Cloudinary helpers, score fusion
    │   ├── clustering.py         # HDBSCAN clustering + cluster-aware search
    │   ├── jobs.py               # Async upload job worker (Redis-backed)
    │   ├── cache.py              # Inference cache (in-memory or Upstash Redis)
    │   └── onnx_models.py        # ONNX runtime helpers (INT8 quantised)
    │
    └── common/
        └── utils.py              # IP parsing, score scaling, shared helpers
```

---

## 🚀 Run It Locally

### Prerequisites
- **Docker** (recommended) or Python 3.10
- A **Pinecone** account (Serverless project)
- A **Cloudinary** account (any free-tier)
- A **Supabase** project (Postgres for `user_settings` + `face_clusters` tables)
- *(Optional)* An **Upstash Redis** instance for the async upload queue

### Run with Docker

```bash
git clone <this-repo>
cd visual-search-api

# Required env vars
cat > .env <<EOF
DEFAULT_PINECONE_KEY=
DEFAULT_CLOUDINARY_URL=
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGc...
HF_TOKEN=hf_...                          # for downloading gated models if any
UPSTASH_REDIS_URL=https://xxx.upstash.io  # optional
UPSTASH_REDIS_TOKEN=AX...                 # optional
EOF

docker build --build-arg HF_TOKEN=$HF_TOKEN -t enterprise-lens .
docker run --rm -p 7860:7860 --env-file .env enterprise-lens
# → http://localhost:7860
```

The first cold start is **slow** — InsightFace downloads SCRFD + ArcFace + AdaFace from Hugging Face (~500 MB) on first request and caches them. SigLIP / DINOv2 / YOLO are pre-baked into the image at build time.

### Run with Python directly

```bash
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 7860
```

---

## 🔧 Configuration Reference

Every knob is in [`src/core/config.py`](src/core/config.py). The high-impact ones:

| Var | Default | What it does |
|---|---|---|
| `MAX_CONCURRENT_INFERENCES` | `2` | Per-lane semaphore size — match to vCPU count |
| `MAX_FILES_PER_UPLOAD` | `50` | Hard cap per upload batch |
| `USE_SPLIT_FACE_INDEXES` | `1` | Score-fuse ArcFace + AdaFace at query time (recommended) |
| `ARCFACE_WEIGHT` / `ADAFACE_WEIGHT` | `0.6` / `0.4` | NIST-FRVT standard fusion weights |
| `FUSED_MATCH_THRESHOLD` | `0.26` | Minimum fused similarity to keep a match |
| `USE_CLUSTER_AWARE_SEARCH` | `1` | Expand matches via HDBSCAN cluster join |
| `CLUSTER_MIN_CLUSTER_SIZE` | `5` | HDBSCAN — minimum faces to form a cluster |
| `CLUSTER_EPSILON` | `0.20` | HDBSCAN — distance epsilon (tighter = fewer false merges) |
| `USE_ASYNC_UPLOADS` | `1` | Enable the Redis-backed upload worker |
| `USE_REDIS_CACHE` | `0` | Persistent inference cache (set to `1` once Upstash is wired) |
| `USE_ONNX_VISION` | `0` | Use ONNX-quantised SigLIP/DINOv2 (faster on CPU) |
| `FACE_BLUR_THRESHOLD` | `50.0` | Laplacian-variance gate — drop blurry faces from the index |

Set them as env vars (HF Spaces secrets, or `.env` for local dev).

---

## 🚢 Deployment (Hugging Face Spaces)

This repo is wired up to deploy as a **Docker SDK** Space:

1. Create a Space on [huggingface.co/new-space](https://huggingface.co/new-space). SDK = Docker.
2. Add **Secrets** in Settings → Variables and secrets:
   - `HF_TOKEN`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`
   - `DEFAULT_PINECONE_KEY`, `DEFAULT_CLOUDINARY_URL` (optional — for guest mode)
   - `UPSTASH_REDIS_URL`, `UPSTASH_REDIS_TOKEN` (optional)
3. Add the Space as a git remote and `git push hf main`.
4. The `Dockerfile` does the rest — pre-downloads transformers + YOLO at build time, exposes port 7860.

The included `.gitlab-ci.yml` handles the GitLab → HF Spaces sync if you keep your source on GitLab.

> ⚠️ **CORS:** [`main.py`](main.py) currently whitelists exactly **one** origin: `https://photofinderv2.vercel.app`. Update the `allow_origins` list before deploying for a different frontend.

---

## 🧪 Smoke Test

```bash
# Liveness
curl https://adarshdrc-visual-search-api.hf.space/api/health

# Verify your keys (replace with real values)
curl -X POST https://adarshdrc-visual-search-api.hf.space/api/verify-keys \
  -F "user_pinecone_key=pcsk_xxx" \
  -F "user_cloudinary_url=cloudinary://key:secret@cloud_name"
```

---

## 🐛 Common Issues

| Symptom | Likely cause |
|---|---|
| `404 Pinecone index not found` on first search | Indexes were deleted or never created — call `/api/verify-keys` first |
| Cold start takes 60+ seconds | Normal — InsightFace models download from HF on first request |
| `Invalid Cloudinary Environment URL` | Format must be `cloudinary://api_key:api_secret@cloud_name` |
| HDBSCAN errors out on `/api/reindex-clusters` | Need at least `CLUSTER_MIN_CLUSTER_SIZE × 2` indexed faces |
| OOM on free-tier HF Spaces | Lower `MAX_CONCURRENT_INFERENCES` to `1`, or disable AdaFace via `ENABLE_ADAFACE=0` |

---

## 👋 Author

Adarsh — [adarshworksindata@gmail.com](mailto:adarshworksindata@gmail.com)

See the [parent project README](../photofinderv2/readme.md) for full contact / social links and the live presentation site.
