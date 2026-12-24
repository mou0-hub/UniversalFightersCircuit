// 감독 저장 파일 내보내기·가져오기, 저장 실패 알림
let saveWarned=0;
{const base=save;save=()=>{const ok=base();if(!ok&&Date.now()-saveWarned>30000){saveWarned=Date.now();toast('저장 실패: 저장 공간을 확인하고 파일로 내보내 두세요')}return ok}}
function exportSave(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(C)],{type:'application/json'}));
 a.download=`jaeking-manager-${C.season}s-${C.round+1}r.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const validSave=d=>d?.v===1&&d.mode==='manager'&&[d.clubs,d.players,d.schedule,d.table,d.news,d.pending].every(Array.isArray)&&!!d.clubs[d.my]&&d.players.every(q=>q&&typeof q.stat==='object');
function importSave(){
 const i=document.createElement('input');i.type='file';i.accept='.json,application/json';
 i.onchange=async()=>{let d=null;try{d=JSON.parse(await i.files[0].text())}catch{}
  if(!validSave(d))return toast('감독 모드 저장 파일이 아닙니다');
  delete d.cupLive;appScreen='manager';C=d;mtab='mhome';note='저장 파일을 불러왔습니다';save();render()};
 i.click()}
{const base=render;render=()=>{base();
 const v=main.dataset.v;
 if(appScreen==='manager'&&C&&v==='club'&&(fmTab.club??0)===2){const c=card('저장 백업','<p>파일로 보관하거나 다른 기기에서 이어 할 수 있습니다. 가져오면 현재 저장을 덮어씁니다</p>');c.append(B('파일로 내보내기',exportSave),B('파일 가져오기',importSave))}
 else if(appScreen==='title'||v==='new')main.append(B('📂 감독 저장 파일 가져오기',importSave,'backup-btn'))}}
