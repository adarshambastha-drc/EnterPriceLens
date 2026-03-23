# Enterprise Lens

> **Inverse image search engine — find any photo by uploading a reference image.**
> Search by face identity or visual similarity across your entire personal image database, the same way Google Photos lets you find every photo of a specific person across years of memories.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Visit%20Site-c9f63c?style=flat-square)](https://photofinderv2.vercel.app)
[![Backend](https://img.shields.io/badge/Backend-Hugging%20Face%20Spaces-ff6ab0?style=flat-square)](https://adarshdrc-visual-search-api.hf.space)
[![Built at](https://img.shields.io/badge/Built%20at-DRC%20Systems-2a84ff?style=flat-square)](https://drcsystems.com)

---

## What It Does

Upload a photo. Get back every matching image from your database — ranked by identity or visual similarity.

- **Face search** — upload a photo of a person, retrieve every image containing that person regardless of pose, lighting, or angle
- **Object search** — upload a photo of anything — a car, a pet, a location — and find all visually similar images
- **Your own database** — each user uploads to and searches their own private Pinecone + Cloudinary instance
- **Guest mode** — try the demo on a shared database without signing up

---

## The Problem It Solves

Keyword search fails for images. You cannot describe a face accurately enough to find it. Enterprise Lens solves the **"find me" problem** — given thousands of event or personal photos, a user uploads their own face as a query and instantly retrieves every photo containing them, without scrolling through thousands of images manually.

---

## Architecture

Enterprise Lens uses a **dual-lane AI pipeline** — two completely separate embedding and storage systems optimised for their respective tasks.

```
                        ┌─────────────────────────────────┐
                        │         Input Image              │
                        └────────────┬────────────────────┘
                                     │
                              ┌──────▼──────┐
                              │  Cloudinary │  CDN upload + auto-format
                              └──────┬──────┘
                                     │
                    ┌────────────────▼────────────────────┐
                    │           Smart Router               │
                    │   SCRFD-10GF face detection          │
                    │   Multi-scale: 1280 → 960 → 640px   │
                    │   CLAHE preprocessing + flip aug     │
                    └──────────┬───────────────┬──────────┘
                               │               │
               ┌───────────────▼──┐       ┌────▼──────────────────┐
               │    FACE LANE     │       │     OBJECT LANE        │
               │                  │       │                        │
               │  ArcFace-R100    │       │  SigLIP-B/16-224       │
               │    (512-D)       │       │    (768-D)             │
               │       +          │       │       +                │
               │  AdaFace IR-50   │       │  DINOv2-Base           │
               │    (512-D)       │       │    (768-D)             │
               │       ↓          │       │       ↓                │
               │  Fused: 1024-D   │       │  Fused: 1536-D         │
               └───────┬──────────┘       └────────┬───────────────┘
                       │                           │
               ┌───────▼──────────┐       ┌────────▼───────────────┐
               │ enterprise-faces │       │  enterprise-objects    │
               │  Pinecone Index  │       │   Pinecone Index       │
               │  1024-D cosine   │       │   1536-D cosine        │
               └──────────────────┘       └────────────────────────┘
```

### Face Lane — Identity Search
| Component | Model | Output |
|-----------|-------|--------|
| Detection | InsightFace SCRFD-10GF | Bounding boxes + landmarks |
| Identity embedding | ArcFace-R100 | 512-D L2-normalised vector |
| Quality-adaptive embedding | AdaFace IR-50 (WebFace4M) | 512-D L2-normalised vector |
| **Final vector** | ArcFace ⊕ AdaFace | **1024-D fused, cosine similarity** |

**Robustness features:**
- Multi-scale detection pyramid: 1280 × 1280 → 960 × 960 → 640 × 640
- CLAHE contrast enhancement before detection
- Horizontal flip augmentation
- IoU-based deduplication across scales
- Quality gate: `det_score ≥ 0.35` (accepts sunglasses, angles, outdoor lighting)

### Object Lane — Semantic Search
| Component | Model | Output |
|-----------|-------|--------|
| Segmentation | YOLO11n-seg | Object crops |
| Semantic embedding | SigLIP-B/16-224 (Google) | 768-D vector |
| Structural embedding | DINOv2-Base (Meta) | 768-D vector |
| **Final vector** | SigLIP ⊕ DINOv2 | **1536-D fused, cosine similarity** |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, deployed on Vercel |
| **Backend** | FastAPI (async), Python 3.11, deployed on Hugging Face Spaces |
| **AI / ML** | PyTorch, InsightFace, Transformers, Ultralytics YOLO |
| **Vector DB** | Pinecone serverless (two separate indexes per user) |
| **Image CDN** | Cloudinary (auto-format, thumbnail transformations) |
| **Auth** | Supabase (Google OAuth, user settings, admin flags) |
| **Logging** | Loguru + Grafana Loki (structured JSON logs) |
| **Drive Import** | Google Drive Picker API + parallel batch pipeline |

---

## Key Features

### Per-User Database Isolation
Every logged-in user connects their own Pinecone and Cloudinary accounts. Data never crosses between users. Guests use a shared read-only demo database.

```
Logged out   →  shared demo DB (read-only, guest mode)
Logged in    →  personal Pinecone + Cloudinary (full access)
After reset  →  onboarding modal reappears, must reconfigure
```

### Parallel Drive Import Pipeline
Bulk import from Google Drive using a producer-consumer architecture:

```
PRODUCER  →  Download batch (5 files) → Size check → Push to queue
CONSUMER  →  Pick from queue → Upload to backend → Store vectors
               ↑___________runs in parallel___________↑
```
Files exceeding Cloudinary's 10 MB free-tier limit are skipped automatically and reported in the summary.

### Smart Search
- Upload a query image → backend detects faces or objects → queries the correct Pinecone index → returns ranked results
- Face mode: shows results grouped by detected face with match percentages
- Object mode: returns top-K visually similar images
- Automatic fallback: if face detection fails on a query image, falls back to object similarity with a UI warning

### File Explorer
Browse, preview, and delete uploaded images by folder. Cloudinary thumbnail URLs (`w_400,h_400,c_fill,q_auto,f_auto`) used for grid display — full-resolution URLs preserved for download and deletion. Cursor-based pagination loads 60 images per page.

### Admin Panel
Real-time activity dashboard (restricted to `is_admin = true` users):
- Live log stream from Grafana Loki
- User activity stats and profile avatars
- Per-event filtering and search

---

## Project Structure

```
photofinderv2/
├── frontend/                   # React + Vite
│   └── src/
│       ├── components/
│       │   ├── Home.jsx        # Landing page + pipeline diagram
│       │   ├── Search.jsx      # Query interface + results
│       │   ├── Upload.jsx      # Upload + Drive import pipeline
│       │   ├── FileExplorer.jsx# Folder browser
│       │   ├── Settings.jsx    # Config, profile, danger zone
│       │   └── AdminPage.jsx   # Admin dashboard
│       ├── context/
│       │   └── GlobalDBContext.jsx  # Per-user DB isolation
│       └── hooks/
│           └── useLogger.js    # Frontend event logging
│
└── backend/                    # FastAPI
    ├── main.py                 # All API endpoints
    ├── models.py               # AI pipeline (V4)
    └── cloud_db.py             # Pinecone + Cloudinary helpers
```

---

## API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/upload` | POST | Upload image → embed → store in Pinecone |
| `/api/search` | POST | Query image → embed → ANN search |
| `/api/categories` | POST | List Cloudinary folders |
| `/api/cloudinary/folder-images` | POST | Paginated image list with thumbnail URLs |
| `/api/verify-keys` | POST | Verify Pinecone + Cloudinary credentials |
| `/api/reset-database` | POST | Wipe all vectors + images (authenticated users only) |
| `/api/delete-account` | POST | Full account deletion |
| `/api/log` | POST | Frontend event ingestion |

---

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.11+
- Pinecone account (free tier works)
- Cloudinary account (free tier works)
- Supabase project

### Backend Setup

```bash
cd backend
pip install -r requirements.txt

# Environment variables (Hugging Face Secrets or .env)
DEFAULT_PINECONE_KEY=your_key
DEFAULT_CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_KEY=your_service_key
ENABLE_ADAFACE=0   # set to 1 when HF_TOKEN is available

uvicorn main:app --host 0.0.0.0 --port 7860
```

### Frontend Setup

```bash
cd frontend
npm install

# .env.local
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key

npm run dev
```

### Pinecone Index Setup
Two indexes are auto-created on first `verify-keys` call:

| Index name | Dimensions | Metric |
|------------|-----------|--------|
| `enterprise-faces` | 1024 | cosine |
| `enterprise-objects` | 1536 | cosine |

---

## Current Limitations

This project runs entirely on **free-tier infrastructure**:

- Search results capped at **15 matches per query** (Pinecone free-tier query limit)
- Backend cold-start on Hugging Face Spaces can take 30–60 seconds after inactivity
- Face recognition processing is **3–5× slower** on CPU-only Hugging Face free tier vs GPU
- AdaFace IR-50 is currently disabled (`ENABLE_ADAFACE=0`) pending GPU availability — face vectors use ArcFace (512-D) zero-padded to 1024-D, which is fully functional for cosine similarity
- **New user registration is currently restricted** to selected entries due to free-tier API quotas

> Anyone wanting to experience the full product with their own credentials is welcome to reach out at **adarshambastha18@gmail.com**

---

## Development

Built entirely from scratch at **DRC Systems** by Adarsh Ambastha, with AI-assisted development tools used throughout — from architecture decisions to implementation to deployment.

The core architectural insight came from a significant setback mid-development: face searches were returning poor results despite the system appearing functional. Root cause was that faces and objects were embedded into the same vector space, drowning identity signals in visual noise. The fix — separating the pipeline into two completely independent lanes with dedicated models and indexes — became the foundation the entire system is built on.

---

## License

Private project — built for DRC Systems. Not open for public contributions at this time.

---

<div align="center">
  <strong>Built with 🔍 at DRC Systems</strong><br/>
  <a href="mailto:adarshambastha18@gmail.com">adarshambastha18@gmail.com</a>
</div>