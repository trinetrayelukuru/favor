"""Package editable Favor sources with no local state or provider configuration."""
from pathlib import Path
import runpy
from zipfile import ZipFile, ZIP_DEFLATED

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent
APP = runpy.run_path(str(SCRIPTS / 'package-preview.py'))
# A source archive should work on machines without Git or a .git directory.
SOURCES = ['frontend/' + path for path in APP['FILES'].values()] + """
.gitattributes
.gitignore
README.md
backend/README.md
backend/auth.mjs
backend/migrations/0001_groups.sql
backend/migrations/0002_social.sql
backend/social.mjs
backend/worker.mjs
docs/guide.md
docs/images/cover.svg
docs/images/group.png
docs/images/handover.png
docs/images/map.png
docs/images/privacy.png
docs/images/tasks.png
docs/images/welcome.png
docs/react-bits.md
scripts/make-icons.cjs
scripts/package-preview.py
scripts/package-source.py
scripts/package-worker.py
scripts/public-files.json
tests/backend/backend-test.mjs
tests/backend/connected-qa.cjs
tests/backend/fixture.mjs
tests/backend/live-qa.cjs
tests/backend/redirect.capnp
tests/backend/redirect.mjs
tests/backend/social-test.mjs
tests/browser/brand-qa.cjs
tests/browser/browser-pipe.py
tests/browser/browser-qa.cjs
tests/browser/ember-qa.cjs
tests/browser/gesture-qa.cjs
tests/browser/groups-qa.cjs
tests/browser/keyboard-qa.cjs
tests/browser/launch-qa.cjs
tests/browser/mobile-qa.cjs
tests/browser/paper-qa.cjs
tests/browser/rotate-qa.cjs
tests/browser/surfaces-qa.cjs
tests/browser/vault-qa.cjs
tests/browser/world-qa.cjs
tests/unit/groups-test.cjs
tests/unit/mobile-test.cjs
tests/unit/model-test.cjs
wrangler.example.toml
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
