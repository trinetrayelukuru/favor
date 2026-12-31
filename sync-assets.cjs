const fs=require('node:fs')
const source=fs.readFileSync('config/assets.ts','utf8')
new (require('node:vm').Script)(source)
fs.writeFileSync('config/assets.js',source)
