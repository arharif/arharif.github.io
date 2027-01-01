import { useLocation } from "react-router-dom";
import { useProject } from "../console/context";
import {
  stats,
  unassessed,
  type Assessment,
  type Project,
} from "../console/project";
import { frameworkIds, type Framework } from "../console/editions";
import { today } from "../studio/model";
import { defaults, assurance, type Pro } from "./engine";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
export const base = "/x1-academic/";
export function url(
  desk: string,
  f: Framework = "nist-csf-2",
  demo = false,
  item = "",
  q = "",
) {
  return (
    base +
    "?" +
    new URLSearchParams({
      desk,
      standard: f,
      mode: demo ? "demo" : "work",
      ...(item ? { item } : {}),
      ...(q ? { q } : {}),
    })
  );
}
export function demoUrl(f:Framework,desk="learn"){
 return url(desk,f,true)+"&case=practice-v4"
}
export function route(search: string, path: string) {
  const params = new URLSearchParams(search),
    course = path.match(/^\/x1-academic\/course\/([a-z0-9-]+)\/?$/)?.[1],
    f = (course || params.get("standard")) as Framework;
  return {
    f: frameworkIds.includes(f) ? f : frameworkIds[0],
    desk: course ? "learn" : path.startsWith("/crisis-room")
      ? "crisis"
      : params.get("desk") || (f ? "learn" : "home"),
    demo: !course && (params.get("mode") === "demo" || params.get("demo") === "1"),
    item: params.get("item") || "",
    q: params.get("q") || "",
  };
}
export const scale = [
  "Absent",
  "Planned",
  "Partial",
  "Operating",
  "Consistent",
];
export const num = (n: number) =>
  n.toLocaleString("en-GB", { maximumFractionDigits: 2 });
export const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export {save} from "../../lib/saveJson";
export function useDesk() {
  const store = useProject(),
    { project: p, change } = store,
    { search, pathname } = useLocation();
  const { desk, item, q } = route(search, pathname),
    f = p.framework,
    pro = p.professional ?? defaults;
  const update = (v: Partial<Project>) => change((prev) => ({ ...prev, ...v }));
  const edit = (v: Partial<Pro>) =>
    change((prev) => ({
      ...prev,
      professional: { ...(prev.professional ?? defaults), ...v },
    }));
  const assess = (id: string, v: Partial<Assessment>) =>
    change((prev) => ({
      ...prev,
      assessments: {
        ...prev.assessments,
        [id]: { ...(prev.assessments[id] ?? unassessed), ...v },
      },
    }));
  const slot=new URLSearchParams(search).get("engagement");
  const variant=new URLSearchParams(search).get("case");
  const suffix=p.demo&&["completed-v4","practice-v4","practice-v10","preview-v10"].includes(variant||"")?"&case="+variant:slot&&/^[0-9a-f-]{36}$/.test(slot)&&!p.demo?"&engagement="+slot:"";
  const link = (d: string, id = "", filter = "") =>
    url(d, f, p.demo, id, filter)+([ ...work,"learn","academy","executive","resources","search","labs","network","basics","twins","crisis"].includes(d)?suffix:"");
  const classic = (view: string) => {
    if (/^\/x1-academic\/?$/.test(pathname) && !new URLSearchParams(search).has("classic") && (new URLSearchParams(search).has("desk") || !["view","area","goal","coverage"].some(k => new URLSearchParams(search).has(k))))
      return link("tool-" + (view === "learn" ? "guide" : view));
    return base + (["graph", "learn", "governance"].includes(view) ? "explore" : view === "planner" ? "implement-plan" : "assess-simulate") + "/?standard=" + f + "&view=" + view + (p.demo ? "&demo=1" : "&project=personal" + suffix);
  };
  const binding = (id: string) => {
    const a = p.assessments[id] ?? unassessed;
    return JSON.stringify([
      f,
      p.name,
      p.scope,
      p.trustCategories,
      pro.service,
      pro.assets,
      pro.dependencies,
      a.asset,
      a.applicability,
      a.current,
      a.target,
      a.note,
    ]);
  };
  const status = (id: string) =>
    assurance(pro.proofs, id, today(), binding(id));
  return {
    ...store,
    p,
    pro,
    update,
    edit,
    assess,
    f,
    desk,
    item,
    q,
    link,
    classic,
    binding,
    status,
  };
}
export type Row = ReturnType<typeof stats>["rows"][number];
export function Title({
  nested=false,
  title,
  sub,
  children,
}: {
  title: string;
  nested?:boolean;
  sub?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="heading">
      <div>
        {nested?<h2>{title}</h2>:<h1>{title}</h1>}
        {sub && <p>{sub}</p>}
      </div>
      <div className="line">{children}</div>
    </div>
  );
}
export function Metrics({ data }: { data: [ReactNode, ReactNode][] }) {
  return (
    <div className="panel metrics">
      {data.map(([value, k], i) => (
        <div key={i}>
          <strong>{value}</strong>
          <span>{k}</span>
        </div>
      ))}
    </div>
  );
}
export function Field({
  name,
  value,
  set,
  type = "text",
  max = 240,
  options,
  placeholder,
}: {
  name: string;
  value: string;
  set: (s: string) => void;
  type?: string;
  max?: number;
  options?: readonly string[];
  placeholder?: string;
}) {
  return (
    <label>
      {name}
      {options ? (
        <select value={value} onChange={(e) => set(e.target.value)}>
          {options.map((v) => (
            <option key={v} value={v}>
              {v || "All"}
            </option>
          ))}
        </select>
      ) : type === "area" ? (
        <textarea
          maxLength={max}
          value={value}
          onChange={(e) => set(e.target.value)}
          placeholder={placeholder}
        />
      ) : (
        <input
          type={type}
          value={value}
          maxLength={max}
          onChange={(e) => set(e.target.value)}
          placeholder={placeholder}
        />
      )}
    </label>
  );
}
export function External({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      className="external"
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      {children} <ArrowUpRight size={14} />
    </a>
  );
}
export const work = [
 ...["scope","bench","evidence","brief","cases","guide","profile","governance","graph","flow","experiment","planner","assurance","workpapers","matrix","risk","executive","atlas"].map(v=>"tool-"+v),
  "scope",
  "assess",
  "ratings","maturity","roadmap",
  "risks",
  "evidence",
  "plan","delivery",
  "implement",
  "monitor","board",
];
export function Tabs() {
  const { link, desk } = useDesk();
  return (
    <nav className="tabs" aria-label="Project navigation">
      {["learn","plan","scope","assess","evidence","risks","roadmap","board"].map((d) => (
        <a
          href={link(d)}
          key={d}
          aria-current={desk === d ? "page" : undefined}
        >
          {d==="board"?"Boardroom":d==="evidence"?"Evidence":d==="monitor"?"Monitor & report":label(d)}
        </a>
      ))}
    </nav>
  );
}
export function Chip({ value }: { value: string }) {
  return (
    <span
      className={
        "chip " +
        (["Supported", "Accepted", "At target", "Pass", "Online"].includes(
          value,
        )
          ? "positive"
          : [
                "Conflict",
                "Contradicted",
                "Expired",
                "Fail",
                "Disrupted",
                "High",
                "Critical",
              ].includes(value)
            ? "negative"
            : "")
      }
    >
      {value}
    </span>
  );
}
