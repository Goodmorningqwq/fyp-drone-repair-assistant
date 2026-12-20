// Sharks made of text swim behind the start page. Decoration only: the chat works without this file.
(()=>{
 const welcome=document.getElementById('welcome')
 if(!welcome)return
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.id='ocean';canvas.setAttribute('aria-hidden','true');document.body.prepend(canvas)
 // Shapes are drawn one pixel per text cell, then each pixel becomes a character.
 const map=document.createElement('canvas'),m=map.getContext('2d',{willReadFrequently:true})
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches
 const CELL=10,RAMP='.:;to+xXS%8#@',JOINTS=26
 const rand=(a,b)=>a+Math.random()*(b-a)
 let cols,rows,sharks=[],fish=[],ripples=[],mouse=null,calm=[]
 const noise=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
 function shark(i,n,length){
  // Start spread around the edges, so some are in view at once.
  const a=(i+.35)/n*Math.PI*2,x=cols*(.5+.4*Math.cos(a)),y=rows*(.5+.38*Math.sin(a)),angle=a+Math.PI/2+rand(-.3,.3)
  return {length,angle,speed:rand(3.2,4.8),phase:rand(0,6),turn:0,goal:null,
   spine:Array.from({length:JOINTS},(_,k)=>[x-Math.cos(angle)*k*length/JOINTS,y-Math.sin(angle)*k*length/JOINTS])}
 }
 function size(){
  const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio||1,2),small=w<720
  canvas.width=w*r;canvas.height=h*r;ctx.setTransform(r,0,0,r,0,0)
  map.width=cols=Math.ceil(w/CELL);map.height=rows=Math.ceil(h/CELL)
  ctx.font=`700 ${CELL-1}px Consolas,Menlo,monospace`;ctx.textAlign='center';ctx.textBaseline='middle'
  const n=small?3:5
  sharks=Array.from({length:n},(_,i)=>shark(i,n,small?rand(19,24):rand(28,38)))
  fish=Array.from({length:small?3:6},()=>[rand(0,cols),rand(0,rows),rand(0,6.28)]).flatMap(([x,y,a])=>
   Array.from({length:9},()=>({x:x+rand(-7,7),y:y+rand(-4,4),a,v:rand(1.4,2.2)})))
 }
 // Keep the words readable: the water goes dark behind them.
 function quiet(){
  calm=[...document.querySelectorAll('#welcome h1,#welcome>p,#launch,footer .width')].map(e=>e.getBoundingClientRect()).filter(r=>r.width)
   .map(r=>[r.left/CELL,r.top/CELL,r.right/CELL,r.bottom/CELL])
 }
 const shade=(x,y)=>calm.reduce((v,[l,t,r,b])=>Math.min(v,Math.max(.07,Math.min(1,Math.hypot(Math.max(l-x,0,x-r),Math.max(t-y,0,y-b))/6))),1)
 function swim(s,dt){
  const head=s.spine[0]
  if(!s.goal||Math.hypot(s.goal[0]-head[0],s.goal[1]-head[1])<8)s.goal=[rand(-.08,1.08)*cols,rand(-.05,1.05)*rows]
  let d=Math.atan2(s.goal[1]-head[1],s.goal[0]-head[0])-s.angle
  d=Math.atan2(Math.sin(d),Math.cos(d))
  for(const o of sharks)if(o!==s){
   const x=head[0]-o.spine[8][0],y=head[1]-o.spine[8][1],r=Math.hypot(x,y)
   if(r<s.length*.7){const e=Math.atan2(y,x)-s.angle;d+=Math.atan2(Math.sin(e),Math.cos(e))*.8}
  }
  s.turn+=(Math.max(-.42,Math.min(.42,d))-s.turn)*dt*1.2
  s.angle+=s.turn*dt;s.phase+=dt*s.speed*.75
  head[0]+=Math.cos(s.angle)*s.speed*dt;head[1]+=Math.sin(s.angle)*s.speed*dt
  const gap=s.length/JOINTS
  for(let i=1;i<JOINTS;i++){
   const a=s.spine[i-1],b=s.spine[i],x=b[0]-a[0],y=b[1]-a[1],r=Math.hypot(x,y)||1
   b[0]=a[0]+x/r*gap;b[1]=a[1]+y/r*gap
  }
 }
 const WIDTH=[[0,.012],[.04,.04],[.12,.068],[.28,.092],[.4,.088],[.6,.055],[.8,.024],[.92,.014],[1,.012]]
 function girth(u){
  for(let i=1;i<WIDTH.length;i++)if(u<=WIDTH[i][0]){const [a,p]=WIDTH[i-1],[b,q]=WIDTH[i];return p+(q-p)*(u-a)/(b-a)}
  return .012
 }
 function draw(s){
  const L=s.length,pts=s.spine.map((p,i)=>{
   const a=s.spine[Math.max(0,i-1)],b=s.spine[Math.min(JOINTS-1,i+1)],r=Math.hypot(a[0]-b[0],a[1]-b[1])||1
   const n=[-(a[1]-b[1])/r,(a[0]-b[0])/r],u=i/(JOINTS-1),sway=Math.sin(s.phase-u*4.6)*L*.055*u**1.4
   return {x:p[0]+n[0]*sway,y:p[1]+n[1]*sway,n}
  })
  // A point u along the body and v sideways, both as parts of its length.
  const at=(u,v)=>{const f=Math.min(u,1)*(JOINTS-1),i=Math.min(JOINTS-2,Math.floor(f)),t=f-i,a=pts[i],b=pts[i+1],over=Math.max(0,u-1)*L
   return [a.x+(b.x-a.x)*t+a.n[0]*v*L+(over?(b.x-a.x)/(Math.hypot(b.x-a.x,b.y-a.y)||1)*over:0),
    a.y+(b.y-a.y)*t+a.n[1]*v*L+(over?(b.y-a.y)/(Math.hypot(b.x-a.x,b.y-a.y)||1)*over:0)]}
  const shape=(list,tone)=>{m.fillStyle=`rgb(${tone},${tone},${tone})`;m.beginPath();list.forEach(p=>m.lineTo(...at(...p)));m.closePath();m.fill()}
  for(const e of [1,-1]){
   shape([[.25,e*.07],[.33,e*.17],[.46,e*.245],[.43,e*.15],[.4,e*.07]],105)
   shape([[.64,e*.03],[.72,e*.085],[.72,e*.02]],85)
   shape([[.94,0],[1.04,e*.075],[1.12,e*.135],[1.06,e*.05],[1.02,0]],120)
  }
  const body=(k,from,to)=>{const l=[],r=[];for(let u=from;u<=to+.001;u+=.04){l.push([u,girth(u)*k]);r.unshift([u,-girth(u)*k])}return [...l,...r]}
  shape(body(1,0,1),120);shape(body(.72,.03,.96),165);shape(body(.4,.08,.84),205)
  shape([[.36,.004],[.4,.02],[.52,.006],[.52,-.006],[.4,-.02]],255)
 }
 function school(dt){
  for(const f of fish){
   let d=Math.sin(f.x*.05+f.y*.08)*.25
   const flee=(x,y,r)=>{const q=Math.hypot(f.x-x,f.y-y);if(q<r){const e=Math.atan2(f.y-y,f.x-x)-f.a;d+=Math.atan2(Math.sin(e),Math.cos(e))*4;return 1-q/r}return 0}
   let rush=0
   if(mouse)rush=flee(mouse[0],mouse[1],11)
   for(const s of sharks)rush=Math.max(rush,flee(...s.spine[0],9))
   f.a+=d*dt;const v=f.v+rush*9
   f.x+=Math.cos(f.a)*v*dt;f.y+=Math.sin(f.a)*v*dt
   f.x=(f.x+cols+4)%(cols+4);f.y=(f.y+rows+4)%(rows+4)
  }
 }
 function paint(time){
  m.fillStyle='#000';m.fillRect(0,0,cols,rows);sharks.forEach(draw)
  const px=m.getImageData(0,0,cols,rows).data
  ctx.clearRect(0,0,innerWidth,innerHeight)
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   let v=px[(y*cols+x)*4]/255
   const grain=noise(x,y)
   for(const r of ripples){const q=Math.abs(Math.hypot(x-r.x,y-r.y)-r.age*16);if(q<1.2)v=Math.max(v,(1-r.age/1.4)*.4*(1-q/1.2))}
   if(v<.07)continue
   const dim=shade(x,y),flicker=noise(x+Math.floor(time*2.5+grain*9),y)
   const tone=Math.min(1,v*(.72+flicker*.45))
   ctx.fillStyle=`rgba(151,224,187,${(.05+tone*.36)*dim})`;ctx.fillRect(x*CELL,y*CELL,CELL-1,CELL-1)
   ctx.fillStyle=`rgba(${tone>.8?'238,255,246':'173,232,203'},${(.28+tone*.72)*dim})`
   ctx.fillText(RAMP[Math.min(RAMP.length-1,Math.floor(tone*RAMP.length))],(x+.5)*CELL-.5,(y+.5)*CELL)
  }
  for(const f of fish){const x=Math.floor(f.x),y=Math.floor(f.y);ctx.fillStyle=`rgba(255,201,119,${.62*shade(x,y)})`;ctx.fillText('-',(x+.5)*CELL,(y+.5)*CELL)}
 }
 let last=0
 const visible=()=>!document.hidden&&welcome.offsetParent!==null
 function frame(now){
  if(!visible()){canvas.hidden=true;last=0;setTimeout(()=>requestAnimationFrame(frame),400);return}
  canvas.hidden=false
  if(now-last>=31){
   const dt=Math.min(.05,last?(now-last)/1000:.03);last=now
   sharks.forEach(s=>swim(s,dt));school(dt)
   ripples=ripples.filter(r=>(r.age+=dt)<1.4);quiet();paint(now/1000)
  }
  if(!still)requestAnimationFrame(frame);else setTimeout(()=>requestAnimationFrame(hold),400)
 }
 // With reduced motion, one still picture is shown.
 function hold(){if(visible()){if(canvas.hidden){canvas.hidden=false}}else canvas.hidden=true;setTimeout(hold,400)}
 size();for(let i=0;i<90;i++){sharks.forEach(s=>swim(s,.05))}
 addEventListener('resize',()=>{size();if(still&&visible()){quiet();paint(0)}})
 addEventListener('pointermove',e=>{mouse=[e.clientX/CELL,e.clientY/CELL]},{passive:true})
 document.addEventListener('pointerleave',()=>{mouse=null})
 addEventListener('pointerdown',e=>{if(!still&&visible()&&!e.target.closest('button,a,label,textarea,.composer'))ripples.push({x:e.clientX/CELL,y:e.clientY/CELL,age:0})})
 requestAnimationFrame(frame)
})()
