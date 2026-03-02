# 🔍 AI-Powered Visual Search Engine (PhotoFinderV2)

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)
![Python](https://img.shields.io/badge/python-3670A0?style=for-the-badge&logo=python&logoColor=ffdd54)
![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)

A full-stack, AI-driven web application that allows users to upload images and perform semantic reverse-image searches. The application uses state-of-the-art computer vision models to convert images into vector embeddings, which are then queried against a cloud database for high-speed similarity matching.

**🔗 Live Demo:** [https://photofinderv2.vercel.app]  
**⚙️ API Endpoint:** [https://huggingface.co/spaces/AdarshDRC/visual-search-api/tree/main]

---

## ✨ Key Features

* **Semantic Visual Search:** Upload a reference image, and the AI will find visually and contextually similar images from the database.
* **Bulk Image Processing:** Upload multiple images simultaneously into organized categories/folders.
* **Dynamic Similarity Slider:** Filter search results in real-time by adjusting the minimum AI confidence threshold (e.g., strictly match at 90% or broadly match at 65%).
* **Cloud Storage & Vector DB:** Images are securely hosted on Cloudinary, while their mathematical representations (embeddings) are queried at lightning speed via Pinecone.
* **Responsive UI/UX:** Polished, glass-morphic React interface featuring a seamless Dark/Light mode toggle.

---

## 🏗️ Architecture & Tech Stack

### Frontend (User Interface)
* **Framework:** React (Vite)
* **Styling:** Custom CSS with CSS Variables for cross-component theming
* **Deployment:** Vercel

### Backend (API & AI Processing)
* **Framework:** Python 3.10 with FastAPI & Uvicorn
* **AI Models:**
  * **Google SigLIP** (`google/siglip-base-patch16-224`): Generates high-quality vector embeddings.
  * **YOLOv8** (`ultralytics`): Handles advanced object detection and image processing.
* **Deployment:** Docker container hosted on Hugging Face Spaces.

### Cloud Services
* **Pinecone:** Serverless vector database for storing and matching image embeddings.
* **Cloudinary:** Content Delivery Network (CDN) for storing actual image files.

---

## 🚀 Local Installation & Setup

If you want to run this project locally, follow these steps:

### 1. Clone the repository
```bash
git clone https://gitlab.com/your-username/photofinderv2.git
cd photofinderv2
```

### 2. Set up the Backend
Navigate to the backend folder, create a virtual environment, and install the required dependencies (including system-level graphics libraries for OpenCV):

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows use `venv\Scripts\activate`
pip install -r requirements.txt
```

#### Environment Variables (backend/.env)
Create a `.env` file in the backend directory with your cloud credentials:

```
PINECONE_API_KEY=your_pinecone_key
PINECONE_INDEX_NAME=visual-search
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
```

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

### 3. Set up the Frontend
Open a new terminal, navigate to the frontend folder, install dependencies, and start the development server:

```bash
cd frontend
npm install
npm run dev
```

---

## 📡 API Reference

### POST `/api/upload`
Accepts multiple image files and a `folder_name`.  
Processes the images through the AI model, uploads the raw files to Cloudinary, and stores the vector embeddings in Pinecone.

### POST `/api/search`
Accepts a single reference image.  
Returns a JSON array of matched images from the Pinecone database, ranked by similarity score.

---

## 🛠️ Deployment Notes

**Backend (Hugging Face Spaces):**  
Deployed via a custom Dockerfile. Ensure system dependencies like `libgl1` and `libglib2.0-0` are installed for OpenCV/YOLO compatibility. CORS middleware is configured to accept requests from the Vercel frontend.

**Frontend (Vercel):**  
Connected directly to the master branch of this GitLab repository for continuous integration and deployment.

---

**Developed by Adarsh**

---

### How to add this to GitLab:
1. Save this text in a file named `README.md`.
2. Open your terminal and run:
   ```bash
   git add README.md
   git commit -m "Added detailed project README"
   git push origin master
   ```
