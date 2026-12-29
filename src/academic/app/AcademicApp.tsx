import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { safeStorage } from "@/lib/storage";
import { consoleProjectKey } from "../console/savedProjects";
import type {Framework} from "../console/editions";
import StandardsLanding from "../console/StandardsLanding";

const Console = lazy(() => import("../console/Console"));
const LegacyAcademy = lazy(() => import("./LegacyAcademy"));
const base = "/x1-academic";
const primary = ["", "/explore", "/assess-simulate", "/implement-plan"];
const equivalent: Record<string, string> = {
  "/standards": "profile",
  "/knowledge-graph": "graph",
  "/assess": "profile",
  "/simulate": "risk",
  "/risk-register": "matrix",
  "/report": "executive",
  "/simulate/privacy": "flow",
  "/implement": "planner",
};

export default function AcademicApp() {
  const location = useLocation(),
    navigate = useNavigate();
  const path = location.pathname.slice(base.length).replace(/\/+$/, ""),
    query = new URLSearchParams(location.search);
  const enterprise = /^\/frameworks\/(iso-22301|itgc|soc-2)$/.exec(path)?.[1];
  const inConsole = primary.includes(path) || Boolean(enterprise),
    destination = equivalent[path];
  const previous = useRef(false);
  const [hasPreviousSession, retainPreviousSession] = useState(false);
  // Detailed historic links (task IDs, case selections, graph nodes or other editions)
  // retain their original editors. A bookmarked dashboard opens its new counterpart.
  const compatible =
    (!query.has("standard") ||
      ["nist-csf-2", "iso-27001", "pci-dss"].includes(
        query.get("standard")!,
      )) &&
    Array.from(query.keys()).every((k) => k === "standard") &&
    !location.hash;
  const redirect = !inConsole && destination && compatible && !previous.current;
  useEffect(() => {
    if (inConsole) {
      previous.current = false;
      return;
    }
    if (redirect) return;
    previous.current = true;
    retainPreviousSession(true);
    if (destination && compatible) {
      const params = new URLSearchParams(location.search);
      params.set("previous", "1");
      navigate(
        {
          pathname: location.pathname,
          search: params.toString(),
          hash: location.hash,
        },
        { replace: true },
      );
    }
  }, [inConsole, redirect, destination, compatible, location, navigate]);
  if (redirect) {
    const framework=(query.get("standard") || "nist-csf-2") as Framework;
    query.set("standard",framework);
    query.set("desk","tool-"+destination);
    query.set("mode",safeStorage.get(consoleProjectKey(framework))==="demo"?"demo":"work");
    return <Navigate replace to={base + "/?" + query} />;
  }
  if (enterprise) return <Navigate replace to={`${base}?standard=${enterprise}`} />;
  const workspace = path ? <Console /> : <StandardsLanding />;
  return (
    <Suspense fallback={<main role="status">Opening X1 Academic…</main>}>
      {hasPreviousSession || !inConsole ? (
        <LegacyAcademy>{inConsole ? workspace : undefined}</LegacyAcademy>
      ) : (
        workspace
      )}
    </Suspense>
  );
}
