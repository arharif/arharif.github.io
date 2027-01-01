import {ProjectBoard} from "./ProjectBoard";
import {referenceDay} from "./referenceDay.ts";
import { useState } from "react";
import { save, useDesk } from "./shared";
import { intelligence } from "./intelligence";
import { validDate } from "./methods";
import { day } from "./engagement";
export function Programme() {
  const { p, link, update } = useDesk(),
    { actions, l, m } = intelligence(p),
    [error, E] = useState(""),
    [initiative,I]=useState(""),
    [quarter,Q]=useState(""),
    [horizon, H] = useState(0),
    [owner, selectOwner] = useState(""),
    [anchor, A] = useState(referenceDay(p));
  const period=(date:string)=>validDate(date)?date.slice(0,4)+" Q"+Math.ceil(Number(date.slice(5,7))/3):"Undated";
  const visible = actions.filter(
    (a) =>
      (!initiative||initiative===JSON.stringify([a.v.programme,a.v.initiative])) &&
      (!quarter || period(a.v.due)===quarter) &&
      (!owner || a.v.owner === owner) &&
      (!horizon ||
        (validDate(a.v.due) &&
          day(a.v.due) >= day(anchor) &&
          day(a.v.due) < day(anchor) + horizon)),
  );
  const grouping = (a: (typeof actions)[number]) => [
    a.v.programme || "Assign programme",
    a.v.initiative || "Assign initiative",
    a.v.deliveryProject || "Assign delivery project",
  ];
  const groups = new Map<string, typeof actions>();
  for (const a of visible) {
    const key = JSON.stringify(grouping(a));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(a);
  }
  const periods=[...new Set(visible.map(a=>period(a.v.due)))].sort();
  const dated = visible.filter(
    (a) => validDate(a.v.start) && validDate(a.v.due) && a.v.start <= a.v.due,
  );
  const start = Math.min(...dated.map((a) => day(a.v.start))),
    span = Math.max(...dated.map((a) => day(a.v.due))) - start + 1;
  const status = (a: (typeof actions)[number]) =>
    !a.open
      ? "Closure recorded"
      : ["Cancelled", "Suspended"].includes(a.v.progress) &&
          a.v.decisionReason?.trim()
        ? a.v.progress
        : a.v.progress === "In progress"
          ? "In progress"
          : ["Retest", "Closed"].includes(a.v.progress)
            ? "Retest pending"
            : "Planned";
  const categories = [
    "Planned",
    "In progress",
    "Retest pending",
    "Closure recorded",
    "Suspended",
    "Cancelled",
  ].filter(
    (c) =>
      !["Suspended", "Cancelled"].includes(c) ||
      actions.some((a) => status(a) === c),
  );
  const bucket = (s: string) =>
    s && Number.isFinite(+s) && +s >= 0
      ? +s <= 8
        ? "≤8 h"
        : +s <= 24
          ? "9–24 h"
          : ">24 h"
      : "Unknown";
  const unresolved=visible.filter(a=>a.open);
  const blocked=new Set(unresolved.filter(a=>(a.v.blocked==="Yes"||a.v.projectStatus==="Blocked")&&a.v.deliveryProject).map(a=>JSON.stringify(grouping(a))));
  const health = [...new Set(visible.map(action=>JSON.stringify(grouping(action).slice(0,2))))].map(key=>{
    const rows=visible.filter(a=>JSON.stringify(grouping(a).slice(0,2))===key);
    return {key,name:grouping(rows[0]).slice(0,2).join(" / "),total:rows.length,closed:rows.filter(a=>!a.open).length,
      blocked:rows.filter(a=>a.open&&(a.v.blocked==="Yes"||a.v.projectStatus==="Blocked")).length,
      overdue:rows.filter(a=>a.open&&validDate(a.v.due)&&a.v.due<referenceDay(p)).length};
  });
  const stakes=visible.filter(a=>a.v.investment?.trim());
  const owners=[...new Set(unresolved.map(a=>a.v.owner||""))];
  return (
    <section className="panel portfolio-v7">
      <h2>Corrective delivery · {actions.length} actions</h2>
      {actions.some(a=>!a.v.programme||!a.v.initiative||!a.v.deliveryProject)&&<div className="note">Assignment review · Use the prioritised backlog below to assign programme, initiative and delivery project.
      {actions.filter(a=>!a.v.programme||!a.v.initiative||!a.v.deliveryProject).map(a=><a key={a.id} className="entry" href={link("assess",a.id)}>{a.id} · {a.title}</a>)}</div>}
      <div className="line">
        <label>Strategic focus<select value={initiative} onChange={e=>I(e.target.value)}>
         <option value="">All initiatives</option>
         {[...new Map(actions.map(a=>[JSON.stringify([a.v.programme,a.v.initiative]),grouping(a).slice(0,2).join(" / ")])).entries()].map(([key,title])=><option value={key} key={key}>{title}</option>)}
        </select></label>
        <label>
          Portfolio from
          <input
            type="date"
            value={anchor}
            onChange={(e) => validDate(e.target.value) && A(e.target.value)}
          />
        </label>
        <label>
          Delivery owner
          <select value={owner} onChange={(e) => selectOwner(e.target.value)}>
            <option value="">All owners</option>
            {[...new Set(actions.map((a) => a.v.owner).filter(Boolean))].map(
              (o) => (
                <option key={o}>{o}</option>
              ),
            )}
          </select>
        </label>
        <label>Due quarter<select value={quarter} onChange={e=>{Q(e.target.value);H(0)}}>
          <option value="">All quarters</option>
          {[...new Set(actions.map(a=>period(a.v.due)))].sort().map(q=><option key={q}>{q}</option>)}
        </select></label>
        {[0, 30, 60, 90, 84].map((n) => (
          <button key={n} aria-pressed={!quarter && n === horizon} onClick={() => {H(n);Q("")}}>
            {n === 84 ? "12 weeks" : n ? n + " days" : "All dates"}
          </button>
        ))}
      </div>
      <p>
        {visible.length} of {actions.length} tickets due in this view. The
        schedule and totals below follow these filters. Progress counts recorded
        closures only. Suspended and cancelled work remains unresolved.
      </p>
      <h3>Transformation portfolio · {p.demo?"scenario":"as of"} {referenceDay(p)}</h3>
      <div className="v7-summary" aria-live="polite">
        <strong>{new Set(visible.filter(a=>a.v.initiative).map(a=>JSON.stringify(grouping(a).slice(0,2)))).size} initiatives</strong>
        <strong>{[...groups.values()].filter(g=>g[0].v.deliveryProject).length} projects · {blocked.size} blocked</strong>
        <strong>{unresolved.length} open actions · {unresolved.filter(a=>a.v.progress==="Retest"&&a.v.blocked!=="Yes").length} awaiting retest</strong>
        <strong>{visible.length-unresolved.length} / {visible.length} validated closures</strong>
      </div>
      {health.length>0 && <details><summary>Initiative health · {health.length} groups</summary>
        <p>Validated closures among selected actions. Overdue work can also be blocked.</p>
        <div className="scope-counts">{health.map(h=><button key={h.key} onClick={()=>I(h.key===initiative?"":h.key)} aria-pressed={initiative===h.key}>
          {h.name}<progress aria-hidden value={h.closed} max={h.total}/>
          {h.closed} / {h.total} validated · {h.blocked} blocked · {h.overdue} overdue
        </button>)}</div>
      </details>}
      <p>Milestones validated · {visible.filter(a=>a.v.milestone&&!a.open).length} of {visible.filter(a=>a.v.milestone).length}. Independent assurance is outside this exercise.</p>
      <div className="line spread"><h3>Transformation schedule · 2026–2028</h3>
       <button onClick={()=>save("portfolio-selection",{asOf:referenceDay(p),framework:p.framework,fictional:p.demo,filters:{owner,initiative,quarter,horizon,anchor},health,actions:visible.map(a=>({id:a.id,...a.v,status:status(a)}))})}>Export {visible.length} portfolio actions</button>
      </div>
      <p>Planned intervals by action. The marker shows {referenceDay(p)}. Later dates are forecasts. Only recorded closures count as delivered.</p>
      <div className="strategic-time register-scroll" tabIndex={0} role="region" aria-label="Three-year transformation timeline">
        <div><div className="years"><b>Initiative / action</b><span>2026</span><span>2027</span><span>2028</span></div>
        {dated.filter(a=>a.v.start<"2029-01-01"&&a.v.due>="2026-01-01").sort((a,b)=>a.v.start.localeCompare(b.v.start)).map(a=>{
          const t=(s:string)=>Math.min(100,Math.max(0,100*(day(s)-day("2026-01-01"))/1096))
          const at=t(referenceDay(p)),begin=t(a.v.start),end=Math.min(100,t(a.v.due)+100/1096)
          const state=!a.open?"closed":a.v.blocked==="Yes"||a.v.projectStatus==="Blocked"?"blocked":a.v.due<referenceDay(p)?"overdue":"scheduled"
          return <a key={a.id} data-state={state} href={link("assess",a.id)}>
            <span><b>{a.v.initiative||a.title}</b><small>{a.id} · {state} · {a.v.start} → {a.v.due}</small></span>
            <span className="interval" aria-hidden>{at>0&&at<100&&<i style={{left:at+"%"}}/>}<b style={{left:begin+"%",width:(end-begin)+"%"}}/></span>
          </a>
        })}
        </div>
      </div>
      <p>{visible.length-dated.filter(a=>a.v.start<"2029-01-01"&&a.v.due>="2026-01-01").length} selected actions outside the window or missing valid dates.</p>
      <ProjectBoard actions={actions} visible={visible} l={l}/>
      <details><summary>Workload and investment · {stakes.length} estimates entered</summary>
      {owners.map(o=>{
        const items=unresolved.filter(a=>(a.v.owner||"")===o),known=items.filter(a=>bucket(a.v.effort)!=="Unknown");
        return <p key={o}>{o||"Unassigned"} · {known.reduce((n,a)=>n+Number(a.v.effort),0)} h across {known.length} of {items.length} open actions</p>
      })}
      {stakes.map(a=><p key={a.id}>{a.id} · {a.v.investment}</p>)}</details>
      <details><summary>Prioritised backlog · edit delivery assignments</summary>
      {unresolved.map(a=><details key={a.id}><summary>{a.v.priority||"Unranked"} · {a.id} · {a.v.action||m.correction}</summary>
        <fieldset disabled={!!p.caseDate} className="formgrid">
        {["programme","initiative","deliveryProject","owner","dependency","effort","investment","benefit"].map((k,i)=>
         <label key={k}>{["Programme name","Strategic initiative","Delivery project","Accountable owner","Dependency","Estimated hours","Investment and currency","Risk reduction objective"][i]}
         <input maxLength={180} value={a.v[k]||""} type={k==="effort"?"number":"text"} min={k==="effort"?0:undefined} onChange={e=>{
           const value=e.currentTarget.value;
           if(k==="effort"&&Number(value)<0)return;
           update({findings:{...l,entries:{...l.entries,[a.id]:{...a.v,[k]:value,action:a.v.action||m.correction}}}});
         }}/></label>)}
        </fieldset><a className="external" href={link("assess",a.id)}>Review priority, retest and validate closure</a>
      </details>)}</details>
      {periods.length>0?<div className="register-scroll" role="region" aria-label="Quarterly delivery lanes" tabIndex={0}>
        <table className="delivery-lanes">
          <caption>Delivery milestones by due quarter</caption>
          <thead><tr><th scope="col">Initiative / project</th>{periods.map(k=><th key={k} scope="col">{k}</th>)}</tr></thead>
          <tbody>{[...groups].map(([key,tickets])=><tr key={key}>
            <th scope="row">{grouping(tickets[0]).join(" → ")}</th>
            {periods.map(k=><td key={k}>{tickets.filter(t=>period(t.v.due)===k).map(a=>
              <a key={a.id} className="entry" data-delivery={a.open?a.v.blocked==="Yes"?"blocked":"open":"closed"} href={link("assess",a.id)}>
                <strong>{a.id} · {a.v.milestone || a.v.action || m.correction}</strong>
                <br/>{a.v.due || "Undated"} · {a.v.owner || "Unassigned"} · {status(a)}
                {a.open && a.v.blocked==="Yes"?" · Blocked":""}
              </a>)}</td>)}
          </tr>)}</tbody>
        </table>
      </div>:<p>No matching action deadlines. Check date and owner filters or record a corrective action in Assessment.</p>}
      {[...groups].map(([i, tickets]) => {
        return (
          <details key={i}>
            <summary>
              {grouping(tickets[0]).join(" → ")} ·{" "}
              {tickets.filter((t) => !t.open).length} / {tickets.length} closed
            </summary>
            <progress
              aria-label={
                "Recorded closures for " + grouping(tickets[0]).join(" · ")
              }
              max={tickets.length}
              value={tickets.filter((t) => !t.open).length}
            />
            <p>
              {tickets.reduce(
                (sum, a) =>
                  sum +
                  (bucket(a.v.effort) === "Unknown" ? 0 : Number(a.v.effort)),
                0,
              )}{" "}
              h estimated across{" "}
              {tickets.filter((a) => bucket(a.v.effort) !== "Unknown").length}{" "}
              of {tickets.length} tickets. Missing estimates remain unknown.
            </p>
            <div className="ticket-board">
              {categories.map((c) => (
                <div key={c}>
                  <b>{c}</b>
                  {tickets
                    .filter((a) => status(a) === c)
                    .map((a) => (
                      <a
                        className="external"
                        key={a.id}
                        href={link("assess", a.id)}
                      >
                        {a.id} · {a.v.action || "Define action"} ·{" "}
                        {a.v.owner || "Unassigned"} · {a.v.effort || "?"} h ·{" "}
                        {a.v.investment || "Cost unknown"}
                        <br />
                        {a.v.benefit || m.correction} ·{" "}
                        {a.v.milestone || "Milestone pending"}
                        {a.v.dependency && " · " + a.v.dependency}
                        {["Cancelled", "Suspended"].includes(c) &&
                          " · " + a.v.decisionReason}
                        {a.v.riskDecision && " · " + a.v.riskDecision}
                      </a>
                    ))}
                </div>
              ))}
            </div>
          </details>
        );
      })}
      <div className="line">
        {categories.map((c) => (
          <b key={c}>
            {c} · {visible.filter((a) => status(a) === c).length}
          </b>
        ))}
        <span>
          Blocked ·{" "}
          {visible.filter((a) => a.open && a.v.blocked === "Yes").length}
        </span>
      </div>
      <h3>Priority by effort</h3>
      <div className="register-scroll" tabIndex={0} role="region" aria-label="Priority by effort">
        <table>
          <thead>
            <tr>
              <th>Priority</th>
              {["≤8 h", "9–24 h", ">24 h", "Unknown"].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {["Critical", "High", "Routine", "Unassigned"].map((x) => (
              <tr key={x}>
                <th>{x}</th>
                {["≤8 h", "9–24 h", ">24 h", "Unknown"].map((y) => (
                  <td key={y}>
                    {
                      visible.filter(
                        (a) =>
                          (a.v.priority || "Unassigned") === x &&
                          bucket(a.v.effort) === y,
                      ).length
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Implementation timeline</h3>
      <p>
        {dated.length} of {visible.length} actions have ordered start and due
        dates. Select a reference for ownership, blockers, approval and retest.
      </p>
      {error && <p role="alert">{error}</p>}
      <div
        className="register-scroll editable"
        tabIndex={0}
        role="region"
        aria-label="Corrective delivery"
      >
        <table>
          <thead>
            <tr>
              {[
                "Finding",
                "Owner",
                "Status",
                "Start",
                "Due",
                "Delivery window",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((a) => (
              <tr key={a.id}>
                <th scope="row">
                  <a className="external" href={link("assess", a.id)}>
                    {a.id}
                  </a>
                </th>
                <td>{a.v.owner || "Assign"}</td>
                <td>
                  {status(a)}
                  {a.open && a.v.blocked === "Yes" ? " · Blocked" : ""}
                  {a.open && a.v.due && a.v.due < (referenceDay(p))
                    ? " · Overdue"
                    : ""}
                </td>
                {["start", "due"].map((k) => (
                  <td key={k}>
                    <input
                      aria-label={a.id + " action " + k}
                      type="date"
                      value={a.v[k] || ""}
                      disabled={!!p.caseDate || !a.open}
                      onChange={(e) => {
                        const record = {
                          ...a.v,
                          [k]: e.target.value,
                          action: a.v.action || m.correction,
                        };
                        if (
                          record.due &&
                          record.start &&
                          record.due < record.start
                        ) {
                          E("Due date precedes start.");
                          return;
                        }
                        E("");
                        update({
                          findings: {
                            ...l,
                            entries: { ...l.entries, [a.id]: record },
                          },
                        });
                      }}
                    />
                  </td>
                ))}
                <td style={{ minWidth: 240 }}>
                  {dated.includes(a) ? (
                    <div className="time-track">
                      <i
                        style={{
                          bottom: 14,
                          height: 12,
                          background: a.open ? "var(--accent)" : "var(--muted)",
                          left: ((day(a.v.start) - start) * 100) / span + "%",
                          width:
                            ((day(a.v.due) - day(a.v.start) + 1) * 100) / span +
                            "%",
                        }}
                      />
                    </div>
                  ) : (
                    "Unscheduled"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
