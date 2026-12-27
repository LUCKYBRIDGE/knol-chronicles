const {createCanvas,loadImage}=require('@napi-rs/canvas')
async function video(){
 const atlas=await loadImage('../woochi-combo.png')
 const old=await loadImage(process.argv[2]||'../../refined/woochi-combo.png')
 const frame=createCanvas(960,840),g=frame.getContext('2d')
 g.imageSmoothingEnabled=false
 const text=(s,x,y,n,f='#f5e9c9')=>{g.font='bold '+n+'px "Noto Sans CJK KR",sans-serif';g.fillStyle=f;g.fillText(s,x,y)}
 for(const [d,repeat] of [[0,1],[6,1],[4,1],[1,2],[6,2],[4,2],[7,2]]){
 for(let i=0;i<78;i++){
  g.fillStyle='#142630';g.fillRect(0,0,960,840)
  g.textAlign='left';text('전우치    /    어깨와 소매',35,56,28)
  g.textAlign='right';text((1/repeat)+'×     '+String(i+1).padStart(2,'0')+' / 78',923,55,22,'#a9e0cb')
  g.fillStyle='#b6c8c6';g.beginPath();g.roundRect(32,90,896,448,14);g.fill()
  g.drawImage(old,i*112+15,d*112+15,82,82,32,90,448,448);g.drawImage(atlas,i*112+15,d*112+15,82,82,480,90,448,448);g.textAlign='left';text('이전',50,128,22,'#374656');text('수정',500,128,22,'#145443');g.fillStyle='#819c9d';g.fillRect(479,98,2,432)
  g.textAlign='center'
  for(let j=0;j<3;j++){
    let x=184+j*296
    g.fillStyle= j===(i<14?0:i<32?1:2)?'#e6c585':'#426061'
    g.fillRect(x-143,561,286,4)
    text(['01   가로치기','02   올려치기','03   힘껏 휘두르기'][j],x,602,21)
  }
  g.fillStyle='#b6c8c6';g.fillRect(32,646,896,112)
  for(let j=0;j<8;j++){
   g.drawImage(atlas,i*112,j*112,112,112,32+j*112,646,112,112)
   text(['정면','왼쪽 앞','왼쪽','왼쪽 뒤','후면','오른쪽 뒤','오른쪽','오른쪽 앞'][j],88+j*112,794,17)
  }
  for(let j=0;j<repeat;j++)if(!process.stdout.write(frame.data()))await new Promise(resolve=>process.stdout.once('drain',resolve))
 }
 }
}
video()
