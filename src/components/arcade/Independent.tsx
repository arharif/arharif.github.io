import {useLayoutEffect,useRef,useState} from "react"
import type {Entry} from "./playverse"

export default function Independent({entry,close}:{entry:Entry;close:()=>void}){
 const frame=useRef<HTMLIFrameElement>(null)
 const dialog=useRef<HTMLDialogElement>(null)
 const [loaded,ready]=useState(false), [failed,error]=useState(false)
 useLayoutEffect(()=>{
  dialog.current?.showModal()
  const timeout=setTimeout(()=>error(true),12000)
  // An iframe load also fires for a missing or blocked document.
  function signal(event:MessageEvent){
    if(!frame.current || event.source!==frame.current.contentWindow || event.origin!=="null" ||
       event.data!=="x1:controls-ready:"+entry.key)return
    clearTimeout(timeout)
    ready(true)
    error(false)
  }
  window.addEventListener("message",signal)
  return ()=>{
    clearTimeout(timeout)
    window.removeEventListener("message",signal)
  }
 },[entry.key])
 return <dialog className="independent" ref={dialog} aria-label={entry.title} onCancel={close}>
 <header><h2>{entry.title}</h2><button autoFocus onClick={close}>Close game</button></header>
 <p>{entry.key==="digital-maze"?"Use the arrows to reach E and avoid moving hazards.":entry.key==="chrono-jump"?"Move left or right. Press Space to jump and collect time shards.":"Rotate left or right. Press Space to fire before targets reach the centre."} Use P to pause. Scores last for this session.</p>
 {!loaded&&<p role="status">{failed?"Game unavailable. Close and reopen to retry.":"Loading game…"}</p>}
 <iframe title={entry.title} sandbox="allow-scripts" referrerPolicy="no-referrer" ref={frame} src={"/arcade/independent/"+entry.key+".html"}/>
 <p>© 2026 Prateek · <a href="/arcade/independent/LICENSE.txt" target="_blank" rel="noopener">MIT licence</a> · <a href={"https://github.com/prateek121/90s-games/blob/96fdf68eb30404d315bcb77bde3b2585c7e9844d/games/"+entry.key+".html"} rel="noreferrer" target="_blank">Original source</a></p>
 </dialog>
}
