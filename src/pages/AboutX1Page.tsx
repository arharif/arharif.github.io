import { Activity, ArrowUpRight, Compass, Download, Network, ScanLine, ShieldCheck, Waypoints } from "lucide-react";
import "./advisory.css";
import { LightTrails } from "@/components/LightTrails";
import { CSSProperties, KeyboardEvent, useState } from 'react';
import { Link } from "react-router-dom";
import { profile } from "@/content/portfolio";

const radarCapabilities = [
  { name: 'Cyber Strategy & Governance', alignment: 'Business Direction & Accountability', description: 'Connect security priorities, governance and investment to business direction and clear accountability.', focus: 'Strategy · Governance · Investment · Accountability · Enterprise risk' },
  { name: 'Risk & Assurance', alignment: 'Risk Visibility & Confidence', description: 'Create visibility over material cyber exposure and confidence in whether controls are working as intended.', focus: 'Risk scenarios · Control assurance · Evidence · Residual risk · Executive reporting' },
  { name: 'Security Architecture & Controls', alignment: 'Secure Design & Control Effectiveness', description: 'Translate risk and security requirements into coherent, scalable controls that work in practice.', focus: 'Architecture · Requirements · Control design · Technology patterns · Effectiveness' },
  { name: 'Identity, Privacy & Trust', alignment: 'Access, Data & Digital Trust', description: 'Strengthen access, accountability and the protection of sensitive information across digital services.', focus: 'Identity governance · Privileged access · Privacy · Data protection · Accountability' },
  { name: 'Operational Resilience', alignment: 'Continuity & Recovery', description: 'Improve the organisation’s ability to withstand disruption and recover its critical services.', focus: 'Critical services · Continuity · Recovery · Dependencies · Crisis readiness' },
  { name: 'AI Security & Governance', alignment: 'Responsible Innovation', description: 'Support responsible AI adoption through practical governance, security and assurance.', focus: 'AI governance · Model risk · Security · Assurance · Responsible adoption' },
] as const;

const roadmap = [
  { id: 'understand', stage: 'Understand', shortLabel: 'Business context', title: 'Business Context & Critical Outcomes', purpose: 'Understand strategy, critical services, stakeholders, regulatory context and technology dependencies before defining the security response.', executiveQuestion: 'What must the organisation protect and enable?', decision: 'Protect', principle: 'Business Led', focus: 'Business strategy · Critical services · Stakeholders · Dependencies · Regulatory context · Risk appetite', outcome: 'Clear security mandate, scope and understanding of what matters most.' },
  { id: 'assess', stage: 'Assess', shortLabel: 'Risk & exposure', title: 'Risk, Exposure & Current Capability', purpose: 'Build an evidence based view of material cyber risk, control weaknesses and current capability.', executiveQuestion: 'Where are we exposed, and why does it matter?', decision: 'Prioritise', principle: 'Risk Informed', focus: 'Risk scenarios · Threat exposure · Control gaps · Dependencies · Residual risk', outcome: 'A defensible view of priority risks and capability gaps.' },
  { id: 'define', stage: 'Define', shortLabel: 'Strategic direction', title: 'Target State & Strategic Direction', purpose: 'Define the security posture and capabilities required to support business objectives.', executiveQuestion: 'What level of security and resilience does the organisation need?', decision: 'Decide', principle: 'Executive Ready', focus: 'Target state · Risk appetite · Strategic priorities · Capability objectives · Investment themes', outcome: 'An agreed direction connecting business ambition, cyber risk and security priorities.' },
  { id: 'transform', stage: 'Transform', shortLabel: 'Roadmap & controls', title: 'Roadmap, Controls & Operating Model', purpose: 'Translate priorities into governance, architecture, controls, ownership and sequenced initiatives.', executiveQuestion: 'What needs to change, in what sequence, and who owns it?', decision: 'Invest', principle: 'Technology Aware', focus: 'Roadmap · Architecture · Controls · Operating model · Ownership · Dependencies · Investment', outcome: 'A practical, owned and prioritised transformation roadmap.' },
  { id: 'assure', stage: 'Assure', shortLabel: 'Evidence & confidence', title: 'Evidence, Effectiveness & Confidence', purpose: 'Determine whether controls are implemented, effective and producing the intended reduction in risk.', executiveQuestion: 'Can management trust that our controls work?', decision: 'Assure', principle: 'Evidence Driven', focus: 'Evidence · Testing · Effectiveness · Residual risk · Audit readiness · Reporting', outcome: 'Clear confidence in control effectiveness, remaining exposure and required action.' },
  { id: 'evolve', stage: 'Evolve', shortLabel: 'Resilience & adaptation', title: 'Measurement, Resilience & Adaptation', purpose: 'Use metrics, incidents, intelligence, assurance findings and business change to adapt cybersecurity priorities.', executiveQuestion: 'Are we becoming more resilient as the organisation and threat environment evolve?', decision: 'Adapt', principle: 'Resilience Focused', focus: 'Metrics · KRIs · KPIs · Incidents · Threat intelligence · Recovery · Lessons learned', outcome: 'A cybersecurity capability that evolves with business and risk.' },
] as const;

const stageIcons = [Compass, ScanLine, Network, Waypoints, ShieldCheck, Activity];
const vertices = radarCapabilities.map((_, index) => {
  const angle = -Math.PI / 2 + index * Math.PI / 3;
  return [250 + Math.cos(angle) * 167, 250 + Math.sin(angle) * 167] as const;
});
const radarPoints = vertices.map(([x, y]) => `${x},${y}`).join(' ');

function selectWithArrows(event: KeyboardEvent<HTMLButtonElement>, current: number, total: number, select: (index: number) => void) {
  const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
  if (!delta && event.key !== 'Home' && event.key !== 'End') return;
  event.preventDefault();
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? total - 1 : (current + delta + total) % total;
  select(next);
  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
}

export function AboutX1Page() {
  const [radar, setRadar] = useState(0);
  const [stage, setStage] = useState(0);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const capability = radarCapabilities[radar];
  const [activeX, activeY] = vertices[radar];
  const currentStage = roadmap[stage];

  return <article className="executive-about">
    <header className="executive-hero glass">
      <figure className={`executive-portrait ${portraitFailed ? "has-fallback" : ""}`}>
        {!portraitFailed && <img src="/profile/anass-rharif.webp" width={200} height={200} decoding="async" alt="Portrait of Anass Rharif" onError={() => setPortraitFailed(true)} />}
        {portraitFailed && <span className="portrait-fallback" aria-hidden="true">AR</span>}
      </figure>
      <div className="portfolio-intro">
        <h1>{profile.name}</h1>
        <p className="portfolio-position">{profile.position}</p>
        <p>{profile.summary}</p>
        <div className="executive-contact" aria-label="Contact Anass Rharif">
          <a href="/profile/anass-rharif-cv.pdf" download><Download size={16} aria-hidden="true" /> Download CV (PDF)</a>
          <a href={`mailto:${profile.email}`}>Email Anass</a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn <ArrowUpRight size={15} aria-hidden="true" /></a>
        </div>
      </div>
    </header>

    <section className="about-section portfolio-record" aria-labelledby="professional-profile">
      <h2 id="professional-profile">Professional profile</h2>
      <div className="portfolio-grid">
        <div className="portfolio-panel">
          <h3>Experience &amp; education</h3>
          <dl>
            <div><dt>Industry</dt><dd><a href={profile.linkedin}>{profile.affiliation}</a></dd></div>
            <div><dt>Engineering degree</dt><dd>{profile.education}</dd></div>
            <div><dt>Doctoral research</dt><dd>{profile.research}</dd></div>
            <div><dt>Verified professional development</dt><dd><a href={profile.development.url}>{profile.development.title}</a></dd></div>
          </dl>
        </div>
        <div className="portfolio-panel">
          <h3>Research &amp; publications</h3>
          <ul className="portfolio-works">
            {profile.publications.map(work => <li key={work.title}>
              <small>{work.venue}</small>
              <a href={work.url}>{work.title} <ArrowUpRight size={14} aria-hidden="true" /></a>
              <p>{work.detail}</p>
            </li>)}
          </ul>
        </div>
      </div>
    </section>

    <section className="about-section" aria-labelledby="capability-title">
      <h2 id="capability-title">Cybersecurity Advisory</h2>
      <div className="radar-layout">
        <div className="radar-visual">
          <svg viewBox="0 0 500 500" role="img" aria-labelledby="radar-title radar-desc">
            <title id="radar-title">Enterprise cybersecurity capability model</title>
            <desc id="radar-desc">Six connected advisory areas. The selected area is {capability.name}.</desc>
            <polygon className="radar-field" points={radarPoints} />
            <g className="radar-axes">{vertices.map(([x, y]) => <line key={x + ":" + y} x1="250" y1="250" x2={x} y2={y} />)}</g>
            <line className="radar-active-axis" x1="250" y1="250" x2={activeX} y2={activeY} />
            <g className="radar-vertices">{vertices.map(([cx, cy], index) => <circle key={index} cx={cx} cy={cy} r={radar === index ? 11 : 6} className={radar === index ? "is-active" : ""} />)}</g>
            <circle className="radar-core" cx="250" cy="250" r="59" />
            <text x="250" y="255" textAnchor="middle">ADVISORY</text>
          </svg>
        </div>
        <div>
          <div className="radar-selectors" role="group" aria-label="Explore enterprise cybersecurity capabilities">
            {radarCapabilities.map(({ name }, index) => <button type="button" key={name} aria-pressed={radar === index}
              className={radar === index ? "is-active" : ""} onClick={() => setRadar(index)}
              onKeyDown={event => selectWithArrows(event, index, radarCapabilities.length, setRadar)}>{name}</button>)}
          </div>
          <div className="executive-detail" aria-live="polite">
            <h3>{capability.name}</h3><p>{capability.description}</p>
            <dl><div><dt>Strategic alignment</dt><dd>{capability.alignment}</dd></div><div><dt>Typical focus</dt><dd>{capability.focus}</dd></div></dl>
          </div>
        </div>
      </div>
    </section>

    <section className="about-section advisory-journey" aria-labelledby="journey-title"><p className="academic-eyebrow">Cybersecurity Advisory Journey</p><h2 id="journey-title">From Business Context to Resilient Outcomes</h2><p className="section-copy">A six-stage journey from business context and risk insight to transformation, assurance and resilience.</p><p className="journey-cue">Select a stage to explore its decision, focus and outcome.</p>
      <div className="roadmap" role="tablist" aria-label="Cybersecurity advisory journey" style={{ '--journey-progress': `${stage / (roadmap.length - 1) * 100}%` } as CSSProperties}>
        <svg className="journey-path" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><linearGradient id="journey-gradient"><stop stopColor="var(--accent)"/><stop offset="1" stopColor="var(--accent-2)"/></linearGradient></defs><path className="journey-path-base" pathLength="5" d="M83 120 C140 120 190 160 250 160 S355 80 417 80 S522 160 583 160 S688 80 750 80 S855 160 917 160"/><path className="journey-path-progress" pathLength="5" strokeDasharray={`${Math.min(5, stage + 0.12)} 5`} d="M83 120 C140 120 190 160 250 160 S355 80 417 80 S522 160 583 160 S688 80 750 80 S855 160 917 160"/></svg>
        <LightTrails className="advisory-trails" />
        {roadmap.map((item, index) => {
          const Icon = stageIcons[index];
          return <button id={`stage-${item.id}`} key={item.id} type="button" role="tab"
            aria-selected={stage === index} aria-controls="journey-detail" tabIndex={stage === index ? 0 : -1}
            className={stage === index ? "is-active" : ""} data-reached={index <= stage}
            onClick={() => setStage(index)}
            onKeyDown={(event) => selectWithArrows(event, index, roadmap.length, setStage)}
          >
            <span className="milestone-copy"><strong>{item.stage}</strong><small>{item.shortLabel}</small></span>
            <i className="milestone-node" aria-hidden="true"><Icon size={17} /></i>
          </button>;
        })}
      </div>
      <div id="journey-detail" role="tabpanel" aria-labelledby={`stage-${currentStage.id}`} className="journey-detail" tabIndex={0}>
        <div key={currentStage.id} className="journey-content">
          <div className="journey-primary">
            <p className="stage-number">Stage {stage + 1} of {roadmap.length} · {currentStage.stage}</p>
            <h3>{currentStage.title}</h3>
            <h4>Business objective</h4>
            <p>{currentStage.purpose}</p>
            <div className="journey-signals"><span><small>Decision</small>{currentStage.decision}</span><span><small>Leadership principle</small>{currentStage.principle}</span></div>
          </div>
          <dl>
            <div><dt>Executive question</dt><dd>{currentStage.executiveQuestion}</dd></div>
            <div><dt>Activities</dt><dd>{currentStage.focus}</dd></div>
            <div><dt>Outcome</dt><dd>{currentStage.outcome}</dd></div>
          </dl>
        </div>
      </div>
    </section>

    <section className="about-section" aria-labelledby="portfolio-cases">
      <h2 id="portfolio-cases">Practitioner case studies</h2>
      <p className="section-copy">Explore fictional organisations and their editable assessment records in X1 Academic.</p>
      <div className="portfolio-grid portfolio-cases">
        {[
          ["iso-22301", "Payment services continuity", "Evaluate recovery targets, critical dependencies and exercise evidence."],
          ["itgc", "Financial reporting controls", "Scope systems and test technology controls with a traceable sample."],
          ["soc-2", "SaaS readiness", "Map Trust Services Criteria to process owners, evidence and remediation."],
        ].map(([standard, title, description]) => <Link className="portfolio-panel" key={standard}
          to={`/x1-academic/assess-simulate?standard=${standard}&view=workpapers&demo=1`}>
          <h3>{title}</h3><p>{description}</p><ArrowUpRight size={17} aria-hidden="true" />
        </Link>)}
      </div>
    </section>
  </article>;
}
