"""Assemble a standalone dashboard Worker with the reviewed public asset list."""
import base64
import json
from pathlib import Path
import runpy

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent
HERE = ROOT / 'backend'
preview = runpy.run_path(str(SCRIPTS / 'package-preview.py'))
preview['package'](worker_assets=True)
types = {'.css': 'text/css', '.js': 'text/javascript', '.html': 'text/html',
         '.svg': 'image/svg+xml', '.png': 'image/png', '.md': 'text/plain',
         '.webmanifest': 'application/manifest+json'}
assets = {}
for name in preview['FILES']:
    source = ROOT / 'dist' / 'public' / name
    assets['/' + name] = [types[source.suffix], base64.b64encode(source.read_bytes()).decode('ascii')]
headers = dict(line.strip().split(': ', 1) for line in preview['HEADERS'].decode().splitlines()[1:] if line.strip())
auth = (HERE / 'auth.mjs').read_text('utf8').replace('export ', '')
worker = (HERE / 'worker.mjs').read_text('utf8')
social = (HERE / 'social.mjs').read_text('utf8').split('\n',1)[1].replace('export ', '')
worker = worker.replace("import {live,photo,social} from './social.mjs'", '')
first, worker = worker.split('\n', 1)
if not first.endswith("from './auth.mjs'") or worker.count('env.ASSETS.fetch(request)') != 1:
    raise ValueError('Review Worker imports or asset binding before packaging.')
output = ROOT / 'dist' / 'favor-worker.mjs'
if output.resolve() != output:
    raise ValueError('Redirected output path')
source = auth + '\n' + social + '\n' + worker.replace('env.ASSETS.fetch(request)', 'publicFile(request,url)') + """
function publicFile(request,url){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405})
 const path=url.pathname==='/'?'/index.html':url.pathname
 const asset=publicFiles[path]
 if(!asset)return new Response('Not found',{status:404})
 const [type,encoded]=asset
 const bytes=request.method==='HEAD'?null:Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 return new Response(bytes,{headers:{...staticHeaders,'Content-Type':type+(type==='image/png'?'':'; charset=utf-8'),'X-Content-Type-Options':'nosniff'}})
}
"""
source += 'const staticHeaders=' + json.dumps(headers) + '\nconst publicFiles=' + json.dumps(assets) + '\n'
output.write_text(source,encoding='utf8')
print(f'Prepared {output.name} with {len(assets)} assets and server-side API. No deployment.')
