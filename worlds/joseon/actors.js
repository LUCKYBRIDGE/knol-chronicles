
function actor(a,t){
  const {x,y,role,color,step}=a
  const walk=a.walk?sin(step):0,skin='#ffd099',hair='#27202c',red='#de4427'
  local(x,y,a===hero?1.13:.95,()=>{
    oval(0,0,23,6,'#38253855')
    if(a===hero){oval(0,0,24,7,'#fffa9344');shape('M-25 0Q0 15 25 0',null,'#fffad1',2)}
    c.scale(a.face,1)
    for(const i of [-1,1]){
      const foot=i*(6+walk*6),lift=Math.max(0,i*walk)*5
      line(ink,8,i*5,-19,foot,-5-lift)
      line(hair,6,foot-1,-3-lift,foot+4,-3-lift)
    }
    c.translate(0,-Math.abs(walk)*3+sin(t*3+x)*.65)
    if(a===hero)line(red,5,-11,-49,-26,-46,-36,-52+sin(t*5)*4)
    if(role==='straw'){box(-25,-51,17,38,wood);box(-27,-51,21,30,'#d59d48');box(-27,-42,21,4,wood)}
    shape('M-9 -38 L8 -38 Q11 -24 17 -11 Q0 -5 -17 -11Z',role==='skirt'?'#254563':color,ink)
    shape('M-11 -37L-17 -11L-3 -10Z','#11153236')
    for(const i of [-1,1]){
      const hand=i*15-walk*i*5
      line(ink,12,i*8,-33,hand,-21)
      line(color,9,i*8,-33,hand,-21)
      oval(hand,-18,4,4,skin)
    }
    line('#fff0ce',3,-7,-37,2,-28,8,-36)
    box(-11,-26,22,4,'#532d2a');box(0,-26,5,4,'#ffbd50')
    oval(0,-50,17,17,hair);oval(2,-47,15,13,skin)
    oval(0,-66,6,6,hair)
    shape('M-15 -46 Q-21 -69 1 -66 Q17 -66 17 -52 L7 -58 Q4 -52 -12 -51Z',hair)
    for(const i of [-1,1]){
      oval(4+i*6,-46,1.65,2.4,hair);oval(4+i*8,-42,3,1.4,'#eb865d')
    }
    line(wood,1,3,-40,6,-40)
    if(role==='hero'||role==='mask')box(-16,-56,33,5,role==='mask'?ink:red)
    if(role==='mask'){shape('M-14 -44L16 -43L9 -32L-10 -34Z',ink);line(wood,4,16,-19,24,-31);line('#dbe3da',5,24,-31,36,-50)}
    if(role==='gat'){box(-11,-78,22,20,ink);oval(0,-59,28,5,hair)}
    if(role==='skirt'){oval(-14,-59,5,5,'#ffac51');oval(-14,-59,2,2,red)}
    if(role==='straw')shape('M-26 -55L0 -77L26 -55Q0 -49 -26 -55','#efbe62',wood)
  })
}

function atmosphere(t,night){
  if(night){
    box(0,0,W,H,'#0e184c99')
    oval(696,74,34,34,'#fffedb');oval(707,67,30,30,'#424d73')
    for(const [x,y,s,title] of houses)if(title!=='초가')for(const i of [-89,89]){
      let u=x+i*s,v=y-62*s,g=c.createRadialGradient(u,v,1,u,v,69)
      g.addColorStop(0,'#ffd966');g.addColorStop(1,'#ff601000')
      oval(u,v,69,69,g);oval(u,v,7,12,'#ffc661')
    }
  }
  for(let i=0;i<60;i++){
    const x=(i*93+t*36)%W,y=(i*131+t*21)%H
    oval(x+sin(i+t)*16,y,3,1.7+sin(t*4+i),night?'#ffeb79':'#dd6725')
    oval((i*71+t*17)%W,557+i*19%102,9+8*sin(i+t),1,'#fffde46b')
  }
}
