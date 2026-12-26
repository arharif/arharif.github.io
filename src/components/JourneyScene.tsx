const scenes = {
  arcade:["X1 Arcade","Beyond the ordinary","/art/arcade/playverse/horizon.webp"],
  insights:["Insights & Innovation","A deeper perspective","/art/gateway/insights.webp"],
  academic:["X1 Academic","From knowledge to assurance",""]
};
export type Journey=keyof typeof scenes;
const points=Array.from({length:26},(_,i)=>[i*42,170+72*Math.sin(i*.18)-Math.max(0,i-16)*9+26*Math.cos(i*3)]);
export default function JourneyScene({world}:{world:Journey}){
 const [title,sub,photo]=scenes[world]
 return <div className={"signature stage-"+world} aria-hidden="true">
 {photo?<img src={photo} alt=""/>:<svg viewBox="0 0 1050 320" preserveAspectRatio="none">
 {points.map(([x,y],i)=><g key={i}>
 {points.slice(i+1,i+4).map(([u,v])=><path key={u} d={'M'+x+' '+y+'L'+u+' '+v} stroke="currentColor" fill="none"/>)}
 <circle cx={x} cy={y} r={i%3?2:4} fill="white"/></g>)}</svg>}
 <div><strong className="journey-brand">{title}</strong><em>{sub}</em></div></div>
}
