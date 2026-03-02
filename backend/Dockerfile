# Use an official Python runtime
FROM python:3.10

# Set the working directory
WORKDIR /app

# Copy requirements and install them
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the backend code
COPY . .

# Create the temp directory and give it permission to save images
RUN mkdir -p temp_uploads
RUN chmod -R 777 temp_uploads

# Hugging Face requires apps to run on port 7860
EXPOSE 7860

# Start the FastAPI server
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]