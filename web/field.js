// A crop field made of text moves in the wind behind the start page. Decoration only: the chat works without this file.
(()=>{
 const welcome=document.getElementById('welcome')
 if(!welcome)return
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.id='backdrop';canvas.setAttribute('aria-hidden','true');document.body.prepend(canvas)
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches
 const RAMP='.:;+=xoX%8#@',LEAN=['\\','|','/']
 let cell,cols,rows,horizon,sun,birds=[],gusts=[],mouse=null,calm=[]
 const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
 const mix=(a,b,t)=>a+(b-a)*t,clamp=v=>Math.max(0,Math.min(1,v)),ease=t=>t*t*(3-2*t)
 // Smooth noise, used for the wind and the hills.
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j)
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
 }
 function size(){
  const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio||1,2)
  // Bigger characters on very large screens keep it light to draw.
  cell=Math.max(10,Math.ceil(Math.sqrt(w*h/13000)))
  canvas.width=w*r;canvas.height=h*r;ctx.setTransform(r,0,0,r,0,0)
  cols=Math.ceil(w/cell);rows=Math.ceil(h/cell)
  ctx.font=`700 ${cell-1}px Consolas,Menlo,monospace`;ctx.textAlign='center';ctx.textBaseline='middle'
  horizon=Math.round(rows*(w<720?.6:.55));sun={x:cols*(w<720?.72:.8),y:horizon-5,r:w<720?6:9}
  birds=Array.from({length:w<720?4:7},(_,i)=>({x:cols*.12+i*3.2+hash(i,1)*2,y:rows*.2+Math.abs(i-3)*1.6+hash(i,2),p:hash(i,3)*6}))
 }
 // Keep the words readable: the picture goes dark behind them.
 function quiet(){
  calm=[...document.querySelectorAll('#welcome h1,#welcome>p,#launch,#privacy,.safety')].map(e=>e.getBoundingClientRect()).filter(r=>r.width)
   .map(r=>[r.left/cell,r.top/cell,r.right/cell,r.bottom/cell])
 }
 const shade=(x,y)=>calm.reduce((v,[l,t,r,b])=>Math.min(v,Math.max(.08,Math.min(1,Math.hypot(Math.max(l-x,0,x-r),Math.max(t-y,0,y-b))/5))),1)
 const ridge=(x,k)=>k?horizon-2-noise(x*.045+9,3)*6:horizon-4-noise(x*.03,7)*11
 function put(x,y,ch,tone,rgb){
  const a=shade(x,y)
  ctx.fillStyle=`rgba(${rgb},${((.03+tone*.34)*a).toFixed(2)})`;ctx.fillRect(x*cell,y*cell,cell-1,cell-1)
  ctx.fillStyle=`rgba(${rgb},${((.2+tone*.8)*a).toFixed(2)})`;ctx.fillText(ch,(x+.5)*cell-.5,(y+.5)*cell)
 }
 const ramp=v=>RAMP[Math.min(RAMP.length-1,Math.floor(clamp(v)*RAMP.length))]
 function paint(t){
  ctx.clearRect(0,0,innerWidth,innerHeight)
  for(let x=0;x<cols;x++){
   const far=ridge(x,0),near=ridge(x,1)
   for(let y=0;y<rows;y++){
    const grain=hash(x,y)
    if(y<horizon){
     if(y>=near){put(x,y,ramp(.2+grain*.25),.16+grain*.14,'104,170,140');continue}
     if(y>=far){put(x,y,ramp(.08+grain*.2),.06+grain*.09,'112,160,150');continue}
     const d=Math.hypot(x-sun.x,y-sun.y)
     if(d<sun.r){const v=.62+.38*(1-d/sun.r)-grain*.16+.05*Math.sin(t*1.3+x*.7+y);put(x,y,ramp(v),v,'255,196,112')}
     else if(d<sun.r*2.1){const v=.34*(1-(d-sun.r)/(sun.r*1.1));if(grain<v*1.7)put(x,y,'.:'[grain<v?1:0],v*.6,'255,186,108')}
     continue
    }
    // The ground: far rows sit close together, near rows spread out.
    const depth=(y-horizon+1)/(rows-horizon),z=1/(depth+.07),wx=(x-cols*.5)/cols*z*7
    const furrow=mix(.62,.5+.5*Math.cos(wx*Math.PI*2),clamp(depth*3.2))
    let wind=noise(wx*.55-t*.75,z*1.1+t*.16)*.75+noise(wx*1.7-t*1.5,z*2.4)*.25,lean=wind>.56?2:wind>.4?1:0
    wind=ease(clamp((wind-.28)/.5))
    if(mouse){const q=Math.hypot(x-mouse[0],(y-mouse[1])*1.4);if(q<9){const p=1-q/9;wind=Math.max(wind,p);lean=x<mouse[0]?0:2}}
    for(const g of gusts){const q=Math.abs(Math.hypot(x-g.x,(y-g.y)*2)-g.age*34);if(q<5){wind=Math.max(wind,(1-q/5)*(1-g.age/1.8)*1.2);lean=x<g.x?0:2}}
    const v=Math.max(.08,clamp((.16+furrow*.42)*(.55+wind*.95)*(.6+depth*.55)+(grain-.5)*.12))
    // Sunlight catches the tops when the wind bends them.
    const gold=clamp(wind*1.15-.35)*clamp(1.25-Math.abs(x-sun.x)/cols*1.5)
    put(x,y,furrow>.45&&grain>.3?LEAN[lean]:ramp(v),v,`${Math.round(mix(128,255,gold))},${Math.round(mix(214,212,gold))},${Math.round(mix(170,128,gold))}`)
   }
  }
  for(const b of birds){const x=Math.round(b.x),y=Math.round(b.y);ctx.fillStyle=`rgba(214,232,223,${.75*shade(x,y)})`;ctx.fillText(Math.sin(t*5+b.p)>0?'v':'-',(x+.5)*cell,(y+.5)*cell)}
 }
 const visible=()=>!document.hidden&&welcome.offsetParent!==null
 let last=0
 function frame(now){
  if(!visible()){canvas.hidden=true;last=0;setTimeout(()=>requestAnimationFrame(frame),400);return}
  if(canvas.hidden||now-last>=40){
   const dt=Math.min(.06,last?(now-last)/1000:.04);last=now;canvas.hidden=false
   for(const b of birds){b.x+=dt*1.5;b.y+=Math.sin(now/1400+b.p)*dt*.35;if(b.x>cols+2)b.x=-2}
   gusts=gusts.filter(g=>(g.age+=dt)<1.8);quiet();paint(still?3:now/1000)
  }
  // With reduced motion, the picture stays still.
  still?setTimeout(()=>requestAnimationFrame(frame),1000):requestAnimationFrame(frame)
 }
 size();addEventListener('resize',()=>{size();last=0})
 if(!still){
  addEventListener('pointermove',e=>{mouse=[e.clientX/cell,e.clientY/cell]},{passive:true})
  document.addEventListener('pointerleave',()=>{mouse=null})
  addEventListener('pointerdown',e=>{if(visible()&&!e.target.closest('button,a,label,textarea,.composer'))gusts.push({x:e.clientX/cell,y:e.clientY/cell,age:0})})
 }
 requestAnimationFrame(frame)
})()
