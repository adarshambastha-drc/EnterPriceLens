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
        
        # --- LOAD OR CREATE FACES INDEX (512-D) ---
        if os.path.exists(self.faces_index_file):
            self.idx_faces = faiss.read_index(self.faces_index_file)
        else:
            self.idx_faces = faiss.IndexFlatIP(512)
            
        # --- LOAD OR CREATE OBJECTS INDEX (1536-D) ---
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
        
        # Add to the correct lane
        if data_dict["type"] == "face":
            faiss_id = self.idx_faces.ntotal 
            self.idx_faces.add(vector_np)
            self.meta_faces[str(faiss_id)] = {"url": image_url}
        else:
            faiss_id = self.idx_objects.ntotal 
            self.idx_objects.add(vector_np)
            self.meta_objects[str(faiss_id)] = {"url": image_url}
            
        # --- SAVE TO DISK ---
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
            if self.idx_faces.ntotal == 0: return []
            distances, indices = self.idx_faces.search(vector_np, top_k)
            
            # 0.35 is the strict raw baseline for ArcFace Cosine Similarity
            RAW_THRESHOLD = 0.35 
            
            for dist, idx in zip(distances[0], indices[0]):
                if idx != -1: 
                    str_idx = str(idx)
                    raw_score = float(dist)
                    url = self.meta_faces[str_idx]["url"]
                    
                    if raw_score >= RAW_THRESHOLD and url not in seen_urls:
                        # --- THE MATH CURVE ---
                        # Maps raw AI scores (0.35 - 1.0) to UI Percentages (75% - 99%)
                        ui_score = 0.75 + ((raw_score - RAW_THRESHOLD) / (1.0 - RAW_THRESHOLD)) * 0.24
                        ui_score = min(0.99, ui_score) # Cap at 99%
                        
                        results.append({
                            "url": url,
                            "score": ui_score,      # The beautiful UI Percentage
                            "img_score": raw_score, # Keep raw score for the debug flip-card
                            "txt_score": 0.0,
                            "caption": "👤 Verified Identity Match"
                        })
                        seen_urls.add(url)
                        
        else:
            # (Keep your existing Object Lane logic here)
            if self.idx_objects.ntotal == 0: return []
            distances, indices = self.idx_objects.search(vector_np, top_k)
            
            for dist, idx in zip(distances[0], indices[0]):
                if idx != -1: 
                    str_idx = str(idx)
                    raw_score = float(dist)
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
                        
        # Sort results so the highest scores are first
        results.sort(key=lambda x: x["score"], reverse=True)
        return results

        # Format results
        seen_urls = set()
        for dist, idx in zip(distances[0], indices[0]):
            if idx != -1: 
                str_idx = str(idx)
                score = float(dist)
                
                url = metadata[str_idx]["url"]
                
                # Filter by score and prevent duplicates
                if score >= min_score and url not in seen_urls:
                    results.append({
                        "url": url,
                        "score": score,
                        "img_score": score,
                        "txt_score": 0.0,
                        "caption": caption
                    })
                    seen_urls.add(url)
                    
        return results