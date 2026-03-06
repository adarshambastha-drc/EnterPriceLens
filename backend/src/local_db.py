# src/local_db.py
import os
import json
import faiss
import numpy as np
import shutil

class LocalDB:
    def __init__(self):
        self.static_dir = "static/uploads"
        self.faces_index_file = "local_faces.index"
        self.objects_index_file = "local_objects.index"
        self.meta_file = "local_meta.json"
        
        os.makedirs(self.static_dir, exist_ok=True)
        
        # --- LOAD OR CREATE FACES INDEX (512-D for GhostFaceNet) ---
        if os.path.exists(self.faces_index_file):
            self.idx_faces = faiss.read_index(self.faces_index_file)
        else:
            self.idx_faces = faiss.IndexFlatIP(512)
            
        # --- LOAD OR CREATE OBJECTS INDEX (1536-D: SigLIP 768 + DINOv2 768) ---
        if os.path.exists(self.objects_index_file):
            self.idx_objects = faiss.read_index(self.objects_index_file)
        else:
            self.idx_objects = faiss.IndexFlatIP(1536)
            
        # --- LOAD METADATA ---
        if os.path.exists(self.meta_file):
            with open(self.meta_file, "r") as f:
                data = json.load(f)
                self.meta_faces = data.get("faces", {})
                self.meta_objects = data.get("objects", {})
        else:
            self.meta_faces = {}
            self.meta_objects = {}

    def save_image_locally(self, temp_file_path, original_filename, folder_name):
        cat_dir = os.path.join(self.static_dir, folder_name)
        os.makedirs(cat_dir, exist_ok=True)
        final_path = os.path.join(cat_dir, original_filename)
        shutil.copy(temp_file_path, final_path)
        return f"http://127.0.0.1:8000/{final_path}"

    def add_vector(self, data_dict, image_url, image_id):
        vector_np = np.array([data_dict["vector"]]).astype('float32')
        
        if data_dict["type"] == "face":
            faiss_id = self.idx_faces.ntotal
            self.idx_faces.add(vector_np)
            self.meta_faces[str(faiss_id)] = {"url": image_url}
        else:
            faiss_id = self.idx_objects.ntotal
            self.idx_objects.add(vector_np)
            self.meta_objects[str(faiss_id)] = {"url": image_url}
            
        # Persist to disk after every write
        faiss.write_index(self.idx_faces, self.faces_index_file)
        faiss.write_index(self.idx_objects, self.objects_index_file)
        
        with open(self.meta_file, "w") as f:
            json.dump({
                "faces": self.meta_faces,
                "objects": self.meta_objects
            }, f)

    def search(self, query_dict, top_k=10, min_score=0.45):
        vector_np = np.array([query_dict["vector"]]).astype('float32')
        results = []
        seen_urls = set()
        
        if query_dict["type"] == "face":
            if self.idx_faces.ntotal == 0:
                return []

            distances, indices = self.idx_faces.search(vector_np, top_k)

            # --- BUG FIX 3: Correct threshold for GhostFaceNet cosine similarity ---
            # GhostFaceNet score distribution is different from ArcFace.
            # 0.35 was the ArcFace threshold — for GhostFaceNet, 0.40 is the
            # empirical minimum for a reliable same-identity match.
            # Below 0.40 = different people or poor quality / occluded face.
            RAW_THRESHOLD = 0.40

            for dist, idx in zip(distances[0], indices[0]):
                if idx == -1:
                    continue

                str_idx = str(idx)
                raw_score = float(dist)

                # Guard: meta key might be missing if index was rebuilt without meta
                if str_idx not in self.meta_faces:
                    continue

                url = self.meta_faces[str_idx]["url"]

                if raw_score >= RAW_THRESHOLD and url not in seen_urls:
                    # Map raw GhostFaceNet scores (0.40 – 1.0) → UI display (75% – 99%)
                    # This gives users a meaningful confidence percentage.
                    ui_score = 0.75 + ((raw_score - RAW_THRESHOLD) / (1.0 - RAW_THRESHOLD)) * 0.24
                    ui_score = min(0.99, ui_score)

                    results.append({
                        "url": url,
                        "score": ui_score,
                        "img_score": raw_score,
                        "txt_score": 0.0,
                        "caption": "👤 Verified Identity Match"
                    })
                    seen_urls.add(url)

        else:
            if self.idx_objects.ntotal == 0:
                return []

            distances, indices = self.idx_objects.search(vector_np, top_k)

            for dist, idx in zip(distances[0], indices[0]):
                if idx == -1:
                    continue

                str_idx = str(idx)
                raw_score = float(dist)

                # Guard: meta key might be missing
                if str_idx not in self.meta_objects:
                    continue

                url = self.meta_objects[str_idx]["url"]

                if raw_score >= min_score and url not in seen_urls:
                    results.append({
                        "url": url,
                        "score": raw_score,
                        "img_score": raw_score,
                        "txt_score": 0.0,
                        "caption": "🎯 Visual & Semantic Match"
                    })
                    seen_urls.add(url)

        # Sort highest confidence first
        results.sort(key=lambda x: x["score"], reverse=True)
        return results