// 구매·소모 전 확인창. ask(문구, 확인하면 실행할 일)
function ask(msg,yes){
 const m=el(`<div class="sheet eq-pop" style="z-index:9999"><section><h3>확인</h3><p>${msg}</p></section></div>`);
 for(const[t,fn,cls]of[['확인',yes,'hot'],['취소',null,'']]){const b=el(`<button class="${cls}">${t}</button>`);
  b.onclick=()=>{m.remove();if(fn){fn();render()}};m.firstChild.append(b)}
 setTimeout(()=>root.append(m))}
const asking=(msg,fn)=>()=>ask(msg,fn);
