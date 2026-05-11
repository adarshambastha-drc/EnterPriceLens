// src/assets/components/home/data/featuredBlogs.js
export const FEATURED_BLOGS = [
  {
    id: 1, emoji: '🦊', tag: 'Architecture', tagColor: '#927000',
    thumbBg: 'linear-gradient(135deg,rgba(255,213,0,0.18),rgba(255,213,0,0.36))',
    title: 'Why We Split Face & Object Detection Into Two Separate AI Lanes',
    excerpt: "Most search engines shove everything into one embedding model. We found out the hard way why that's a terrible idea for biometric data.",
    date: 'Mar 4, 2025', read: '8 min read',
  },
  {
    id: 2, emoji: '🐙', tag: 'Deep Dive', tagColor: '#ff5533',
    thumbBg: 'linear-gradient(135deg,rgba(255,85,51,0.12),rgba(255,85,51,0.25))',
    title: 'ArcFace-R100 vs AdaFace IR-50: Building a 1024-D Fusion Vector',
    excerpt: 'Why we fuse two 512-D face models into one 1024-D vector — and the accuracy gains that made it worth it.',
    date: 'Feb 18, 2025', read: '5 min read',
  },
  {
    id: 3, emoji: '🦜', tag: 'Infrastructure', tagColor: '#2a84ff',
    thumbBg: 'linear-gradient(135deg,rgba(42,132,255,0.12),rgba(42,132,255,0.25))',
    title: 'Migrating from FAISS to Pinecone in Production',
    excerpt: 'Zero downtime, 2x query speed, and we only broke things twice.',
    date: 'Jan 30, 2025', read: '6 min read',
  },
];