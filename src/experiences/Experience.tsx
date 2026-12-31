import { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import { areas, routes, type Destination } from "./registry";
import "./experiences.css";
const Gallery = lazy(() => import("./Gallery"));
const pages = {
  "idea-museum": Gallery,
  counterargument: () => <Gallery debate />,
  observatory: lazy(() => import("./Observatory")),
  "arcade-trials": lazy(() => import("./Trials")),
  "world-tour": lazy(() => import("./Tour")),
};
export default function Experience({ route }: { route: Destination }) {
  const Page = pages[route.id as keyof typeof pages];
  const [verb, label, parent] = areas[route.area];
  const links = routes.filter(r=>r.area===route.area)
  if(route.id==="world-tour")return <Suspense fallback={<p role="status">Opening World Tour…</p>}><Page/></Suspense>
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
              to={r.path}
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
