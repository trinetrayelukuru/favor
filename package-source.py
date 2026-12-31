"""Package editable Favor sources with no local state or provider configuration."""
from pathlib import Path
import runpy
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
APP = runpy.run_path(str(ROOT / 'package-preview.py'))
SOURCES = APP['FILES'] + """
config/assets.ts sync-assets.cjs package-preview.py package-source.py BITS.md
README.md docs/guide.md CAMPUS.md .gitattributes
docs/images/cover.svg docs/images/welcome.png docs/images/map.png docs/images/tasks.png
docs/images/group.png docs/images/privacy.png docs/images/handover.png
backend/tests/redirect.mjs backend/tests/redirect.capnp world-qa.cjs make-icons.cjs
backend/README.md backend/package-worker.py backend/worker.mjs backend/auth.mjs
backend/social.mjs backend/migrations/0001_groups.sql backend/migrations/0002_social.sql
backend/tests/fixture.mjs backend/tests/backend-test.mjs backend/tests/connected-qa.cjs
backend/tests/social-test.mjs backend/tests/live-qa.cjs wrangler.example.toml
browser-qa.cjs browser-pipe.py launch-qa.cjs keyboard-qa.cjs surfaces-qa.cjs test.js groups-test.cjs mobile-test.cjs
paper-qa.cjs ember-qa.cjs mobile-qa.cjs groups-qa.cjs rotate-qa.cjs gesture-qa.cjs
brand-qa.cjs vault-qa.cjs .gitignore
""".split()

if __name__ == '__main__':
    APP['package']()
    output = ROOT / 'dist' / 'favor-source.zip'
    if output.resolve() != output:
        raise ValueError('Redirected output path')
    with ZipFile(output, 'w', compression=ZIP_DEFLATED) as archive:
        for name in sorted(SOURCES):
            path = ROOT / name
            if path.resolve() != path or not path.is_file():
                raise ValueError(name)
            archive.write(path, name)
    with ZipFile(output) as archive:
        assert archive.testzip() is None
        assert sorted(archive.namelist()) == sorted(SOURCES)
        assert all(archive.read(name) == (ROOT / name).read_bytes() for name in SOURCES)
        print('Verified', len(archive.namelist()), 'source entries in', output.name)
