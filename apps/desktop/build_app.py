import os
import subprocess
import sys


def run_cmd(cmd: str, cwd=None):
    print(f"Running: {cmd}")
    result = subprocess.run(cmd, shell=True, cwd=cwd)
    if result.returncode != 0:
        print(f"Error executing: {cmd}")
        sys.exit(1)


def main():
    print("=== Building Frontend ===")
    if not os.path.exists("node_modules"):
        run_cmd("npm install")
    run_cmd("npm run build")

    frontend_dist = os.path.join("apps", "web", "dist")
    if not os.path.exists(frontend_dist) and not os.path.exists("dist"):
        print(f"Frontend build failed: '{frontend_dist}' folder not found.")
        sys.exit(1)

    print("=== Building Backend API ===")
    import importlib.util

    if importlib.util.find_spec("PyInstaller") is None:
        print("PyInstaller not found, installing...")
        run_cmd("pip install pyinstaller")

    # Building PyInstaller command
    # - --noconfirm: overwrite exit path
    # - --onefile: build a single executable file
    # - --add-data: Include static frontend files and materials json
    # Note: On Windows it's dist;dist, on Linux/Mac it's dist:dist
    separator = ";" if sys.platform.startswith("win") else ":"
    pyinstaller_cmd = (
        f"pyinstaller --noconfirm --onefile --clean "
        f"--name tydex_polarization "
        f'--add-data "apps/web/dist{separator}dist" '
        f'--add-data "core/polarization_engine/materials{separator}core/polarization_engine/materials" '
        f"core/api/main.py"
    )

    run_cmd(pyinstaller_cmd)

    print("=== Build Complete ===")

    # Verify executable exists and is of a reasonable size
    exe_name = "tydex_polarization.exe" if sys.platform.startswith("win") else "tydex_polarization"
    exe_path = os.path.join("dist", exe_name)

    if not os.path.exists(exe_path):
        print(f"ERROR: Executable not found at {exe_path}")
        sys.exit(1)

    exe_size = os.path.getsize(exe_path)
    size_mb = exe_size / (1024 * 1024)
    print(f"Executable size: {size_mb:.2f} MB")

    if size_mb < 10:
        print(
            f"WARNING: Executable size seems too small ({size_mb:.2f} MB). Expected > 10MB due to SciPy/bundled assets."
        )

    print(f"SUCCESS: Executable verified at {exe_path}")

    # Run a test execution to check for basic runtime errors
    print("=== Testing Executable ===")
    try:
        test_result = subprocess.run(
            [exe_path, "--test"], capture_output=True, text=True, timeout=15
        )
        if test_result.returncode == 0:
            print("SUCCESS: Executable runs without errors.")
        else:
            print(f"WARNING: Executable returned non-zero exit code: {test_result.returncode}")
            print(f"STDOUT: {test_result.stdout}")
            print(f"STDERR: {test_result.stderr}")
    except subprocess.TimeoutExpired:
        print("WARNING: Executable did not respond within timeout.")
    except Exception as e:
        print(f"ERROR: Failed to test executable: {e}")

    print("Check the 'dist' directory for the output file.")


if __name__ == "__main__":
    main()
