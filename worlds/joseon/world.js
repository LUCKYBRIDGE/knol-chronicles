// 좌표 기준은 건물의 주춧돌 중앙, 인물의 발밑.
const houses = [
[64,341,.82,'초가'],[323,338,1.04,'주막'],[548,306,.66,'초가'],
[775,342,1.14,'객주'],[1030,331,.86,'초가']
]
const cast = [
['길동',530,448,'#24629a','hero'],['연이',315,418,'#bf4354','skirt'],
['산적',900,435,'#733935','mask'],['짐꾼',610,376,'#866039','straw'],
['상인',140,395,'#347675','gat'],['봄이',720,472,'#ac5934','skirt']
].map(([name,x,y,color,role])=>({name,x,y,color,role,home:x,face:1,step:0}))
const [hero,friend,enemy]=cast
const robes=['#24629a','#813f74','#257867','#bf4d29']
const W=1100,H=660
const tasks=['연이에게 말 걸기','산적 옆에서 바람술 쓰기','연이에게 볍씨 돌려주기','완료 · 내년 봄의 씨앗']

function interact(a){
  if(a===friend){
    if(stage===0){stage=1;say('연이  “산적이 내년 봄에 심을 볍씨까지 가져갔어. 되찾아 줄래?”')}
    else if(stage===2){stage=3;say('연이  “이제 봄에 모를 낼 수 있겠어. 고마워!”')}
    else say(stage===1?'연이  “오른쪽 길로 갔어!”':'연이  “봄에 우리 논에 놀러 와.”')
  }else if(a===enemy)castWind()
  else say(a.name+'  '+({gat:'“오늘은 무명 한 필에 쌀을 얼마나 받으려나?”',straw:'“객주에 짐을 맡기고 쉬어야겠네.”',skirt:'“주막 앞에 연이가 기다려.”'})[a.role])
}

function castWind(){
  pulse=0
  if(stage===0)say('주막 앞 연이의 이야기를 먼저 들어 보자.')
  if(stage!==1)return
  if(Math.hypot(enemy.x-hero.x,enemy.y-hero.y)>120)return say('산적에게 조금 더 가까이 가자.')
  stage=2;say('산적이 달아났다! 볍씨를 연이에게 가져가자.')
}
