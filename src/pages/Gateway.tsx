import { ArrowUpRight, BookOpen, Gamepad2, ShieldCheck } from "lucide-react";
import { prepareJourney } from "@/components/UniverseTransition";
import { catalog } from "@/components/arcade/playverse";
import type { PointerEvent } from "react";
import { Link } from "react-router-dom";

const worlds = [
  {
    id: "academic",
    path: "/x1-academic",
    icon: ShieldCheck,
    title: "X1 Academic",
    sub: "Cybersecurity for humans and agents.",
    action: "Explore standards",
  },
  {
    id: "insights",
    path: "/insights-innovation",
    icon: BookOpen,
    title: "X1 Insights & Innovation",
    sub: "Explore. Question. Understand.",
    action: "Read insights",
  },
  {
    id: "games",
    path: "/games",
    icon: Gamepad2,
    title: "X1 Arcade",
    sub: `Play. Discover. Master. · ${catalog.length} games`,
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
        <h1>Clear thinking <span>for a <em>connected world.</em></span></h1>
        <p className="gateway-purpose">Explore knowledge, develop cybersecurity expertise and turn evidence into better decisions.</p>
      </header>
      <nav className="destinations" aria-label="X1 universes">
        {worlds.map((world) => (
          <Link
            key={world.id}
            className={"destination dest-" + world.id}
            to={world.path}
            onPointerMove={lightCard}
            onFocus={prepareJourney}
          >
            <div className="destination-art">
              {/* WebKit can fetch immediately on src or srcSet. Set dimensions and sizes first. */}
              <img
                alt={world.id === "academic" ? "A human hand reaches towards a translucent robotic hand" : world.id === "insights" ? "Researcher in a sunlit library" : "Game controller on a blue desk"}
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
