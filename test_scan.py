import sys
import os
import json
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

sys.stdout.reconfigure(encoding='utf-8')

from backend.app import scan, ScanRequest

req = ScanRequest(age=28, glucose=200, bmi=33, blood_pressure=120, symptoms=[])
print("--- RUNNING SCAN ---")
result = scan(req)
print("--- SCAN RESULT ---")
print(json.dumps(result, ensure_ascii=False, indent=2))
