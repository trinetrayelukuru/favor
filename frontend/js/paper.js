// Original lettering, sketchbook ornaments and decorative text drawings for Favor.
;(()=>{
 const word='<svg class="signature" viewBox="0 0 116 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.4" aria-hidden="true"><path d="M11 42C10 28 11 3 20 4q5-1 6 5M3 22l19-3M39 22c-6-9-18 4-16 14 3 8 15-3 17-14l-1 16M47 19q3 12 7 19 6-8 11-22M78 18c-11-1-14 24-2 21 11-3 12-23 0-20M94 18l1 20c0-9 6-24 16-20"/></svg>'
 const trail='<svg class="trail" viewBox="0 0 334 90" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="M6 69c34-4 43-6 69-2m189-1q35-6 65 0M17 65l-1-23 15-14 16 15 1 20m-36-18 19-18 22 18m-27 19-1-16 10 1 1 14M42 34l-1-8h5v11M61 63l1-10m0 7-5-3m5 1 5-6"/><path d="M34 18c-12-2 5-6-6-10M72 63C109 55 111 82 144 62s-21-39-18-14c4 36 74 32 108 8s4-18 6-5c3 16 35 7 48 11" stroke-dasharray="2 6"/><path d="M297 57q-24-24-11-34c12-10 27 0 23 12-1 7-8 17-12 22Z" fill="#acdcbc"/><path d="M295 28c-8 4-2 12 4 9s3-11-4-9m21-7 5-4m-11-3 2-7m6 21 6 1"/><image href="./post.svg" width="62" height="58" x="154" y="14"/></svg>'
 const drawings={
  Vault:['      .----.     ','    /  __  \\    ','   |  (__)  |   ',' .-+--------+-. ',' |     ()     | ',' |     ||     | ',' \'------------\' '],
  Tasks:["    ____"," .-|____|-."," |  /  -- |"," | v   -- |"," | []  -- |"," '--------'"],
  Profile:['   \\   |   /   ',' .--.     .--. ','(    \\___/    )',' \\           / ','   \\       /   ','     \\   /     ','       v       '],
  Friends:['  ( ^.^)     (•‿• )  ','  /|  |\\__ __/|  |\\  ','   /  \\       /  \\   '],
  Empty:['      .  .  .       ','   .´         `.    ','  (    •   •    )   ','   `-.   u   .-´    ','      `-----´       ']
 }
 const art=name=>'<pre class="typeArt" aria-hidden="true">'+drawings[name].join('\n')+'</pre>'
 window.favorPaper={word,art,get trail(){return window.favorPhone?.ember()?trail.replace('./post.svg','./ember.svg').replace('#acdcbc','#ffac67'):trail}}
})()
