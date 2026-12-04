"""Build and sign a local APK using a JDK and Android SDK build tools."""
import argparse
import os
from pathlib import Path
import secrets
import subprocess
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

parser = argparse.ArgumentParser()
parser.add_argument("--jdk", required=True, type=Path)
parser.add_argument("--tools", required=True, type=Path)
parser.add_argument("--platform", required=True, type=Path, help="Path to android.jar")
args = parser.parse_args()
here = Path(__file__).resolve().parent
root = here.parents[1]
assets = root / "frontend/public/standalone"
release = root / "release"
release.mkdir(exist_ok=True)
output = release / "Physio-Coach.apk"
env = {**os.environ, "JAVA_HOME":str(args.jdk)}
java = args.jdk / "bin/java.exe"
def run(*cmd):
    subprocess.run(list(map(str,cmd)),check=True,env=env)

# Retain the project's local signing identity so updates can keep device history.
identity = Path(os.environ["LOCALAPPDATA"]) / "AI Physio Coach" / "android-signing"
identity.mkdir(parents=True, exist_ok=True)
key = identity / "physio.p12"
password = identity / "password"
if not key.exists():
    password.write_text(secrets.token_urlsafe(36), encoding="ascii")
    run(args.jdk/"bin/keytool.exe","-genkeypair","-keystore",key,"-storetype","PKCS12",
        "-storepass:file",password,"-alias","physio","-keyalg","RSA","-keysize","3072",
        "-validity","10000","-dname","CN=Physio Coach local builds")
with tempfile.TemporaryDirectory() as temp:
    work = Path(temp)
    classes = work/"classes"
    classes.mkdir()
    run(args.tools/"aapt2.exe","compile","--dir",here/"res","-o",work/"resources.zip")
    raw = work/"raw.apk"
    run(args.tools/"aapt2.exe","link","-I",args.platform,"--manifest",here/"AndroidManifest.xml",
        "-o",raw,"-A",assets,work/"resources.zip")
    run(args.jdk/"bin/javac.exe","--release","8","-classpath",args.platform,
        "-d",classes,*sorted((here/"src").rglob("*.java")))
    run(java,"-cp",args.tools/"lib/d8.jar","com.android.tools.r8.D8","--release","--min-api","26",
        "--lib",args.platform,"--output",work,*sorted(classes.rglob("*.class")))
    with ZipFile(raw,"a",compression=ZIP_DEFLATED) as apk:
        apk.write(work/"classes.dex","classes.dex")
    run(args.tools/"zipalign.exe","-f","4",raw,work/"aligned.apk")
    signer = args.tools/"lib/apksigner.jar"
    run(java,"-jar",signer,"sign","--ks",key,"--ks-pass","file:"+str(password),"--ks-key-alias","physio",
        "--v4-signing-enabled","false","--out",work/"signed.apk",work/"aligned.apk")
    run(java,"-jar",signer,"verify","--verbose",work/"signed.apk")
    import shutil
    shutil.copy2(work/"signed.apk",output)
print(output)

