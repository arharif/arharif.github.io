document.addEventListener("keydown", e => {
  if (e.target.matches('[role="button"]') && ["Enter"," "].includes(e.key)) {
    e.preventDefault();
    e.target.click();
  }
});
let started = false;
function launch(save) {
  if (started) return;
  started = true;
  let {best,state} = save;
  function publish() {
    if (parent !== window) parent.postMessage({type:"x1-2048-save", best,state},new URL(location.href).origin);
  }
  function Store(){}
  Store.prototype = {
    getBestScore:()=>best,
    setBestScore:n=>{best=n;publish()},
    getGameState:()=>state,
    setGameState:s=>{state=s;publish()},
    clearGameState:()=>{state=null;publish()}
  };
  new GameManager(4,KeyboardInputManager,HTMLActuator,Store);
}
if (parent===window) launch({best:0,state:null});
else {
  window.addEventListener("message", e=>{
    if(e.source===parent && e.origin===new URL(location.href).origin && e.data?.type==="x1-2048-load") launch(e.data);
  });
  parent.postMessage("x1-2048-ready",new URL(location.href).origin);
}
