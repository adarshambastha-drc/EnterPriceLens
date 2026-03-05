# main.py
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from typing import List
from PIL import Image
import os
import shutil
import uuid
import re
import inflect 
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

os.makedirs("static/uploads", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

print("Loading AI Models and Offline DB...")
ai = AIModelManager()
db = LocalDB()
p = inflect.engine() 
print("Ready!")

os.makedirs("temp_uploads", exist_ok=True)

def standardize_category_name(name: str) -> str:
    clean_name = name.strip().lower()
    clean_name = re.sub(r'\s+', '_', clean_name)
    clean_name = re.sub(r'[^\w\s]', '', clean_name)
    singular_name = p.singular_noun(clean_name)
    return singular_name if singular_name else clean_name

# --- NEW: Prevent URL 404s by cleaning the filename ---
def sanitize_filename(filename: str) -> str:
    """Removes spaces and special characters from uploaded files."""
    clean_name = re.sub(r'\s+', '_', filename) # Replace spaces with underscores
    clean_name = re.sub(r'[^\w\.\-]', '', clean_name) # Remove weird characters
    return clean_name

@app.post("/api/upload")
async def upload_new_images(files: List[UploadFile] = File(...), folder_name: str = Form(...)):
    uploaded_urls = []
    standardized_folder = standardize_category_name(folder_name)
    
    try:
        for file in files:
            safe_filename = sanitize_filename(file.filename)
            temp_path = f"temp_uploads/{safe_filename}"
            
            with open(temp_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
                
            unique_filename = f"{uuid.uuid4()}_{safe_filename}"
            image_url = db.save_image_locally(temp_path, unique_filename, standardized_folder)
            
            # The new master function extracts EVERYTHING (All faces, all objects)
            vectors_to_save = ai.process_image(temp_path, is_query=False)
            
            for vec_dict in vectors_to_save:
                image_id = str(uuid.uuid4())
                db.add_vector(vec_dict, image_url, image_id)
            
            os.remove(temp_path)
            uploaded_urls.append(image_url)
            
        return {"message": "Success!", "urls": uploaded_urls}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/search")
async def search_database(file: UploadFile = File(...)):
    try:
        safe_filename = sanitize_filename(file.filename)
        temp_path = f"temp_uploads/query_{safe_filename}"
        
        with open(temp_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # The master function analyzes the query image
        vectors_to_search = ai.process_image(temp_path, is_query=True)
        
        all_results = []
        for vec_dict in vectors_to_search:
            results = db.search(vec_dict, top_k=10)
            all_results.extend(results)
            
        os.remove(temp_path)
        
        # Deduplicate results (show the highest score if an image matched multiple times)
        unique_results = {}
        for r in all_results:
            url = r["url"]
            if url not in unique_results or r["score"] > unique_results[url]["score"]:
                unique_results[url] = r
                
        final_results = sorted(unique_results.values(), key=lambda x: x["score"], reverse=True)
        
        return {"results": final_results[:10]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@app.get("/api/categories")
async def get_categories():
    try:
        folders = [f.name for f in os.scandir("static/uploads") if f.is_dir()]
        return {"categories": folders}
    except Exception as e:
        return {"categories": []}