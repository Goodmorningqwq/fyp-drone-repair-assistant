// The ASCII drone, seen from above. Each character belongs to a part, so suspected parts can light up.
// Optional: the chat works without this file.
const DRONE={rows:15,cols:47,rotors:[[1,6],[1,40],[13,6],[13,40]],
 art:[
  [2,8,'`-._','frame'],[3,12,'`-._','frame'],[2,35,"_.-'",'frame'],[3,31,"_.-'",'frame'],
  [12,8,"_.-'",'frame'],[11,12,"_.-'",'frame'],[12,35,'`-._','frame'],[11,31,'`-._','frame'],
  [2,22,'\\|/','sensor'],[3,23,'|','sensor'],
  [4,16,'.-------------.','cover'],[5,16,'|','cover'],[5,30,'|','cover'],[6,16,'|','cover'],[6,30,'|','cover'],
  [7,16,'|','cover'],[7,30,'|','cover'],[8,16,'|','cover'],[8,30,'|','cover'],[9,16,'|','cover'],[9,30,'|','cover'],[10,16,"'-------------'",'cover'],
  [5,19,'.-------.','spray'],[6,19,'|','spray'],[6,27,'|','spray'],[7,19,'|','spray'],[7,27,'|','spray'],[8,19,'|','spray'],[8,27,'|','spray'],[9,19,"'-------'",'spray'],
  [6,21,'.---.','battery'],[7,21,'|###|','battery'],[8,21,"'---'",'battery'],
  [7,17,'~~','wires'],[7,28,'~~','wires'],[6,17,'~','wires'],[8,29,'~','wires'],
  [5,13,'[=','skid'],[9,13,'[=','skid'],[5,32,'=]','skid'],[9,32,'=]','skid'],
  [11,19,"'  '  '  '",'spray'],[12,18,"'  .  :  .  '",'spray']],
 // Blade positions around a motor, as [row offset, column offset, text].
 blades:[[[0,-6,'====='],[0,2,'=====']],[[-1,-4,"`-."],[1,2,"`-."]],[[-1,0,'|'],[1,0,'|']],[[-1,2,".-'"],[1,-4,".-'"]]]}
// The confirmed finding, or a photo sign, as a part of the drawing.
const DRONE_PART={swelling:'battery',leak:'battery',propeller:'blade',clamp:'motor',arm:'frame',body:'cover',cable:'wires',controller:'wires',antenna:'sensor',
 tube:'spray',hose:'spray',pump:'spray',disc:'spray',rod:'spray',nozzle:'spray',flow:'spray'}
function droneCells(turn){
 const grid=Array.from({length:DRONE.rows},()=>Array.from({length:DRONE.cols},()=>[' ','']))
 const put=(r,c,text,part)=>[...text].forEach((ch,i)=>{if(ch!==' '&&grid[r]?.[c+i])grid[r][c+i]=[ch,part]})
 DRONE.art.forEach(x=>put(...x))
 DRONE.rotors.forEach(([r,c],i)=>{DRONE.blades[turn?(turn+i)%4:0].forEach(([y,x,s])=>put(r+y,c+x,s,'blade'));put(r,c-1,'(o)','motor')})
 return grid
}
function drawDrone(pre,hits,turn=0){
 pre.replaceChildren(...droneCells(turn).map((row,r)=>{
  const line=document.createElement('span');line.className='row';line.style.setProperty('--r',r)
  for(let i=0;i<row.length;){
   let j=i;while(j<row.length&&row[j][1]===row[i][1])j++
   const el=document.createElement('i');el.textContent=row.slice(i,j).map(x=>x[0]).join('')
   el.className='p-'+(row[i][1]||'gap')+(hits.includes(row[i][1])?' hit':'');line.append(el);i=j
  }
  return line
 }))
}
// mode: 'hello' spins up once, 'sweep' runs while the AI checks, 'result' lights up parts.
function asciiDrone(parent,{mode='result',parts=[],label='',note='',stop=false}={}){
 const fig=document.createElement('figure');fig.className='drone '+mode+(stop?' danger':'')
 const pre=document.createElement('pre');pre.setAttribute('role','img');pre.setAttribute('aria-label',label);fig.append(pre)
 if(note){const c=document.createElement('figcaption');c.textContent=note;fig.append(c)}
 const hits=[...new Set(parts.map(p=>DRONE_PART[p]||p))]
 drawDrone(pre,hits);parent.append(fig)
 if(mode==='hello'&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
  // Fast at first, then it settles.
  const turns=[70,70,70,70,70,70,70,75,80,90,100,115,135,160,190,230]
  let n=0;const spin=()=>{if(!pre.isConnected||n>=turns.length)return drawDrone(pre,hits);drawDrone(pre,hits,n%4+1);setTimeout(spin,turns[n++])}
  setTimeout(spin,250)
 }
 return fig
}
