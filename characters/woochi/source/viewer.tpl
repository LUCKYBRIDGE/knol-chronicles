<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>전우치 · 부채 3연격</title>
<style>
*{box-sizing:border-box}body{background:#13242c;color:#f5ead7;font:16px system-ui;margin:auto;max-width:1000px;padding:16px}header,nav,footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0}header{justify-content:space-between}h1{font:bold 24px serif;margin:0}button,select{color:inherit;font:inherit;padding:9px 12px;border-radius:8px;border:1px solid #52676d;background:#21373d}button{cursor:pointer}#play{background:#b8e3c5;color:#112624}main{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}figure{margin:0;text-align:center;font-size:14px}canvas{width:100%;image-rendering:pixelated;display:block;background:#b6c8c6;border-radius:10px;margin-bottom:4px}.dark canvas{background:#42515a}main.one{display:block;max-width:480px;margin:auto}input{flex:1;min-width:90px;accent-color:#9cdbb4}output{color:#aee0c1;font-size:15px}small{color:#b8c5c7}@media(max-width:580px){main{grid-template-columns:repeat(2,1fr)}button,select{font-size:14px;padding:8px}body{padding:10px}}
.small canvas{width:112px;max-width:100%;margin:0 auto}#details{text-align:center;color:#a6ddce;font-size:14px}</style>
<header><h1>전우치 · 부채 3연격</h1><output></output></header>
<nav>
<select id="direction" aria-label="방향"><option>8방향 전체</option></select>
<select id="action" aria-label="동작"><option value="ABC">3연격 연속 재생</option><option value="IA1I">1타 후 복귀</option><option value="IAB2I">2타 후 복귀</option><option>A</option><option>B</option><option>C</option></select>
<select id="speed" aria-label="속도"><option value="1">1배속</option><option value=".5">0.5배속</option><option value=".25">0.25배속</option></select>
<button id="joint">관절 보기</button><button id="size">실제 크기</button><button id="bg">배경 전환</button></nav>
<main></main><div id="details"></div>
<footer><button id="play">정지</button><button id="prev">이전</button><input type="range" min="0" value="0" aria-label="프레임"><button id="next">다음</button></footer>
<small>캐릭터 동작만 재생합니다. 타격 시점은 전체 78장 중 10 · 24 · 57번째 프레임입니다.</small>
<script>
let overlay=false; const bone=GEOMETRY; const meta=METADATA, atlas=new Image(), $=s=>document.querySelector(s), labels=['정면 ↓','왼쪽 앞 ↙','왼쪽 ←','왼쪽 뒤 ↖','후면 ↑','오른쪽 뒤 ↗','오른쪽 →','오른쪽 앞 ↘']
const titles={Idle:'대기',A:'가로치기',B:'올려치기',C:'강한 부채질',R1:'1타 복귀',R2:'2타 복귀'}
const panels=labels.map((title,i)=>{
 const f=document.createElement('figure'),c=document.createElement('canvas')
 c.width=c.height=448;f.append(c,title);$('main').append(f)
 $('#direction').add(new Option(title,i))
 return {f,c:c.getContext('2d')}
})
for(let i=3;i<6;i++){let o=$('#action').options[i];o.value=o.text;o.text=(i-2)+'타만'}
let seq=[],at=0,elapsed=0,last=0,playing=true
function draw(){
 const {a,j,col}=seq[at],selected=$('#direction').selectedIndex-1
 $('main').className=selected<0?'':'one'
 panels.forEach(({f,c},i)=>{
  f.hidden=selected>=0&&selected!==i
  if(f.hidden)return
  c.clearRect(0,0,448,448);c.imageSmoothingEnabled=false;c.drawImage(atlas,col%28*112,(i*4+Math.floor(col/28))*112,112,112,0,0,448,448)
  if(overlay) drawRig(c,i,bone[col])
 })
 const R=bone[col]
 $('#details').textContent=overlay?'골반 '+Math.round(R.hip)+'°  /  어깨 '+Math.round(R.shoulder)+'°   ·   노랑은 다리, 청록은 팔, 흰색은 몸통':''
 $('input').value=at
 $('output').textContent=titles[a]+'  '+String(at+1).padStart(2,'0')+(meta.impact[a]===j+1?'  ·  타격':'')
}
function drawRig(c,i,R){
 const a=i*Math.PI/4,co=Math.cos(a),si=Math.sin(a)
 function project([x,z,h]){return [4*(56+x*co-z*si),4*(98-h+.35*(x*si+z*co))]}
 const chain=(j,col)=>{
  c.beginPath();for(const p of j)c.lineTo(...project(p))
  c.strokeStyle='#152533';c.lineWidth=7;c.stroke()
  c.strokeStyle=col;c.lineWidth=3;c.stroke()
  for(const p of j){c.beginPath();c.arc(...project(p),5,0,Math.PI*2);c.fillStyle=col;c.fill();c.strokeStyle='#132536';c.lineWidth=2;c.stroke()}
 }
 chain([R.base,R.neck],'#fff');for(let j of R.legs)chain(j,'#ffcc44')
 for(let j of R.arms)chain(j,'#48f2e3')
}
$('#joint').onclick=()=>{overlay=!overlay;$('#joint').textContent=overlay?'관절 숨기기':'관절 보기';draw()}
$('#size').onclick=()=>{let small=document.body.classList.toggle('small');$('#size').textContent=small?'확대':'실제 크기'}
function build(){
 seq=[...$('#action').value].flatMap(k=>{
 const a=({I:'Idle',1:'R1',2:'R2'})[k]||k,m=meta.actions[a]
 return m.durationsMs.map((t,j)=>({a,j,t:a==='Idle'?280:t,col:m.column+j}))
 })
 at=elapsed=0;$('input').max=seq.length-1;draw()
}
function seek(i){playing=false;$('#play').textContent='재생';at=(i+seq.length)%seq.length;elapsed=0;draw()}
function loop(t){
 if(playing){
 elapsed+=Math.min(100,t-last)*Number($('#speed').value)
 while(elapsed>=seq[at].t){elapsed-=seq[at].t;at=(at+1)%seq.length;draw()}
 }
 last=t;requestAnimationFrame(loop)
}
$('#play').onclick=()=>{$('#play').textContent=(playing=!playing)?'정지':'재생'}
$('#prev').onclick=()=>seek(at-1);$('#next').onclick=()=>seek(at+1)
$('#direction').onchange=draw;$('#action').onchange=build
$('input').oninput=e=>seek(+e.target.value)
$('#bg').onclick=()=>document.body.classList.toggle('dark')
atlas.onload=()=>{$('#direction').selectedIndex=7;build();requestAnimationFrame(loop)}
atlas.src='data:image/png;base64,SPRITEDATA'
</script></html>
