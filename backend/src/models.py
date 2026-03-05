# src/models.py
import torch
import cv2
import numpy as np
from PIL import Image
from transformers import AutoProcessor, AutoModel, AutoImageProcessor
from ultralytics import YOLO
import torch.nn.functional as F
from deepface import DeepFace

class AIModelManager:
    def __init__(self):
        self.device = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else "cpu")
        print(f"Loading models onto: {self.device.upper()}...")

        self.siglip_processor = AutoProcessor.from_pretrained("google/siglip-base-patch16-224", use_fast=False)
        self.siglip_model = AutoModel.from_pretrained("google/siglip-base-patch16-224").to(self.device)
        self.siglip_model.eval()

        self.dinov2_processor = AutoImageProcessor.from_pretrained('facebook/dinov2-base')
        self.dinov2_model = AutoModel.from_pretrained('facebook/dinov2-base').to(self.device)
        self.dinov2_model.eval()
        
        self.yolo = YOLO('yolo11n-seg.pt')

    # ... (Keep your __init__ function exactly the same) ...

    def process_image(self, image_path: str, is_query=False):
        """Master function: Extracts EVERY face and EVERY object from an image."""
        extracted_vectors = []
        original_img_pil = Image.open(image_path).convert('RGB')
        img_np = np.array(original_img_pil)
        
        # ==========================================
        # LANE 1: THE FACE LANE (Handles Group Photos)
        # ==========================================
        try:
            # UPGRADE: GhostFaceNet (State of the Art for difficult faces)
            face_objs = DeepFace.represent(
                img_path=img_np, 
                model_name="GhostFaceNet", 
                detector_backend="retinaface", 
                enforce_detection=True,
                align=True
            )
            
            # THE FIX: Loop through EVERY face found in the photo!
            for index, face in enumerate(face_objs):
                face_vec = torch.tensor([face["embedding"]])
                face_vec = F.normalize(face_vec, p=2, dim=1)
                
                extracted_vectors.append({
                    "type": "face",
                    "vector": face_vec.flatten().numpy()
                })
                print(f"🟢 FACE {index+1} EXTRACTED: Added to Face Database.")
                
                # If searching, we usually only want to search using the largest/primary face
                if is_query: 
                    break 
                
        except ValueError:
            print("🟠 NO FACES DETECTED -> Moving to Objects.")

        # ==========================================
        # LANE 2: THE OBJECT LANE (Animals, Chairs, etc)
        # ==========================================
        results = self.yolo(image_path, conf=0.5)
        crops = [original_img_pil] # Always include the full image context
        
        for r in results:
            if r.masks is not None:
                for mask_xy in r.masks.xy:
                    polygon = np.array(mask_xy, dtype=np.int32)
                    if len(polygon) < 3: continue
                    x, y, w, h = cv2.boundingRect(polygon)
                    if w < 30 or h < 30: continue
                    cropped_img = original_img_pil.crop((x, y, x + w, y + h))
                    crops.append(cropped_img)
                    
        for crop in crops:
            with torch.no_grad():
                siglip_inputs = self.siglip_processor(images=crop, return_tensors="pt").to(self.device)
                siglip_out = self.siglip_model.get_image_features(**siglip_inputs)
                if hasattr(siglip_out, 'image_embeds'):
                    siglip_out = siglip_out.image_embeds
                elif isinstance(siglip_out, tuple):
                    siglip_out = siglip_out[0]
                siglip_vec = F.normalize(siglip_out, p=2, dim=1).cpu()
                
                dinov2_inputs = self.dinov2_processor(images=crop, return_tensors="pt").to(self.device)
                dinov2_out = self.dinov2_model(**dinov2_inputs)
                dinov2_vec = dinov2_out.last_hidden_state[:, 0, :]
                dinov2_vec = F.normalize(dinov2_vec, p=2, dim=1).cpu()
                
                object_vec = torch.cat((siglip_vec, dinov2_vec), dim=1)
                object_vec = F.normalize(object_vec, p=2, dim=1)
                
            extracted_vectors.append({
                "type": "object",
                "vector": object_vec.flatten().numpy()
            })
            
        return extracted_vectors