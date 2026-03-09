from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from typing import List
import os
import shutil
import uuid
import re
import inflect 
from urllib.parse import urlparse

import cloudinary
import cloudinary.uploader
import cloudinary.api
from pinecone import Pinecone, ServerlessSpec

from src.models import AIModelManager
from src.local_db import LocalDB

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

print("Loading AI Models and Local Sandbox DB...")
ai = AIModelManager()
db = LocalDB() 
p = inflect.engine() 
print("Ready!")

os.makedirs("temp_uploads", exist_ok=True)
os.makedirs("saved_images", exist_ok=True)

# Mount the local folder so the React UI can see the uploaded images in Guest Mode
app.mount("/saved_images", StaticFiles(directory="saved_images"), name="saved_images")

def standardize_category_name(name: str) -> str:
    clean_name = name.strip().lower()
    clean_name = re.sub(r'\s+', '_', clean_name)
    clean_name = re.sub(r'[^\w\s]', '', clean_name)
    singular_name = p.singular_noun(clean_name)
    return singular_name if singular_name else clean_name

def sanitize_filename(filename: str) -> str:
    clean_name = re.sub(r'\s+', '_', filename)
    clean_name = re.sub(r'[^\w\.\-]', '', clean_name)
    return clean_name

def get_cloudinary_creds(env_url: str):
    """Parses the Cloudinary Environment URL into usable API credentials safely."""
    parsed = urlparse(env_url)
    return {
        "api_key": parsed.username,
        "api_secret": parsed.password,
        "cloud_name": parsed.hostname
    }


# ==========================================
# 1. VERIFY KEYS & AUTO-BUILD INDEXES
# ==========================================
@app.post("/api/verify-keys")
async def verify_keys(pinecone_key: str = Form(""), cloudinary_url: str = Form("")):
    # 1. Test Cloudinary
    if cloudinary_url:
        try:
            creds = get_cloudinary_creds(cloudinary_url)
            cloudinary.api.ping(**creds)
        except Exception as e:
            raise HTTPException(status_code=400, detail="Invalid Cloudinary Environment URL.")

    # 2. Test Pinecone & Auto-Build Indexes
    if pinecone_key:
        try:
            pc = Pinecone(api_key=pinecone_key)
            existing_indexes = [index.name for index in pc.list_indexes()]

            # Build Object Index (1536 Dimensions for SigLIP + DINOv2)
            if "lens-objects" not in existing_indexes:
                pc.create_index(
                    name="lens-objects",
                    dimension=1536,
                    metric="cosine",
                    spec=ServerlessSpec(cloud="aws", region="us-east-1")
                )

            # Build Face Index (512 Dimensions for GhostFaceNet)
            if "lens-faces" not in existing_indexes:
                pc.create_index(
                    name="lens-faces",
                    dimension=512,
                    metric="cosine",
                    spec=ServerlessSpec(cloud="aws", region="us-east-1")
                )
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Pinecone Error: {str(e)}")

    return {"message": "Keys verified and Indexes Built!"}


# ==========================================
# 2. DYNAMIC UPLOAD (Pro vs Guest)
# ==========================================
@app.post("/api/upload")
async def upload_new_images(
    files: List[UploadFile] = File(...), 
    folder_name: str = Form(...), 
    detect_faces: bool = Form(True),
    user_pinecone_key: str = Form(""),
    user_cloudinary_url: str = Form("")
):
    uploaded_urls = []
    standardized_folder = standardize_category_name(folder_name)
    
    is_pro_mode = bool(user_pinecone_key and user_cloudinary_url)

    try:
        if is_pro_mode:
            pc = Pinecone(api_key=user_pinecone_key)
            idx_objects = pc.Index("lens-objects")
            idx_faces = pc.Index("lens-faces")
            cld_creds = get_cloudinary_creds(user_cloudinary_url)

        for file in files:
            safe_filename = sanitize_filename(file.filename)
            temp_path = f"temp_uploads/{safe_filename}"
            with open(temp_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
                
            # --- 1. UPLOAD IMAGE ---
            if is_pro_mode:
                upload_result = cloudinary.uploader.upload(temp_path, folder=standardized_folder, **cld_creds)
                image_url = upload_result.get("secure_url")
                uploaded_urls.append(image_url)
            else:
                local_url = db.upload_image(temp_path, standardized_folder)
                image_url = local_url 
                uploaded_urls.append(f"http://127.0.0.1:8000/{local_url}")
            
            # --- 2. EXTRACT VECTORS ---
            vectors_to_save = ai.process_image(temp_path, is_query=False, detect_faces=detect_faces)
            
            # --- 3. SAVE VECTORS ---
            for vec_dict in vectors_to_save:
                image_id = str(uuid.uuid4())
                
                if is_pro_mode:
                    vec_list = vec_dict["vector"].tolist() if hasattr(vec_dict["vector"], "tolist") else vec_dict["vector"]
                    target_idx = idx_faces if vec_dict["type"] == "face" else idx_objects
                    
                    target_idx.upsert(
                        vectors=[{
                            "id": image_id, 
                            "values": vec_list, 
                            "metadata": {"url": image_url, "folder": standardized_folder}
                        }]
                    )
                else:
                    db.add_vector(vec_dict, image_url, image_id)
            
            os.remove(temp_path)
            
        return {"message": "Success!", "urls": uploaded_urls}
    except Exception as e:
        print(f"Upload Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# 3. DYNAMIC SEARCH (Pro vs Guest)
# ==========================================
@app.post("/api/search")
async def search_database(
    file: UploadFile = File(...), 
    detect_faces: bool = Form(True),
    user_pinecone_key: str = Form(""),
    user_cloudinary_url: str = Form("")
):
    try:
        safe_filename = sanitize_filename(file.filename)
        temp_path = f"temp_uploads/query_{safe_filename}"
        
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        vectors_to_search = ai.process_image(temp_path, is_query=True, detect_faces=detect_faces)
        os.remove(temp_path)
        
        is_pro_mode = bool(user_pinecone_key)
        if is_pro_mode:
            pc = Pinecone(api_key=user_pinecone_key)
            idx_objects = pc.Index("lens-objects")
            idx_faces = pc.Index("lens-faces")

        all_results = []
        
        for vec_dict in vectors_to_search:
            if is_pro_mode:
                vec_list = vec_dict["vector"].tolist() if hasattr(vec_dict["vector"], "tolist") else vec_dict["vector"]
                target_idx = idx_faces if vec_dict["type"] == "face" else idx_objects
                
                res = target_idx.query(vector=vec_list, top_k=10, include_metadata=True)
                for match in res.get("matches", []):
                    caption = "👤 Verified Identity (PRO)" if vec_dict["type"] == "face" else "🎯 Object Match (PRO)"
                    if vec_dict["type"] != "face" and "folder" in match["metadata"]:
                        caption = match["metadata"]["folder"]

                    all_results.append({
                        "url": match["metadata"].get("url", ""),
                        "score": match["score"],
                        "caption": caption
                    })
            else:
                results = db.search(vec_dict, top_k=10)
                all_results.extend(results)
            
        unique_results = {}
        for r in all_results:
            url = r["url"]
            if url not in unique_results or r["score"] > unique_results[url]["score"]:
                unique_results[url] = r
                
        final_results = sorted(unique_results.values(), key=lambda x: x["score"], reverse=True)
        
        return {"results": final_results[:10]}
    except Exception as e:
        print(f"Search Error: {str(e)}") 
        raise HTTPException(status_code=500, detail=str(e))
    

# ==========================================
# 4. FETCH LOCAL FOLDERS (Dynamic POST)
# ==========================================
@app.post("/api/categories")
async def get_categories(user_cloudinary_url: str = Form("")):
    try:
        if user_cloudinary_url:
            # Pro Mode: Fetch Cloudinary Folders
            creds = get_cloudinary_creds(user_cloudinary_url)
            result = cloudinary.api.root_folders(**creds)
            folders = [f["name"] for f in result.get("folders", [])]
            return {"categories": folders}
        else:
            # Guest Mode: Fetch Local Folders
            if not os.path.exists("saved_images"):
                return {"categories": []}
            folders = [f.name for f in os.scandir("saved_images") if f.is_dir()]
            return {"categories": folders}
    except Exception as e:
        print(f"Category Fetch Error: {e}")
        return {"categories": []}