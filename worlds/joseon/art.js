const wood='#663e32',ink='#243441'

function tree(x,y,s,autumn=false){
  local(x,y,s,()=>{
    oval(4,0,54,10,'#493f3538')
    line('#45322a',13,0,0,-12,-45,10,-97,8,-142)
    line('#956144',4,-4,-1,-16,-46,6,-97)
    for(let i=0;i<7;i++){
      const a=(i%2?1:-1)*(56-8*i),b=-70-i*14
      line('#50382c',6,-8,-43-i*13,a,b)
      const colors=autumn?['#8d3926','#bf4924','#df6921','#ffad31']:['#163f37','#245848','#437951','#859948']
      for(let j=0;j<4;j++)for(let k=0;k<23;k++){
        const dx=(rnd()-.5)*72
        oval(a+dx,b+dx*dx/100-j*7+rnd()*10,5+rnd()*10,3+rnd()*6,colors[j])
      }
    }
  })
}

function house(x,y,s,title){
  local(x,y,s,()=>{
    const straw=title==='초가'
    oval(13,0,135,18,'#533b2f45')
    box(-105,-17,210,20,'#827365')
    for(let j=0;j<2;j++)for(let i=0;i<10;i++)box(-104+i*21+j*4,-13+j*8,19,7,rnd()>.5?'#b3a38b':'#cab79c')
    box(-96,-92,192,78,'#f6dfae')
    for(let a=-90;a<90;a+=60){
      box(a+4,-75,52,61,wood)
      box(a+8,-70,44,43,grad(-70,-27,'#ca9766','#ffe8a6'))
      for(let i=0;i<7;i++)box(a+9+7*i,-70,1.7,44,wood)
      for(let i=0;i<5;i++)box(a+8,-70+i*10,44,2,wood)
      box(a+28,-70,4,55,wood)
    }
    for(let a=-94;a<=94;a+=47){box(a-4,-93,9,80,wood);box(a-4,-93,2,80,'#be7651')}
    box(-104,-17,208,5,'#a66742');box(-100,-97,200,26,'#321f2166')
    box(-112,-98,224,13,'#713824')
    if(straw){
      shape('M-122 -86 Q-105 -151 -58 -147 Q0 -159 64 -146 Q107 -144 122 -86 Q0 -65 -122 -86',grad(-145,-80,'#ffe295','#bc7430'),'#925022',4)
      for(let i=-110;i<=110;i+=3)line('#ffe79773',1.6,i*.71,-140+Math.abs(i)*.12,i,-76-i*i*.0008+rnd()*4)
      for(let i=-100;i<=100;i+=25)line('#99622c',2,i*.69,-146+Math.abs(i)*.1,i,-76-i*i*.0008)
      shape('M-111 -108 Q0 -90 111 -108',null,'#89572b',3)
    }else{
      shape('M-135 -114 Q-83 -106 -70 -161 Q0 -150 70 -161 Q83 -106 135 -114 Q0 -69 -135 -114',grad(-160,-90,'#637884','#213449'),ink,5)
      for(let i=-24;i<=24;i++){
        let u=i/24,a=u*132,b=-92-u*u*21
        line('#87989c',2.2,u*68,-154-u*u*6,u*84,-122-u*u*3,a,b)
        oval(a,b,3.2,3.6,'#172a38');oval(a,b,1.5,1.7,'#96a3a2')
      }
      shape('M-78 -166 Q0 -151 78 -166',null,ink,9)
      shape('M-78 -169 Q0 -154 78 -169',null,'#97a6a6',3)
      box(-31,-102,62,26,'#ce975c');box(-29,-100,58,22,'#202e34')
      c.textAlign='center';c.font='bold 15px "Noto Serif CJK KR", serif';c.fillStyle='#ffe2a6';c.fillText(title,-1,-84)
      for(const i of [-89,89]){
        line(wood,2,i,-93,i,-67);oval(i,-62,9,13,'#bd3621');oval(i-2,-63,5,11,'#ff7136')
        box(i-5,-76,10,4,ink);box(i-5,-51,10,4,ink);box(i-1,-47,2,8,'#be3519')
      }
    }
  })
}

function landscape(){
  box(0,0,W,300,grad(0,220,'#87c6c7','#ffe8b7'))
  oval(696,74,40,40,'#fff5cd')
  for(let i=0;i<60;i++)oval(rnd()*W,rnd()*160,rnd()*100,1+rnd()*4,'#fff7dd3e')
  ;['#95b8ad','#739c95','#487973','#295951'].forEach((col,j)=>{
    let h=0
    for(let x=0;x<W;x++){
      h=.87*h+rnd()*4-2
      let y=110+j*39+35*sin(x/75+j*2)+15*cos(x/28+j)+h
      box(x,y,1,310-y,col)
      if(j>1)line(col,3,x,y,x,y-rnd()*17)
    }
  })
  box(0,272,W,310,grad(270,540,'#849745','#bec15e'))
  for(let i=0;i<120;i++)tree(rnd()*W,260+rnd()*49,.15+rnd()*.38,rnd()<.42)
  for(let i=0;i<3200;i++)oval(rnd()*W,329+rnd()*170,rnd()*34,2+rnd()*9,['#d5a862','#ebc984','#eac080','#f4d395'][i%4])
  for(let i=0;i<3000;i++)oval(rnd()*W,324+rnd()*200,1+rnd()*4,1,rnd()<.5?'#8a492731':'#fff4b65f')
  houses.forEach(h=>house(...h))
  tree(163,354,1.13,true);tree(627,332,.91);tree(950,353,1,true)
  for(const x of [198,440,815,1000])for(let i=0;i<3;i++){
    local(x+i*21,354+i%2*10,.8+rnd()*.3,()=>{
      oval(0,-12,13,15,'#54332a');oval(-4,-15,6,9,'#895442');box(-10,-27,20,5,'#412723');oval(0,-27,10,3,'#a27151')
    })
  }
  box(0,549,W,111,grad(549,660,'#256d70','#63b6ac'))
  for(let i=0;i<550;i++)oval(rnd()*W,550+rnd()*110,rnd()*21,1,'#e6f9c432')
  for(let i=0;i<280;i++){
    let x=rnd()*W,y=539+rnd()*18
    oval(x,y,17,11,'#535544');oval(x-3,y-4,14,7,'#a1936e')
  }
  for(let i=0;i<1500;i++){
    let x=rnd()*W,y=501+rnd()*40
    line(['#688131','#90982f','#e6bf46'][i%3],2,x,y,x+rnd()*13-7,y-rnd()*18)
  }
  for(let x=0;x<W;x+=56){
    if(x>450&&x<650)continue
    box(x,492,8,39,wood);box(x,491,8,4,'#dda35c')
    box(x,504,56,6,'#75412a');box(x,504,56,2,'#e8a563')
  }
  for(let i=0;i<14;i++){
    const a=i*2+62
    box(560-a,510+i*12,a*2,12,wood);box(560-a,510+i*12,a*2,10,i%2?'#bc7843':'#d19156')
    line('#6c422574',1,560-a,513+i*12,560+rnd()*a,513+i*12)
  }
  for(const i of [-1,1]){
    for(let j=0;j<4;j++)box(556+i*(62+j*10),474+j*49,10,52,wood)
    line(wood,10,560+i*62,480,560+i*98,654)
    line('#daa25c',3,560+i*62,476,560+i*98,650)
  }
  tree(30,636,1.48);tree(1062,657,1.58,true)
}
if(typeof houses!=='undefined'){
  landscape()
  c=canvas.getContext('2d')
}
