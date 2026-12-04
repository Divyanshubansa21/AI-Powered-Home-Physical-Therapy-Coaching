"""Run the local API and dashboard together from the project environment."""
from pathlib import Path
import socket
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parent


def main():
    for port in (3000, 8000):
        with socket.socket() as probe:
            try:
                probe.bind(("127.0.0.1", port))
            except OSError:
                sys.exit(f"Port {port} is in use. Close the previous server before restarting.")

    commands = [
        ([sys.executable, "-m", "uvicorn", "backend.app.main:app", "--port", "8000"], ROOT),
        (["node", "node_modules/next/dist/bin/next", "dev", "--hostname", "127.0.0.1",
          "--port", "3000"], ROOT / "frontend"),
    ]
    processes = []
    try:
        for args, cwd in commands:
            processes.append(subprocess.Popen(args, cwd=cwd))
        print("Dashboard at http://localhost:3000. Press Ctrl+C to stop.", flush=True)
        while all(process.poll() is None for process in processes):
            time.sleep(0.5)
        return next(process.returncode for process in processes if process.returncode is not None)
    except KeyboardInterrupt:
        return 0
    finally:
        for process in processes:
            if process.poll() is None:
                process.terminate()
        for process in processes:
            process.wait()


if __name__ == "__main__":
    sys.exit(main())

