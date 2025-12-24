import sys
import os
import traceback

sys.path.append(os.getcwd())

with open("backend_error.log", "w") as f:
    try:
        print("Attempting to import backend.app.main...")
        from backend.app.main import app
        f.write("Import Successful")
        print("Import Successful")
    except:
        traceback.print_exc(file=f)
        print("Import Failed - check backend_error.log")
