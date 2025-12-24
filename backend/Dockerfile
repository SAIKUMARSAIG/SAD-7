FROM python:3.10-slim

WORKDIR /app

# Install system dependencies for face-recognition and mysql
RUN apt-get update && apt-get install -y \
    cmake \
    build-essential \
    libgl1-mesa-glx \
    libglib2.0-0 \
    default-libmysqlclient-dev \
    pkg-config \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements file (from the build context, which is the backend directory)
COPY requirements.txt .

# Install python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the backend code into a 'backend' directory to match the package structure
# The build context is 'backend', so this copies content of 'backend' to '/app/backend'
COPY . backend/

# Set PYTHONPATH to include /app so 'backend.app...' imports work
ENV PYTHONPATH=/app

# Expose port
EXPOSE 8000

# Command to run the application
# Matches the import structure: backend.app.main:app
CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
