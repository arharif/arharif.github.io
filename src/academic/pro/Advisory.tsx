import { useState } from "react";
import { cases } from "../console/catalogue";
import { names, type Framework } from "../console/editions";
import { decisions, sectors } from "./advisory";
import { demoUrl } from "./shared";

export function Advisory({
  framework,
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
                width={1672} height={941} decoding="async"
                sizes="(max-width: 700px) 94vw, (max-width: 1100px) 44vw, 380px"
                srcSet={"/art/advisory/" + image + "-640.webp 640w, /art/advisory/" + image + ".webp 1672w"}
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
            <a className="external" href={demoUrl(f)}>
              Open decision brief →
            </a>
          </div>
        </div>
        <nav className="case-path" aria-label="Advisory lifecycle">
          {stages.map(([label, d], i) => (
            <a key={d} href={demoUrl(f,d)}>
              {i + 1}. {label}
            </a>
          ))}
        </nav>
      </section>
    </>
  );
}
