# src/models.py
import torch
from PIL import Image
from transformers import AutoProcessor, AutoModel
from ultralytics import YOLO

class AIModelManager:
    def __init__(self):
        # Load SigLIP (Vision & Text Encoder)
        self.processor = AutoProcessor.from_pretrained("google/siglip-base-patch16-224",use_fast=False)
        self.model = AutoModel.from_pretrained("google/siglip-base-patch16-224")
        self.model.eval() # Set to evaluation mode
        
        # Load YOLOv11 (Nano version for speed)
        self.yolo = YOLO('yolov8n.pt') # Will auto-download the tiny weights

    def encode_image(self, image: Image.Image):
        """Converts a PIL Image into a vector."""
        inputs = self.processor(images=image, return_tensors="pt")
        with torch.no_grad():
            outputs = self.model.get_image_features(**inputs)
            
            # Extract the raw tensor from the output object
            if hasattr(outputs, 'image_embeds'):
                image_features = outputs.image_embeds
            elif hasattr(outputs, 'pooler_output'):
                image_features = outputs.pooler_output
            else:
                image_features = outputs
                
        return image_features.flatten().numpy()

    def encode_text(self, text: str):
        """Converts a text string into a vector."""
        inputs = self.processor(text=text, return_tensors="pt", padding="max_length")
        with torch.no_grad():
            outputs = self.model.get_text_features(**inputs)

            # Hugging Face quirk: Extract the raw tensor from the             output object
            if hasattr(outputs, 'text_embeds'):
                text_features = outputs.text_embeds
            elif hasattr(outputs, 'pooler_output'):
                text_features = outputs.pooler_output
            else:
                text_features = outputs
                
        return text_features.flatten().numpy()

    def get_crops_from_image(self, image: Image.Image):
        """Uses YOLO to find objects and returns a list of cropped PIL Images."""
        results = self.yolo(image, conf=0.5) # Only keep confident detections
        crops = []
        for result in results:
            for box in result.boxes.xyxy: # Get bounding box coordinates
                x1, y1, x2, y2 = map(int, box.tolist())
                cropped_img = image.crop((x1, y1, x2, y2))
                crops.append(cropped_img)
        return crops