"""Start the same-Wi-Fi HTTPS dashboard alongside the local API."""
import ipaddress
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent


def certificate(address):
    # The disposable signing key is removed after issuing the server certificate.
    folder = Path(os.environ["LOCALAPPDATA"]) / "AI Physio Coach" / address
    folder.mkdir(parents=True, exist_ok=True)
    openssl = shutil.which("openssl") or Path(os.environ["ProgramFiles"]) / "Git/usr/bin/openssl.exe"
    if not Path(openssl).is_file():
        sys.exit("Install Git for Windows or add openssl.exe to PATH, then restart mobile mode.")

    def ssl(*args, **kwargs):
        return subprocess.run([str(openssl), *args], cwd=folder, **kwargs)

    if all((folder / name).exists() for name in ("phone-ca.crt", "server.pem", "server.key")):
        if ssl("x509", "-in", "server.pem", "-checkend", "86400", "-noout").returncode == 0:
            return folder
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        ca_key = str(Path(tmp) / "ca.key")
        csr = str(Path(tmp) / "server.csr")
        extensions = Path(tmp) / "extensions.cnf"
        extensions.write_text(f"subjectAltName=IP:{address}\nbasicConstraints=critical,CA:FALSE\n"
                              "keyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n")
        ssl("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-sha256", "-days", "365",
            "-subj", "/CN=AI Physio Coach phone access", "-addext", "basicConstraints=critical,CA:TRUE,pathlen:0",
            "-addext", "keyUsage=critical,keyCertSign", "-keyout", ca_key, "-out", "phone-ca.crt", check=True)
        ssl("req", "-newkey", "rsa:2048", "-nodes", "-subj", f"/CN={address}",
            "-keyout", "server.key", "-out", csr, check=True)
        ssl("x509", "-req", "-in", csr, "-CA", "phone-ca.crt", "-CAkey", ca_key, "-set_serial", "2",
            "-days", "180", "-sha256", "-extfile", str(extensions), "-out", "server.pem", check=True)
    return folder


def main():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as route:
        route.connect(("192.0.2.1", 9))
        default_address = route.getsockname()[0]
    address = str(ipaddress.IPv4Address(sys.argv[1] if len(sys.argv) > 1 else default_address))
    folder = certificate(address)
    print(f"Transfer only this public certificate to the phone and trust it:\n{folder / 'phone-ca.crt'}", flush=True)
    frontend = ROOT / "frontend"
    subprocess.run(["node", "node_modules/next/dist/bin/next", "build"], cwd=frontend, check=True)
    backend = None
    try:
        from urllib.request import urlopen
        from urllib.error import URLError
        import json
        try:
            with urlopen("http://127.0.0.1:8000/health", timeout=3) as response:
                if json.load(response).get("service") != "ai-physio-coach":
                    sys.exit("Port 8000 is being used by another application.")
        except URLError as error:
            if not isinstance(error.reason, ConnectionRefusedError):
                raise
            backend = subprocess.Popen([sys.executable, "-m", "uvicorn", "backend.app.main:app"], cwd=ROOT)
        subprocess.run(["node", "mobile.mjs", address, str(folder)], cwd=frontend, check=True)
    finally:
        if backend and backend.poll() is None:
            backend.terminate()
            backend.wait()


if __name__ == "__main__":
    main()

