import {checkpoint,checkpointKey,preview,exportRaw} from "./checkpoint";
import {newPractice} from "../pro/completed";
import {exercise,invalidate} from "../pro/intelligence";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { blank, demoProject, parseProject, syncPlan, type Project } from "./project";
import type { Framework } from "./catalogue";

type Mode = "demo" | "work";
type Change = (p: Project) => Project;
type Context = {
  project: Project;
  change: (update: Change) => void;
  tryDemo: () => void;
  startBlank: (after?: () => void) => void;
  resetDemo: () => void;
  previous:()=>void;
  resume: () => void;
  importFile: (file: File, sameSlot?: boolean) => Promise<void>;
  pending: { message: string; apply: () => void } | null;
  cancel: () => void;
  message: string;
  persistence: string;
  retry:()=>void;
  notify: (message: string) => void;
};
import { consoleProjectKey, markPersonalProjectSaved } from "./savedProjects";

const Store = createContext<Context | null>(null);
export function ProjectProvider({
  framework,
  snapshot,
  practiceCopy=false,
  openDemo = false,
  openPersonal = false,
  children,
}: {
  framework: Framework;
  snapshot?:Project; practiceCopy?:boolean;
  openDemo?: boolean;
  openPersonal?: boolean;
  children: ReactNode;
}) {
  const id = new URLSearchParams(location.search).get("engagement");
  const named = id && /^[0-9a-f-]{36}$/.test(id) && !openDemo;
  const upgraded = practiceCopy && new URLSearchParams(location.search).get("case") === "practice-v10";
  const key = consoleProjectKey(framework)+(upgraded ? ":case-copy-v10" : practiceCopy ? ":case-copy-v4" : named ? ":engagement:"+id : "");
  const cache = useRef<Partial<Record<Mode, Project>>>({});
  const last = useRef<Partial<Record<Mode, string | null>>>({});
  function read(mode: Mode) {
    if (cache.current[mode]) return cache.current[mode]!;
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key + "-" + mode);
    } catch {
      /* Continue in memory when storage is disabled. */
    }
    const p = raw
      ? parseProject(raw)
      : mode === "demo"
        ? practiceCopy ? newPractice(framework) : demoProject(framework)
        : blank(framework);
    if(!raw&&p.demo&&!practiceCopy)p.findings=exercise(p);
    if (p.framework !== framework || p.demo !== (mode === "demo"))
      throw Error("The saved project does not match this workspace.");
    // Allocate identity on first use. Older backups remain readable and are written only on save.
    p.identity ??= {id:crypto.randomUUID(),created:new Date().toISOString(),framework:p.framework,demo:p.demo};
    last.current[mode] = raw;
    return (cache.current[mode] = p);
  }
  const [initial] = useState(() => {
    if(snapshot)return {p:snapshot,notice:""};
    try {
      return {
        p: read(!openPersonal && (openDemo || localStorage.getItem(key) === "demo") ? "demo" : "work"),
        notice: "",
      };
    } catch {
      return {
        p: blank(framework),
        notice:
          "Local storage could not be restored. Export changes to keep a copy.",
      };
    }
  });
  const [project, setProject] = useState(initial.p),
    [message, notify] = useState(initial.notice);
  const current = useRef(project);
  const [persistence,status]=useState(initial.notice?"Restore failed":last.current[project.demo?"demo":"work"]?"Saved on this device":"No changes yet");
  useEffect(()=>{
    if(persistence!=="Save failed") return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue=true}
    const guard=(e:MouseEvent)=>{if((e.target as Element)?.closest?.("a[href]")&&!window.confirm("Changes are unsaved. Leave without exporting?")){e.preventDefault();e.stopPropagation()}}
    window.addEventListener("beforeunload",warn);document.addEventListener("click",guard,true)
    return ()=>{window.removeEventListener("beforeunload",warn);document.removeEventListener("click",guard,true)}
  },[persistence]);
  const [pending, setPending] = useState<Context["pending"]>(null);
  function commit(p: Project, notice = "") {
    if(snapshot){notify("Read-only snapshot. Open Try demo for editable work.");return}
    p.identity ??= {id:crypto.randomUUID(),created:new Date().toISOString(),framework:p.framework,demo:p.demo};
    const mode = p.demo ? "demo" : "work";
    cache.current[mode] = p;
    current.current = p;
    setProject(p);
    try {
      const stored = localStorage.getItem(key + "-" + mode);
      if (named && localStorage.getItem(key+"-work:archive"))throw Error("This engagement is archived. Restore it from Workspaces to edit.");
      if (stored !== (last.current[mode] ?? null))
        throw Error(
          "The saved copy changed in another tab or could not be read. Export this copy before leaving.",
        );
      const raw = JSON.stringify(p);
      if (new Blob([raw]).size > 3000000)
        throw Error("Project exceeds the 3 MB storage limit.");
      // Never replace a readable backup with a project that cannot be reopened.
      parseProject(raw);
      localStorage.setItem(key + "-" + mode, raw);
      last.current[mode] = raw;
      localStorage.setItem(key, mode);
      if (named) localStorage.setItem(key+"-saved",new Date().toISOString()); else if (mode === "work") markPersonalProjectSaved(framework);
      status("Saved on this device");notify(notice);
    } catch (e) {
      status("Save failed");notify(
        e instanceof Error
          ? e.message
          : "Browser storage is unavailable. Export a copy.",
      );
    }
  }
  function switchMode(mode: Mode) {
    if (persistence === "Save failed" && !window.confirm("Switch away from unsaved changes? Export a recovery copy first to keep them.")) return;
    try {
      commit(
        read(mode),
        mode === "demo"
          ? "Fictional scenario ready. Changes are saved separately."
          : "Personal project opened.",
      );
    } catch {
      notify(
        "The saved project could not be read. Your stored copy is protected.",
      );
    }
  }
  const consumedDemoRequest = useRef(false);
  useEffect(() => {
    if (snapshot||!openPersonal) return;
    if (current.current.demo) switchMode("work");
    else if (!initial.notice) {
      // Remember a personal selection without creating an untouched project.
      try { localStorage.setItem(key,"work") } catch { notify("Storage unavailable. Export your project before leaving.") }
    }
  }, [openPersonal]);
  useEffect(() => {
    if (snapshot||initial.notice||!openDemo) {
      consumedDemoRequest.current = false;
    } else if (!consumedDemoRequest.current) {
      consumedDemoRequest.current = true;
      if (!current.current.demo) switchMode("demo");
      else if(!last.current.demo) commit(current.current, "SAMPLE DATA · Fictional scenario ready.");
    }
  }, [openDemo]);

  function confirm(message: string, apply: () => void, target?: Mode) {
    if (snapshot) return notify("Read-only preview. Return to a saved case to make changes.");
    setPending({
      message,
      apply: () => {
        setPending(null);
        try {
          const mode = target ?? (current.current.demo ? "demo" : "work");
          checkpoint(key+"-"+mode,last.current[mode]??null);
          apply();
        } catch {
          notify("Replacement cancelled. Check available storage and reload the latest saved copy.");
        }
      },
    });
  }
  function startBlank(after?: () => void) {
    try {
      const existing = read("work");
      const empty = blank(framework);
      if (named) empty.identity = existing.identity;
      const hasWork =
        Object.keys(existing.assessments).length ||
        existing.risks.length ||
        existing.tasks.length ||
        existing.flow.length ||
        JSON.stringify(existing) !==
          JSON.stringify({ ...blank(framework), start: existing.start });
      if (hasWork)
        confirm(
          "Replace the personal project for this standard with a blank assessment? Export it first to keep a copy.",
          () => { commit(empty, "Blank project created."); after?.(); }, "work",
        );
      else {
        commit(empty, "Blank project ready.");
        after?.();
      }
    } catch {
      notify(
        "Your saved project could not be opened. Export the current project before leaving.",
      );
    }
  }
  async function importFile(file: File, sameSlot = false) {
    try {
      if (file.size > 3000000)
        throw Error("Choose a project backup up to 3 MB.");
      const raw=await file.text();
      const p = parseProject(raw);
      if(p.caseDate)throw Error("Open Try demo to start from the baseline. A dated snapshot cannot replace an editable project.")
      if (named && (p.demo || (p.identity && current.current.identity && p.identity.id!==current.current.identity.id)))
        throw Error("Restore a different engagement as a separate workspace.");
      if (named && !p.identity) p.identity = current.current.identity;
      if(sameSlot && p.demo !== current.current.demo) throw Error("Switch to the matching fictional or personal slot before importing.");
      if (p.framework !== framework)
        throw Error(
          "Select the matching standard before importing this project.",
        );
      read(p.demo ? "demo" : "work");
      confirm(
        "Import “" +
          p.name +
          "” (" + preview(p) + ") into the " +
          (p.demo ? "fictional demo" : "personal project") +
          " slot for this standard?",
        () => commit(p, "Project imported."), p.demo ? "demo" : "work",
      );
    } catch (e) {
      notify(
        e instanceof Error && !(e instanceof SyntaxError) && e.name !== "ZodError"
          ? e.message
          : "Invalid project file. Check the version and record values.",
      );
    }
  }
  const slot = key + (project.demo ? "-demo" : "-work");
  function previous(){
    try {
      const raw=localStorage.getItem(checkpointKey(slot));
      if(!raw) return notify("No earlier replacement on this device.");
      const copy=parseProject(raw);
      // Older named slots predate project identities. Bind only an untagged, same-slot recovery copy.
      if (named && !copy.identity) copy.identity = project.identity;
      if(copy.demo!==project.demo || copy.framework!==framework || copy.caseDate || (named && copy.identity?.id!==project.identity?.id)) throw Error();
      confirm("Restore "+preview(copy)+"? The current copy will become the recovery copy.",()=>commit(copy,"Earlier copy restored."));
    } catch { notify("Recovery copy could not be verified. No changes made.") }
  }
  if(initial.notice && (openPersonal||openDemo)) {
    const original=key+(openDemo?"-demo":"-work");
    return <main className="xpro"><section role="alert">
      <h1>Workspace could not be restored</h1>
      <p>The original is protected. Save the raw file for recovery before making changes.</p>
      <button onClick={()=>{try{
        const raw=localStorage.getItem(original);
        if(raw!==null)return exportRaw(raw,framework+"-original");
      }catch{} notify("Original unavailable. Check browser storage permissions.")}}>Export original</button>
      <p>{message}</p><a href="/x1-academic/?desk=workspaces">Workspaces</a>
    </section></main>
  }
  return (
    <Store.Provider
      value={{
        project,previous,persistence,retry:()=>commit(current.current),
        change: (update) => {
          if(snapshot){notify("Read-only snapshot. Open Try demo for editable work.");return}
          const before = current.current;
          const next = update(before);
          if(before.findings && before.findings===next.findings &&
            (next.assets!==before.assets || next.name!==before.name || next.scope!==before.scope || next.trustCategories!==before.trustCategories ||
            (["service","assets","dependencies"] as const).some(k=>before.professional?.[k]!==next.professional?.[k])))
            {next.findings=invalidate(before.findings);next.scopeReview=undefined;}
          if(next.findings?.baseline!==before.findings?.baseline||before.scopeReview&&before.findings!==next.findings&&Object.entries(next.findings?.entries??{}).some(([id,v])=>{
            const old=before.findings?.entries[id];return old?.scope!==v.scope||old?.rationale!==v.rationale||old?.validation!==v.validation||(old?.finding==="Not Applicable")!==(v.finding==="Not Applicable")
          }))next.scopeReview=undefined;
          const result = next.assessments === before.assessments && next.risks === before.risks && next.scope === before.scope && next.trustCategories===before.trustCategories
            ? next
            : syncPlan(next, before);
          commit(result.scenario ? {...result, scenario: {...result.scenario, edited:true}} : result, result.planIssue === before.planIssue ? "" : result.planIssue);
        },
        message,
        notify,
        tryDemo: () => switchMode("demo"),
        resume: () => switchMode("work"),
        startBlank,
        resetDemo: () => {
          const demo=practiceCopy ? newPractice(framework) : demoProject(framework);
          if(!practiceCopy)demo.findings=exercise(demo);
          confirm("Reset the fictional scenario? Replace "+preview(project)+" with "+preview(demo)+". A local recovery copy replaces the previous checkpoint.",()=>commit(demo,"Demo reset."));
        },
        pending,
        cancel: () => setPending(null),
        importFile,
      }}
    >
      {children}
    </Store.Provider>
  );
}
export function useProject() {
  const state = useContext(Store);
  if (!state) throw Error("Missing project.");
  return state;
}
export function downloadProject(project: Project) {
  exportRaw(JSON.stringify(project), project.framework + (project.demo ? "-demo" : "-project"));
}
