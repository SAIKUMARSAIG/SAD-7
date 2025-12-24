import uvicorn
import os
import sys

if __name__ == "__main__":
    # Ensure the current directory is in sys.path so imports work
    current_dir = os.path.dirname(os.path.abspath(__file__))
    sys.path.append(current_dir)
    
    print("Starting Backend Server...")
    print(f"Working Directory: {current_dir}")
    print("Access via: http://localhost:8000")
    print("Docs via: http://localhost:8000/docs")
    
    # Run Uvicorn
    # Equivalent to: uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=8000, reload=True)
