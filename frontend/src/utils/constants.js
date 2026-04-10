// src/utils/constants.js

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
  || 'https://adarshdrc-visual-search-api.hf.space'

// Blog data (full posts)
export const ALL_BLOGS = [
  {
    id:1, emoji:'🦊', tag:'Architecture', tagColor:'#927000',
    thumbBg:'linear-gradient(135deg,rgba(255,213,0,0.2),rgba(255,213,0,0.4))',
    tagStyle:{background:'rgba(255,213,0,0.15)',color:'#927000',border:'1px solid rgba(255,213,0,0.3)'},
    title:'Why We Split Face & Object Detection Into Two Separate AI Lanes',
    excerpt:"Most search engines shove everything into one embedding model. We found out the hard way why that's a terrible idea for biometric data.",
    date:'Mar 4, 2025', read:'8 min read',
    content:`<p>When we started building Enterprise Lens, the obvious approach was to throw everything into a single CLIP-style model. Train once, embed everything — faces, furniture, foxes, the whole lot. It seemed elegant. It wasn't.</p>
<h3>The Problem with Unified Embeddings</h3>
<p>CLIP and SigLIP are phenomenal at <strong>semantic similarity</strong>. Ask them to find images of "a red sports car parked outside a coffee shop" and they'll nail it. But ask them to identify that <strong>specific person's face</strong> across 10 million images? The embedding space simply isn't optimised for the geometric precision that biometric retrieval demands.</p>
<p>We ran benchmarks. On general object retrieval, SigLIP scored 94.2% mAP@10. On face identity retrieval? 67.8%. That gap is catastrophic if you're building a system where someone needs to find themselves in an event photo archive.</p>
<h3>Enter the Two-Lane Architecture</h3>
<p>The insight was simple: <strong>faces and objects live in fundamentally different geometric spaces.</strong> Face embeddings need angular precision — tiny changes in pose or lighting should collapse to near-identical vectors for the same identity. Object embeddings need semantic breadth — a "chair" should be near other furniture regardless of colour or style.</p>
<p>So we separated them. <code>RetinaFace</code> runs first as a smart router — if it detects a face with confidence above 0.85, the image goes to <strong>GhostFaceNet</strong> for a 512-D face embedding. Everything else goes to our SigLIP + DINOv2 fusion pipeline for a 768-D object embedding. Both hit the same Pinecone index, with separate namespaces.</p>
<h3>What We Gained</h3>
<p>Face retrieval accuracy jumped from 67.8% to 94.1% mAP@10. Object retrieval stayed flat (good). Query latency actually dropped by 12ms because we're running the right model for each job rather than an over-parameterised general one.</p>`
  },
  {
    id:2, emoji:'🐙', tag:'Deep Dive', tagColor:'#ff5533',
    thumbBg:'linear-gradient(135deg,rgba(255,85,51,0.14),rgba(255,85,51,0.28))',
    tagStyle:{background:'rgba(255,85,51,0.12)',color:'#ff5533',border:'1px solid rgba(255,85,51,0.3)'},
    title:'GhostFaceNet vs ArcFace: The 512-D Showdown',
    excerpt:'We benchmarked both extensively on our dataset. The results surprised us.',
    date:'Feb 18, 2025', read:'5 min read',
    content:`<p>When choosing a face recognition backbone, most production teams default to ArcFace. It's battle-tested, has great benchmarks on LFW and AgeDB, and has been production-hardened by teams far larger than ours. So why did we pick GhostFaceNet?</p>
<h3>The Benchmark Setup</h3>
<p>We ran both models on our internal dataset of <strong>2.4M face crops</strong> collected from event photography. The dataset is intentionally messy — varied lighting, partial occlusions, motion blur, wide age ranges. Real-world, not LFW-clean.</p>
<p>Both models output <strong>512-D L2-normalised embeddings</strong>. We measured: identification accuracy (rank-1), query latency (GPU batch), memory footprint, and Pinecone ANN recall@10.</p>
<h3>Results</h3>
<p>ArcFace hit <strong>92.4% rank-1</strong> on our dataset. GhostFaceNet hit <strong>93.1%</strong> — barely ahead. But the real difference was in latency. ArcFace with ResNet-100 backbone: <code>38ms</code> per batch of 32. GhostFaceNet with Ghost modules: <code>14ms</code>. That's a 2.7x speedup with slightly better accuracy.</p>
<h3>Why Ghost Modules Win on Speed</h3>
<p>GhostFaceNet replaces expensive convolutional layers with cheap "ghost" operations — cheap linear transforms that generate feature map redundancies at a fraction of the compute. For our use case (real-time batch embedding of uploaded event photos), this matters enormously.</p>`
  },
  {
    id:3, emoji:'🦜', tag:'Infrastructure', tagColor:'#2a84ff',
    thumbBg:'linear-gradient(135deg,rgba(42,132,255,0.14),rgba(42,132,255,0.28))',
    tagStyle:{background:'rgba(42,132,255,0.12)',color:'#2a84ff',border:'1px solid rgba(42,132,255,0.3)'},
    title:'Migrating from FAISS to Pinecone in Production',
    excerpt:'Zero downtime, 2x query speed, and we only broke things twice.',
    date:'Jan 30, 2025', read:'6 min read',
    content:`<p>We ran FAISS in production for about 8 months. It was fine — fast, flexible, and free. Then we hit 40M vectors and the cracks started showing.</p>
<h3>Why FAISS Started Hurting</h3>
<p>FAISS is a library, not a service. You're responsible for loading indices into RAM (our IVF-PQ index for 40M vectors was taking <strong>18GB</strong>), managing persistence, handling concurrent reads, and rebuilding indices when you add new vectors. At our scale, index rebuilds were taking 4+ hours and blocking writes.</p>
<h3>The Migration Plan</h3>
<p>We ran a <strong>dual-write period</strong> for 3 weeks. Every new embedding went to both FAISS and Pinecone simultaneously. Reads stayed on FAISS. Recall@10 on Pinecone: <strong>97.3%</strong>. On FAISS with IVF-PQ: <strong>94.8%</strong>. Pinecone was actually more accurate.</p>
<h3>The Cutover</h3>
<p>We flipped reads to Pinecone on a Tuesday at 2am. Zero downtime. Query p99 latency dropped from <code>42ms</code> to <code>19ms</code>. Memory usage on our inference server dropped by 18GB instantly. If you're running FAISS at scale and spending more than 20% of engineering time on maintenance — just migrate to Pinecone.</p>`
  },
  {
    id:4, emoji:'🌿', tag:'Performance', tagColor:'#159460',
    thumbBg:'linear-gradient(135deg,rgba(40,232,158,0.14),rgba(40,232,158,0.28))',
    tagStyle:{background:'rgba(40,232,158,0.12)',color:'#15944a',border:'1px solid rgba(40,232,158,0.3)'},
    title:'How We Got Sub-10ms Query Latency at 50M Vectors',
    excerpt:"The query pipeline has five distinct bottlenecks. We fixed all five. Here's how.",
    date:'Jan 12, 2025', read:'7 min read',
    content:`<p>Sub-10ms at 50M vectors sounds impossible. Six months ago, we thought so too. Our p50 was 34ms. Here's the complete story of how we got to 8ms p50 and 22ms p99.</p>
<h3>Bottleneck 1: Image Preprocessing</h3>
<p>Switching to <code>Pillow-SIMD</code> with AVIF-optimised decode paths cut preprocessing time by 60%. Then we moved the entire pipeline to Cloudinary's transformation API — images arrive at our inference server already resized, compressed, and cached at the edge.</p>
<h3>Bottleneck 2: Model Inference</h3>
<p>We were running both GhostFaceNet and SigLIP sequentially on every query. Now the <strong>RetinaFace router</strong> runs first and we only invoke the needed model. For object queries (70% of traffic), we skip GhostFaceNet entirely.</p>
<h3>Bottlenecks 3–5</h3>
<p>Switched to Pinecone's async Python client with a persistent connection pool — saved 4ms per query in TCP overhead. Moved metadata into Pinecone's metadata field instead of Postgres round-trips. Switched from <code>json.dumps</code> to <code>orjson</code> for 3x faster serialisation. The cumulative effect: <strong>34ms → 8ms p50.</strong></p>`
  },
  {
    id:5, emoji:'🌸', tag:'ML Research', tagColor:'#d4357a',
    thumbBg:'linear-gradient(135deg,rgba(255,106,176,0.14),rgba(255,106,176,0.28))',
    tagStyle:{background:'rgba(255,106,176,0.12)',color:'#d4357a',border:'1px solid rgba(255,106,176,0.3)'},
    title:'DINOv2 + SigLIP Fusion: Better Together Than Either Alone',
    excerpt:"We tried late fusion, early fusion, and cross-attention. One approach won decisively.",
    date:'Dec 28, 2024', read:'9 min read',
    content:`<p>For object embeddings, we use a fusion of DINOv2 and SigLIP features. This wasn't the original plan — we started with SigLIP alone. But after our first round of benchmarks, the numbers told a clear story.</p>
<h3>What Each Model Brings</h3>
<p><strong>SigLIP</strong> is trained on image-text pairs. It has phenomenal semantic understanding — it knows that a "Chesterfield sofa" is a type of "couch" is a type of "furniture". <strong>DINOv2</strong> is trained with self-supervised vision objectives. It develops remarkable spatial understanding.</p>
<h3>Fusion Approaches We Tried</h3>
<p>Simple concatenation (1280-D): mAP@10 = 91.2%. PCA to 512-D: 90.8% — slightly worse. <strong>Learned linear projection (512-D): 93.4%.</strong> Cross-attention: 93.9% but 4x slower. We went with the learned linear projection — the 0.5% accuracy delta from cross-attention wasn't worth the latency cost.</p>`
  },
  {
    id:6, emoji:'🔮', tag:'Vision & Roadmap', tagColor:'#6644ee',
    thumbBg:'linear-gradient(135deg,rgba(124,92,255,0.14),rgba(124,92,255,0.28))',
    tagStyle:{background:'rgba(124,92,255,0.12)',color:'#6644ee',border:'1px solid rgba(124,92,255,0.3)'},
    title:'What Llama 3.2 Vision Changes for Enterprise Lens',
    excerpt:"Natural language search for images isn't just a feature anymore — it's the new baseline expectation.",
    date:'Dec 10, 2024', read:'4 min read',
    content:`<p>When Meta released Llama 3.2 Vision, we sat up straight. Not because of the benchmark numbers (though they're impressive), but because of what the model's efficiency implies for our architecture.</p>
<h3>The Current Limitation</h3>
<p>Enterprise Lens today is purely <strong>image-in, image-out</strong>. You upload a query image and get back visually similar results. This is powerful — but it requires you to already have an example image. What if you don't?</p>
<h3>Natural Language as a First-Class Query</h3>
<p>Llama 3.2 Vision allows us to build a path from <strong>text description → embedding</strong> that is actually grounded in our visual embedding space. Instead of just using CLIP's text encoder, we can use the vision model to "imagine" what an image matching your description looks like, generate a synthetic embedding, and query from there.</p>
<p>Queries like: <em>"woman with curly red hair wearing a green jacket at an outdoor event"</em> — returned as a ranked list of real images from your archive. We're currently prototyping this. We expect to ship a beta of natural language search by Q2 2025.</p>`
  },
];

// Preview blogs for navbar dropdown
export const BLOG_PREVIEW = [
  {id:1, emoji:'🦊', tag:'Architecture', title:'Why We Split Face & Object Detection Into Two Separate AI Lanes', date:'Mar 4'},
  {id:2, emoji:'🐙', tag:'Deep Dive',    title:'GhostFaceNet vs ArcFace: The 512-D Showdown', date:'Feb 18'},
  {id:3, emoji:'🦜', tag:'Infra',        title:'Migrating from FAISS to Pinecone in Production', date:'Jan 30'},
  {id:4, emoji:'🌿', tag:'Performance',  title:'How We Got Sub-10ms Query Latency at 50M Vectors', date:'Jan 12'},
];

// Tech stack data
export const TECH_STACK = [
  { logos:['react','fastapi'], name:'FastAPI & React', desc:'Async Python backend paired with a snappy React SPA frontend.' },
  { logos:['pytorch'], name:'PyTorch + InsightFace', desc:'ArcFace-R100 + AdaFace IR-50 fused 1024-D face vectors. SigLIP + DINOv2 1536-D object vectors.' },
  { logos:['cloudinary'], name:'Cloudinary', desc:'Blazing-fast image CDN, auto-format transformations, and storage at scale.' },
  { logos:['pinecone'], name:'Pinecone', desc:'Managed vector DB — separate indexes for face (1024-D) and object (1536-D) vectors.' },
];

// Social links
export const SOCIALS = [
  { cls:'github',     icon:'🐙', platform:'GitHub',       handle:'Adarsh-Works-In-Data',       href:'https://github.com/Adarsh-Works-In-Data' },
  { cls:'huggingface',icon:'🤗', platform:'Hugging Face', handle:'AdarshDRC',                   href:'https://huggingface.co/AdarshDRC' },
  { cls:'linkedin',   icon:'💼', platform:'LinkedIn',     handle:'adarsh-ambastha',             href:'https://www.linkedin.com/in/adarsh-ambastha-05b2601a6/' },
  { cls:'email',      icon:'✉️',  platform:'Email',        handle:'adarshworksindata@gmail.com', href:'mailto:adarshworksindata@gmail.com' },
];

// Architecture steps
export const STEPS_LEFT = [
  { color:'color-lime',  icon:'🖼️', name:'Input Image',  sub:'JPG · PNG · WebP' },
  { color:'color-sky',   icon:'☁️',  name:'Cloudinary',   sub:'CDN · Auto-format' },
  { color:'color-coral', icon:'🔍',  name:'SCRFD-10GF',   sub:'Face detection · 1280px' },
];
export const STEPS_BRANCH = [
  { color:'color-pink', icon:'👤', name:'Face Lane',   sub:'ArcFace-R100 + AdaFace · 1024-D' },
  { color:'color-sky',  icon:'🎯', name:'Object Lane', sub:'SigLIP + DINOv2 · 1536-D' },
];
export const STEPS_RIGHT = [
  { color:'color-mint',   icon:'🌲', name:'Pinecone',  sub:'Vector DB · ANN · cosine' },
  { color:'color-yellow', icon:'✨', name:'Top-K',     sub:'Ranked matches · ms latency' },
];

// Featured blogs for home page
export const FEATURED_BLOGS = [
  {
    id:1, emoji:'🦊', tag:'Architecture', tagColor:'#927000',
    thumbBg:'linear-gradient(135deg,rgba(255,213,0,0.18),rgba(255,213,0,0.36))',
    title:'Why We Split Face & Object Detection Into Two Separate AI Lanes',
    excerpt:"Most search engines shove everything into one embedding model. We found out the hard way why that's a terrible idea for biometric data.",
    date:'Mar 4, 2025', read:'8 min read',
  },
  {
    id:2, emoji:'🐙', tag:'Deep Dive', tagColor:'#ff5533',
    thumbBg:'linear-gradient(135deg,rgba(255,85,51,0.12),rgba(255,85,51,0.25))',
    title:'ArcFace-R100 vs AdaFace IR-50: Building a 1024-D Fusion Vector',
    excerpt:'Why we fuse two 512-D face models into one 1024-D vector — and the accuracy gains that made it worth it.',
    date:'Feb 18, 2025', read:'5 min read',
  },
  {
    id:3, emoji:'🦜', tag:'Infrastructure', tagColor:'#2a84ff',
    thumbBg:'linear-gradient(135deg,rgba(42,132,255,0.12),rgba(42,132,255,0.25))',
    title:'Migrating from FAISS to Pinecone in Production',
    excerpt:'Zero downtime, 2x query speed, and we only broke things twice.',
    date:'Jan 30, 2025', read:'6 min read',
  },
];