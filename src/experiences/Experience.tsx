import { lazy, Suspense } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { areas, routes, type Destination } from "./registry";
import { Radio, Building2, Folders, UsersRound, Flag } from "lucide-react";
import "./experiences.css";
const Gallery = lazy(() => import("./Gallery"));
const pages = {
  "crisis-room": lazy(() => import("./Service").then((m) => ({ default: m.Crisis }))),
  "industry-twins": lazy(() => import("./Service").then((m) => ({ default: m.Twins }))),
  "evidence-passport": lazy(() => import("./Passport")),
  boardroom: lazy(() => import("./Boardroom")),
  "idea-museum": Gallery,
  counterargument: () => <Gallery debate />,
  observatory: lazy(() => import("./Observatory")),
  "arcade-trials": lazy(() => import("./Trials")),
  "world-tour": lazy(() => import("./Tour")),
  "field-missions": lazy(() => import("./Progress")),
};
export default function Experience({ route }: { route: Destination }) {
  const Page = pages[route.id as keyof typeof pages];
  const [params] = useSearchParams();
  const [verb, label, parent] = areas[route.area];
  const links =
    route.area === "field"
      ? routes.filter((r) => ["idea-museum", "crisis-room", "arcade-trials"].includes(r.id))
      : routes.filter((r) => r.area === route.area || r.area === "field");
  if(route.id==="world-tour")return <Suspense fallback={<p role="status">Opening World Tour…</p>}><Page/></Suspense>
  if (route.area === "academic" || route.area === "field") {
    const Icon =
      (
        {
          "crisis-room": Radio,
          "industry-twins": Building2,
          boardroom: UsersRound,
          "evidence-passport": Folders,
        } as Record<string, typeof Radio>
      )[route.id] ?? Flag;
    return (
      <article className="xp hx-activity" data-tool={route.id}>
        <div className="hx-title">
          <Icon />
          <h1>{route.title}</h1>
          <span>{route.description}</span>
        </div>
        <Suspense fallback={<p role="status">Opening {route.title}…</p>}>
          <Page />
        </Suspense>
      </article>
    );
  }
  return (
    <article className="xp" data-area={route.area}>
      <header>
        <div className="xp-label">
          <Link to={parent}>← {label}</Link> / {verb}
        </div>
        <h1>{route.title}</h1>
        <p>{route.description}</p>
        <nav aria-label="Related experiences">
          {links.map((r) => (
            <Link
              key={r.id}
              aria-current={r.id === route.id ? "page" : undefined}
              to={
                r.path +
                (r.area === "field" && params.has("week")
                  ? "?week=" + encodeURIComponent(params.get("week") ?? "")
                  : "")
              }
            >
              {r.title}
            </Link>
          ))}
        </nav>
      </header>
      <Suspense fallback={<p role="status">Opening {route.title}…</p>}>
        <Page />
      </Suspense>
    </article>
  );
}
