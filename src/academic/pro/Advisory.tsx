import { useState } from "react";
import { cases } from "../console/catalogue";
import { names, type Framework } from "../console/editions";
import { decisions, sectors } from "./advisory";
import { url } from "./shared";

export function Advisory({
  framework,
  demo,
}: {
  framework: Framework;
  demo: boolean;
}) {
  const [f, select] = useState(framework);
  const engagement = cases[f];
  const stages = [
    ["Discover", "learn"],
    ["Diagnose", "assess"],
    ["Design", "plan"],
    ["Transform", "implement"],
    ["Assure", "evidence"],
    ["Sustain", "monitor"],
  ];
  return (
    <>
      <nav className="brief-steps" aria-label="Academic journeys">
        {[
          ["Learn", "learn", "Explore the standard"],
          ["Assess", "assess", "Test a control"],
          ["Decide", "board", "Review the evidence"],
        ].map(([title, d, detail]) => (
          <a href={url(d, framework, demo)} key={d}>
            <strong>{title}</strong>
            {detail}
          </a>
        ))}
      </nav>
      <section className="advisory-cases">
        <h2>Advisory engagements</h2>
        <p>
          Choose a fictional case to follow a decision from discovery through
          ongoing review.
        </p>
        <div className="case-grid">
          {sectors.map(([title, image, alt, story, ids]) => (
            <article key={title}>
              <img
                loading="lazy"
                src={"/art/advisory/" + image + ".webp"}
                alt={alt}
              />
              <div>
                <h3>{title}</h3>
                <p>{story}</p>
                {ids.map((id) => (
                  <button
                    key={id}
                    aria-pressed={f === id}
                    onClick={() => select(id)}
                  >
                    {names[id]}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
        <div className="case-brief" aria-live="polite">
          <div>
            <small>
              {names[f]} · {engagement.owner}
            </small>
            <h3>{engagement.name}</h3>
            <p>{engagement.scope}</p>
          </div>
          <div>
            <strong>{decisions[f][0]}</strong>
            <p>{decisions[f][1]}</p>
            <a className="external" href={url("board", f, true)}>
              Open decision brief →
            </a>
          </div>
        </div>
        <nav className="case-path" aria-label="Advisory lifecycle">
          {stages.map(([label, d], i) => (
            <a key={d} href={url(d, f, true)}>
              {i + 1}. {label}
            </a>
          ))}
        </nav>
      </section>
    </>
  );
}
