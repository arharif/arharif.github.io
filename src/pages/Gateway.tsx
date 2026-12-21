import { ArrowUpRight, BookOpen, Gamepad2, ShieldCheck } from "lucide-react";
import { prepareJourney } from "@/components/UniverseTransition";
import { activeGames } from "@/components/arcade/entertainment/catalogue";
import type { PointerEvent } from "react";
import { Link } from "react-router-dom";

const worlds = [
  {
    id: "academic",
    path: "/x1-academic",
    icon: ShieldCheck,
    load: () => import("@/academic/pro/Professional"),
    title: "X1 Academic",
    sub: "Assess cybersecurity controls and plan improvements.",
    action: "Explore standards",
  },
  {
    id: "insights",
    path: "/insights-innovation",
    icon: BookOpen,
    load: () => import("./Insights"),
    title: "X1 Insights & Innovation",
    sub: "Essays on technology, philosophy and human behaviour.",
    action: "Read insights",
  },
  {
    id: "games",
    path: "/games",
    icon: Gamepad2,
    load: () => import("@/components/GamesHub"),
    title: "X1 Arcade",
    sub: `Race, explore and compete in ${activeGames.length} original browser games.`,
    action: "Play games",
  },
];
function lightCard(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType === "touch" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const card = event.currentTarget;
  const box = card.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width;
  const y = (event.clientY - box.top) / box.height;
  card.style.setProperty("--light-x", 100 * x + "%");
  card.style.setProperty("--light-y", 100 * y + "%");
  card.style.setProperty("--tilt-x", (0.5 - y) * 5 + "deg");
  card.style.setProperty("--tilt-y", (x - 0.5) * 6 + "deg");
}

export function Gateway() {
  return (
    <section className="gateway">
      <header className="gateway-hero">
        <h1>Clear Thinking <span>for a <em>connected world.</em></span></h1>
      </header>
      <nav className="destinations" aria-label="X1 universes">
        {worlds.map((world) => (
          <Link
            key={world.id}
            className={"destination dest-" + world.id}
            to={world.path}
            onPointerMove={lightCard}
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
              {/* WebKit can fetch immediately on src or srcSet. Set dimensions and sizes first. */}
              <img
                alt={world.id === "academic" ? "Analyst reviewing network activity" : world.id === "insights" ? "Researcher in a sunlit library" : "Game controller on a blue desk"}
                width="506"
                height="850"
                fetchPriority={world.id === "academic" ? "high" : "auto"}
                decoding="async"
                sizes="(max-width: 740px) 43vw, (max-width: 1080px) 31vw, 370px"
                srcSet={`/art/gateway/${world.id}-small.webp 256w, /art/gateway/${world.id}.webp 506w`}
                src={`/art/gateway/${world.id}.webp`}
              />
            </div>
            <div className="destination-copy">
              <span className="destination-symbol"><world.icon size={22} strokeWidth={1.65} aria-hidden="true" /></span>
              <h2>{world.title}</h2>
              <p>{world.sub}</p>
              <span className="destination-action">{world.action}<ArrowUpRight size={16} aria-hidden="true" /></span>
            </div>
          </Link>
        ))}
      </nav>
    </section>
  );
}
