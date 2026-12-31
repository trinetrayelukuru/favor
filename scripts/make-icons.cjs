// Render the original envelope drawing inside Android's maskable safe area.
// From the repo root, run node scripts/make-icons.cjs with the Windows QA prerequisites.
const fs=require('node:fs')
require('../tests/browser/browser-qa.cjs')('icons',[[390,844]],async({js,check})=>{
 for(const size of [192,512]){
  const encoded=await js(`(async()=>{
   const image=new Image()
   image.src='./ember.svg'
   await image.decode()
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=${size}
   const ctx=canvas.getContext('2d')
   ctx.fillStyle='#090a19'
   ctx.fillRect(0,0,${size},${size})
   ctx.scale(${size}/100,${size}/100)
   ctx.drawImage(image,14,17.6,72,64.8)
   return canvas.toDataURL('image/png').split(',')[1]
  })()`)
  const data=Buffer.from(encoded,'base64')
  check('icon size '+size,data.readUInt32BE(16)===size&&data.readUInt32BE(20)===size)
  fs.writeFileSync(require('node:path').join(__dirname,'../frontend/images/favor-'+size+'.png'),data)
 }
})
