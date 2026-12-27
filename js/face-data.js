// 얼굴: 국적 계열별 피부·머리·눈동자 색. 선수 번호로 고르므로 저장 파일을 바꾸지 않아도 항상 같은 얼굴입니다
const FACE_POOL={
 east:{skin:['#fbd9bd','#f3c9a5','#e9b98f'],hair:['#1c1716','#2b1f1a','#3d2a20'],iris:['#3a241c','#5a362a']},
 euro:{skin:['#fbdccb','#f4cbb0','#e8b594','#8d5a3b'],hair:['#c9a15a','#7a4f2c','#4a2f1d','#a4492a','#1f1a18'],iris:['#3d6fa8','#4f7d4a','#6b3a2c','#6d7884']},
 latin:{skin:['#f0c4a0','#d9a277','#b97c52','#8a5636'],hair:['#1a1412','#33221a','#5a3b26'],iris:['#3a241c','#6b3a2c','#4f6b45']},
 mid:{skin:['#e8bb92','#d5a176','#bd855b'],hair:['#120f0e','#241813','#3a271c'],iris:['#2d1c16','#5a362a']},
 africa:{skin:['#8a5636','#6f4128','#55301f'],hair:['#0f0c0b','#1d1512'],iris:['#241712','#3a241c']}};
const FACE_NAT={kr:'east',jp:'east',cn:'east',en:'euro',us:'euro',au:'euro',de:'euro',nl:'euro',it:'euro',fr:'euro',es:'latin',pt:'latin',br:'latin',ar:'latin',tr:'mid',sa:'mid',ng:'africa'};
const BEARDS=['none','none','none','stubble','mustache','goatee','full'],EYE_SHAPES=[[1,1],[1.1,.82],[.92,1.08],[1.08,.92]];
function natFace(q){
 if(!q?.pid)return{};
 const P=FACE_POOL[FACE_NAT[q.nat]??'east'],pick=(a,k)=>a[(q.pid*k+(q.pid>>2))%a.length];
 return{skin:pick(P.skin,7),hair:pick(P.hair,11),iris:pick(P.iris,13),eye:pick(EYE_SHAPES,5),beard:!isFemale(q)&&q.age>=21?pick(BEARDS,3):'none'}}
