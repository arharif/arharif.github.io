import { ArrowUpRight, BookOpen, Gamepad2, ShieldCheck } from "lucide-react";
import { prepareJourney } from "@/components/UniverseTransition";
import { Link } from "react-router-dom";

const worlds = [
  {
    id: "academic",
    path: "/x1-academic",
    icon: ShieldCheck,
    load: () => import("@/academic/app/AcademicApp"),
    title: "X1 Academic",
    sub: "Explore standards, assess controls and build implementation plans.",
    action: "Explore standards",
  },
  {
    id: "insights",
    path: "/insights-innovation",
    icon: BookOpen,
    load: () => import("./Insights"),
    title: "X1 Insights & Innovation",
    sub: "Read essays on technology, philosophy and human behaviour.",
    action: "Read insights",
  },
  {
    id: "games",
    path: "/games",
    icon: Gamepad2,
    load: () => import("@/components/GamesHub"),
    title: "X1 Arcade",
    sub: "Race, explore and compete across 30 original browser games.",
    action: "Play games",
  },
];
export function Gateway() {
  return (
    <section className="gateway">
      <header className="gateway-hero">
        <h1>Clear Thinking for a More Intelligent Digital World.</h1>
        <div className="gateway-byline">
          <p>Practical tools for cybersecurity and governance, essays from X1 Insights, and original games.</p>
          <Link to="/about-x1"><span>Created by <strong>Anass Rharif</strong></span><ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </header>
      <nav className="destinations" aria-label="X1 universes">
        {worlds.map((world) => (
          <Link
            key={world.id}
            className={"destination dest-" + world.id}
            to={world.path}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch") {
                prepareJourney();
                void world.load().catch(() => undefined);
              }
            }}
            onFocus={() => {
              prepareJourney();
              void world.load().catch(() => undefined);
            }}
          >
            <div className="destination-art">
              <img
                src={`/art/${world.id}.webp`}
                alt=""
                srcSet={`/art/${world.id}-small.webp 448w, /art/${world.id}.webp 768w`}
                sizes="(max-width: 700px) calc(100vw - 36px), (max-width: 1260px) 32vw, 400px"
                width="768"
                height="341"
                loading={world.id === "academic" ? "eager" : "lazy"}
                fetchPriority={world.id === "academic" ? "high" : "auto"}
                decoding="async"
              />
            </div>
            <div className="destination-copy">
              <div className="destination-title">
                <world.icon size={19} strokeWidth={1.7} aria-hidden="true" />
                <h2>{world.title}</h2>
              </div>
              <p>{world.sub}</p>
              <span className="destination-action">{world.action}<ArrowUpRight size={16} aria-hidden="true" /></span>
            </div>
          </Link>
        ))}
      </nav>
    </section>
  );
}
