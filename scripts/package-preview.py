"""Package Favor's public Android web preview without serving or uploading it."""
import argparse
import json
import re
import zipfile
from io import BytesIO
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent
FRONTEND = ROOT / "frontend"
OUTPUT = ROOT / "dist" / "favor-android-preview.zip"
# One manifest is shared by the packager and isolated browser tests.
# Keys are the original public paths. Values are relative to frontend/.
FILES = json.loads((SCRIPTS / "public-files.json").read_text(encoding="utf8"))

# The preview is public if uploaded. Asking search engines not to index it is
# not access control. The static files contain no per-browser records.
HEADERS = b"""/*
  X-Robots-Tag: noindex, nofollow
  Referrer-Policy: same-origin
  Permissions-Policy: geolocation=(self), camera=(), microphone=()
  X-Frame-Options: DENY
  Cache-Control: no-cache
"""


def package(worker_assets=False):
    assets = {"_headers": HEADERS}
    for name, relative in FILES.items():
        if not all(re.fullmatch(r"[\w-]+(?:/[\w-]+)*\.[\w-]+", part) for part in (name, relative)):
            raise ValueError("Invalid asset path")
        source = FRONTEND / relative
        if source.resolve() != source or not source.is_file():
            raise ValueError(f"Missing or redirected asset: {name}")
        data = source.read_bytes()
        if not name.endswith(".png"):
            text = data.decode("utf-8")
            if re.search(r"(?i)(?:[a-z]:[/\\]Users[/\\]|-----BEGIN .*PRIVATE KEY|(?:ghp_|github_pat_|sb_secret_|sk_live_)[a-z0-9_]+|https?://[^/\s]+@)", text):
                raise ValueError(f"Review potential private data in {name}")
        assets[name] = data

    html = assets["index.html"].decode("utf-8")
    links = re.findall(r"""(?:src|href)\s*=\s*['"]([^'"]+)""", html)
    manifest = json.loads(assets["loop.webmanifest"])
    links += [manifest["start_url"]] + [item["src"] for item in manifest["icons"]]
    for link in links:
        # The opening map reuses two local SVG paths. Each reference must
        # resolve once in this document. All files still use the allowlist.
        if link in {"#land", "#pinCut"} and html.count(f'<path id="{link[1:]}"') == 1:
            continue
        if link.split("?")[0].removeprefix("./") not in assets:
            raise ValueError(f"Unexpected entry point dependency: {link}")

    buffer = BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for name, data in sorted(assets.items()):
            archive.writestr(zipfile.ZipInfo(name), data, zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(buffer) as archive:
        if archive.testzip() or set(archive.namelist()) != set(assets):
            raise ValueError("Invalid archive")
        for name in assets:
            if archive.read(name) != assets[name]:
                raise ValueError(f"Archive mismatch: {name}")

    if worker_assets:
        # Use a separate allowlisted folder for the Worker's public assets.
        # Never point the static binding at the repository or backend source.
        public = ROOT / "dist" / "public"
        if public.resolve() != public:
            raise ValueError("Refusing a redirected asset directory")
        public.mkdir(parents=True, exist_ok=True)
        for existing in public.rglob("*"):
            name = existing.relative_to(public).as_posix()
            if existing.resolve() != existing or (name not in assets and name != "config"):
                raise ValueError(f"Unexpected path under dist/public: {name}")
        for name, data in assets.items():
            target = public / name
            target.parent.mkdir(exist_ok=True)
            target.write_bytes(data)
            if target.read_bytes() != data:
                raise ValueError(f"Asset mismatch: {name}")
        print(f"Verified {len(assets)} Worker assets in dist/public")
        return

    OUTPUT.parent.mkdir(exist_ok=True)
    if OUTPUT.resolve() != OUTPUT:
        raise ValueError("Refusing to write through a redirected output path")
    OUTPUT.write_bytes(buffer.getvalue())
    print(f"Verified {len(assets)} entries, {OUTPUT.stat().st_size} bytes in {OUTPUT.name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--worker-assets", action="store_true", help="prepare dist/public instead of a ZIP")
    parser.add_argument("--serve", action="store_true", help="serve the allowlisted app on 127.0.0.1:8000")
    args = parser.parse_args()
    package(args.worker_assets or args.serve)
    if args.serve:
        from functools import partial
        from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

        handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / 'dist' / 'public'))
        with ThreadingHTTPServer(('127.0.0.1', 8000), handler) as server:
            print("Open http://127.0.0.1:8000/ · Ctrl+C to stop", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
