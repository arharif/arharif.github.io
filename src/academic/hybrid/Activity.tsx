import { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import { routeFor } from "@/experiences/registry";
import Desk from "./Desk";
const Experience = lazy(() => import("@/experiences/Experience"));
const Atlas = lazy(() => import("@/pages/KnowledgeAtlas"));
const Lab = lazy(() => import("@/components/RecoveryBench"));
export default function Activity() {
  const { pathname } = useLocation();
  const route = routeFor(pathname),
    atlas = pathname.startsWith("/knowledge-atlas");
  return (
    <Desk
      title={"X1 " + (route?.title ?? (atlas ? "Knowledge Atlas" : "Decision Lab"))}
      description={
        route?.description ??
        (atlas
          ? "Trace evidence to framework sources and practice scenarios."
          : "Compare service recovery decisions and queue clearance.")
      }
    >
      <Suspense fallback={<p role="status">Opening workspace…</p>}>
        {route ? <Experience key={route.id} route={route} /> : atlas ? <Atlas /> : <Lab />}
      </Suspense>
    </Desk>
  );
}
