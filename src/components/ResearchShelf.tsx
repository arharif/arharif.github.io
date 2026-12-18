import {Link} from "react-router-dom";
import {profile} from "@/content/portfolio";

export function ResearchShelf({portfolio = false}: {portfolio?: boolean}) {
  return <section className="x1-research" id="research" aria-labelledby="x1-research-title">
    <div><span className="x1-kicker">Research / Anass Rharif</span>
      <h2 id="x1-research-title">Can we trust the detector?</h2>
      <p>{profile.research}</p>
      <Link className="x1-link" to={portfolio ? "/knowledge-atlas?topic=models" : "/about-x1"}>
        {portfolio ? "Explore AI oversight" : "Meet the researcher"} →</Link>
    </div>
    <div>{profile.publications.map(p => <article key={p.url}>
      <span className="x1-kicker">{p.venue}</span><h3><a href={p.url}>{p.title} ↗</a></h3>
      <p>{p.detail}</p>{"doi" in p && <small>DOI {p.doi}</small>}
    </article>)}</div>
  </section>;
}
