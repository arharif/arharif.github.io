import { Link } from "react-router-dom";
import { ArrowUpRight, Layers, Play } from "lucide-react";
import { base, image, go } from "./paths";
import { frameworkIds, names } from "../console/editions";
import { safeStorage } from "@/lib/storage";
import {
  consoleProjectKey,
  savedPersonalProjects,
} from "../console/savedProjects";

export function Welcome() {
  return (
    <>
      <header className="a2-welcome">
        <picture>
          <source media="(max-width:760px)" srcSet="/art/campus/small.webp" />
          <img
            fetchPriority="high"
            width="1080"
            height="720"
            src="/art/campus/campus.webp"
            alt=""
          />
        </picture>
        <div>
          <h1>Master cybersecurity in practice.</h1>
          <p>
            Learn how critical services work, assess the controls that protect
            them and lead a response when they fail.
          </p>
          <div className="hx-actions">
            <button
              className="hx-btn primary"
              onClick={() => {
                const t = document.getElementById("frameworks");
                t?.focus();
                t?.scrollIntoView();
              }}
            >
              <Layers />
              Explore frameworks
            </button>
            <Link className="hx-btn" to={base + "?area=cases"}>
              <Play />
              Start a guided experience
            </Link>
          </div>
        </div>
      </header>
      <h2 className="a2-heading">Choose your journey</h2>
      <nav className="a2-choices" aria-label="Choose your journey">
        {(
          [
            [
              0,
              "Learn a framework",
              "Explore the structure and try a worked example.",
              "?goal=learn#frameworks",
            ],
            [
              4,
              "Assess an organisation",
              "Define scope, review evidence and plan improvements.",
              "?area=work",
            ],
            [
              11,
              "Rehearse a crisis",
              "Make decisions under pressure in a fictional industry.",
              "?area=cases&step=crisis",
            ],
          ] as const
        ).map(([tile, title, text, url]) => (
          <Link key={title} to={base + url}>
            <img width="128" height="128" alt="" src={image(tile)} />
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
            <ArrowUpRight />
          </Link>
        ))}
      </nav>
    </>
  );
}
export function Workspaces() {
  const projects = savedPersonalProjects();
  const demos = frameworkIds.filter((id) =>
    safeStorage.get(consoleProjectKey(id) + "-demo"),
  );
  return (
    <section className="a2-workspaces">
      <h1>My Workspaces</h1>
      <p>
        Projects stay in this browser. Export a project before clearing site
        data. Use fictional or sanitised references only.
      </p>
      <div className="hx-actions">
        <Link className="hx-btn primary" to={base + "?goal=assess#frameworks"}>
          Choose a framework
        </Link>
        <Link className="hx-btn" to={base + "?area=cases"}>
          Case Files
        </Link>
      </div>
      <h2 className="a2-heading">Personal projects</h2>
      {!projects.length && (
        <p>
          No saved personal projects found. Choose a framework to define your
          first scope.
        </p>
      )}
      {projects.map(({ framework: f, name, timestamp }) => (
        <article className="a2-box" key={f}>
          <h3>
            {names[f]} · {name}
          </h3>
          {timestamp > 0 && (
            <p>Last saved {new Date(timestamp).toLocaleString()}</p>
          )}
          <div className="hx-actions">
            {[
              ["Resume", "bench"],
              ["Evidence Journey", "evidence"],
              ["Plan", "planner"],
              ["Briefing", "brief"],
            ].map(([label, v]) => (
              <Link className="hx-btn" key={v} to={go(f, v, "work")}>
                {label}
              </Link>
            ))}
          </div>
        </article>
      ))}
      <h2 className="a2-heading">Fictional projects</h2>
      <div className="hx-actions">
        {!demos.length
          ? "No demos saved yet."
          : demos.map((f) => (
              <Link key={f} className="hx-btn" to={go(f, "bench", "demo")}>
                {names[f]} demo
              </Link>
            ))}
      </div>
    </section>
  );
}
