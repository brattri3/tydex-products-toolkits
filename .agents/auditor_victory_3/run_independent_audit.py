import ast
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
import urllib.request

dashboard_dir = Path(r"C:\GitHub\multi-agent-coordination-skill\assets\coordination\tools\dashboard")
sys.path.insert(0, str(dashboard_dir))

print("=== RUNNING FORENSIC INTEGRITY AUDIT ===")

# 1. AST Forensics: Inspect source files for facade patterns, dummy constants, hardcoded bypasses
source_files = ["parser.py", "mutator.py", "git_service.py", "components.py", "dashboard.py"]
violations = []

for sfile in source_files:
    fpath = dashboard_dir / sfile
    with open(fpath, "r", encoding="utf-8") as f:
        code = f.read()
    
    tree = ast.parse(code, filename=sfile)
    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef):
            # Check for dummy functions (only pass, return constant, or raise NotImplementedError)
            if len(node.body) == 1:
                stmt = node.body[0]
                if isinstance(stmt, ast.Pass):
                    violations.append(f"{sfile}: function '{node.name}' has empty pass body")
                elif isinstance(stmt, ast.Return) and isinstance(stmt.value, ast.Constant):
                    # Check if suspicious
                    if node.name not in ("render_status_badge", "render_type_badge", "render_role_badge"):
                        violations.append(f"{sfile}: function '{node.name}' returns constant: {stmt.value.value}")
                elif isinstance(stmt, ast.Raise) and isinstance(stmt.exc, ast.Call) and getattr(stmt.exc.func, "id", "") == "NotImplementedError":
                    violations.append(f"{sfile}: function '{node.name}' raises NotImplementedError")

print(f"AST Facade Scan Violations: {len(violations)}")
if violations:
    for v in violations:
        print("  -", v)
else:
    print("  [CLEAN] No dummy/facade implementations detected.")

# 2. Hardcoded test bypass detection
hardcoded_patterns = [
    r"pytest\.mark\.xfail",
    r"return True # mock",
    r"return \[\] # mock",
    r"if test_mode:",
    r"if os\.environ\.get\(['\"]TEST",
    r"if ['\"]PYTEST_CURRENT_TEST['\"] in os\.environ"
]

bypass_found = []
for sfile in source_files:
    fpath = dashboard_dir / sfile
    content = fpath.read_text(encoding="utf-8")
    for pat in hardcoded_patterns:
        if re.search(pat, content):
            bypass_found.append(f"{sfile} matches pattern {pat}")

print(f"Test Bypass Scan Violations: {len(bypass_found)}")
if bypass_found:
    for b in bypass_found:
        print("  -", b)
else:
    print("  [CLEAN] No test bypass hooks or mock shortcuts found.")

# 3. Dependency Audit (Benchmark Integrity Mode)
# Standard library + Streamlit + Pytest allowed. No 3rd party black-box markdown mutator or git wrapper packages (like gitpython, markdown-it, etc.)
imported_modules = set()
for sfile in source_files:
    fpath = dashboard_dir / sfile
    tree = ast.parse(fpath.read_text(encoding="utf-8"), filename=sfile)
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                imported_modules.add(alias.name.split('.')[0])
        elif isinstance(node, ast.ImportFrom):
            if node.module:
                imported_modules.add(node.module.split('.')[0])

print(f"Imported top-level modules: {sorted(list(imported_modules))}")
prohibited_libs = {"git", "gitpython", "markdown", "markdown_it", "mistune", "bs4", "pandas"}
found_prohibited = imported_modules.intersection(prohibited_libs)
if found_prohibited:
    print(f"  [VIOLATION] Prohibited external libraries imported: {found_prohibited}")
else:
    print("  [CLEAN] Benchmark mode satisfied: Pure Python tokenized implementation without external delegation.")

# 4. Streamlit Headless Runtime Test
print("=== TESTING STREAMLIT HEADLESS LAUNCH ===")
port = 8599
cmd = [
    "uv", "run", "--with", "streamlit", "streamlit", "run",
    str(dashboard_dir / "dashboard.py"),
    "--server.headless", "true",
    "--server.port", str(port),
    "--server.enableCORS", "false",
    "--server.enableXsrfProtection", "false"
]

proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
time.sleep(4)

try:
    health_url = f"http://localhost:{port}/_stcore/health"
    req = urllib.request.Request(health_url)
    with urllib.request.urlopen(req, timeout=5) as resp:
        health_status = resp.status
        health_body = resp.read().decode('utf-8')
    print(f"Streamlit Health Endpoint: HTTP {health_status} - {health_body}")

    main_url = f"http://localhost:{port}/"
    req2 = urllib.request.Request(main_url)
    with urllib.request.urlopen(req2, timeout=5) as resp2:
        main_status = resp2.status
        main_body = resp2.read().decode('utf-8')
    print(f"Streamlit Main Endpoint: HTTP {main_status} (Payload size: {len(main_body)} bytes)")
    assert health_status == 200
    assert main_status == 200
    assert len(main_body) > 1000
    print("  [PASS] Streamlit dashboard launched and served valid HTTP 200 payload.")
except Exception as e:
    print(f"  [FAIL] Streamlit launch test failed: {e}")
finally:
    proc.terminate()
    try:
        proc.wait(timeout=3)
    except Exception:
        proc.kill()

print("=== FORENSIC SUITE COMPLETED ===")
