const test=require('./browser-qa.cjs')
test('surfaces',[[390,844],[320,640],[844,390],[768,1024]],async({js,width,wait,snap,send,assess})=>{
 const transparency=async value=>{
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value}]})
  await wait(240)
 }
 await transparency('no-preference')
 await assess('ambient light','getComputedStyle(root).backgroundImage.includes("radial-gradient")')
 await assess('clear map','getComputedStyle(document.querySelector(".geoViewport")).filter==="none"')
 await assess('glass surfaces','getComputedStyle(document.querySelector("nav")).backdropFilter.includes("blur")')
 await snap('lit-map')
 for(const page of ['Tasks','Profile','New favor','Vault']){
  await js('go('+JSON.stringify(page)+');true')
  await wait(370)
  await assess(page+' fits','[root,...root.querySelectorAll("section,nav,header")].every(x=>x.scrollWidth<=x.clientWidth+2)')
  await assess(page+' title','getComputedStyle(document.querySelector("section h1")).fontSize==="28px"')
  await snap('lit-'+page.split(' ')[0])
 }
 await js("go('Profile');favorSettings.open('device');true")
 await wait(350)
 await snap('lit-settings')
 await assess('switch targets','[...document.querySelectorAll("dialog label.check")].every(x=>x.offsetHeight>=44)')
 await transparency('reduce')
 await assess('solid surface option','getComputedStyle(document.querySelector("dialog")).backdropFilter==="none"')
})
