import { ArrowUpRight, BookOpen, Gamepad2, ShieldCheck } from "lucide-react";
import { prepareJourney } from "@/components/UniverseTransition";
import { activeGames } from "@/components/arcade/entertainment/catalogue";
import { Link } from "react-router-dom";

import { RecoveryBench } from "@/components/RecoveryBench";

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
    sub: `Race, explore and compete across ${activeGames.length} original browser games.`,
    action: "Play games",
  },
];
export function Gateway() {
  return (
    <section className="gateway">
      <header className="gateway-hero x1-horizon">
        <img src="/art/cosmos.webp" srcSet="/art/cosmos-small.webp 600w, /art/cosmos.webp 1440w" sizes="(max-width: 1260px) 100vw, 1260px" alt="" fetchPriority="high" />
        <span className="x1-kicker">X1 Universe</span>
        <h1>Clear Thinking for a<br />connected world.</h1>
        <p>Investigate risk, explore new ideas and put your decisions to the test.</p>
        <div className="x1-actions">
          <Link to="/x1-academic">Launch X1 Academic <ArrowUpRight size={18} aria-hidden="true"/></Link>
          <Link to="/knowledge-atlas">Knowledge Atlas</Link>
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
                fetchPriority="auto"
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
      <RecoveryBench preview />
    </section>
  );
}
