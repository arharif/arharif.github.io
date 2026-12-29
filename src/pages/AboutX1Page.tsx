import {profile} from "@/content/portfolio";
import { Activity, Compass, Network, ScanLine, ShieldCheck, Waypoints } from "lucide-react";
import "./advisory.css";
import { LightTrails } from "@/components/LightTrails";
import { CSSProperties, KeyboardEvent, SyntheticEvent, useState } from 'react';

const portraitUrl = '/profile/anass-rharif.webp';

const capabilities = [
  { name: 'Cyber Strategy & Governance', alignment: 'Business Direction & Accountability', description: "I can help translate business objectives into cybersecurity strategies, governance structures, policies, roadmaps, responsibilities and executive performance indicators.", focus: 'Strategy · Governance · Investment · Accountability · Enterprise risk' },
  { name: 'Risk & Assurance', alignment: 'Risk Visibility & Confidence', description: "I can support risk assessments, control testing, evidence evaluation, gap analysis and prioritization of corrective actions against relevant frameworks.", focus: 'Risk scenarios · Control assurance · Evidence · Residual risk · Executive reporting' },
  { name: 'Security Architecture & Controls', alignment: 'Secure Design & Control Effectiveness', description: "I can evaluate security architectures, identify control weaknesses and help define practical technical safeguards, secure design principles and implementation priorities.", focus: 'Architecture · Requirements · Control design · Technology patterns · Effectiveness' },
  { name: 'Identity, Privacy & Trust', alignment: 'Access, Data & Digital Trust', description: "I can support identity and access governance, data protection, privacy considerations and responsible information-sharing practices.", focus: 'Identity governance · Privileged access · Privacy · Data protection · Accountability' },
  { name: 'Operational Resilience', alignment: 'Continuity & Recovery', description: "I can help identify critical services and dependencies, assess operational exposure, and develop continuity, recovery and resilience improvements.", focus: 'Critical services · Continuity · Recovery · Dependencies · Crisis readiness' },
  { name: 'AI Security & Governance', alignment: 'Responsible Innovation', description: "I can support secure AI adoption, AI risk assessment, governance structures, evaluation, responsible implementation and ongoing monitoring.", focus: 'AI governance · Model risk · Security · Assurance · Responsible adoption' },
  {name:"Forward Deployed Engineering (FDE)",alignment:"Strategy into delivery",description: "I can help translate complex business needs into deployable engineering solutions, prototype and integrate AI-enabled tools, automate GRC workflows, develop decision support and validate solutions with operational teams.",focus:"Pilot an access control for one service, measure disruption and document the rollback."},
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
function selectWithArrows(event: KeyboardEvent<HTMLButtonElement>, current: number, total: number, select: (index: number) => void) {
  const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
  if (!delta && event.key !== 'Home' && event.key !== 'End') return;
  event.preventDefault();
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? total - 1 : (current + delta + total) % total;
  select(next);
  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
}

export function AboutX1Page() {
  const [selected, setSelected] = useState(0);
  const [stage, setStage] = useState(0);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const imageFailed = (event: SyntheticEvent<HTMLImageElement>) => { event.currentTarget.hidden = true; setPortraitFailed(true); };
  const capability = capabilities[selected];
  const currentStage = roadmap[stage];

  return <article className="executive-about">
    <header className="executive-hero glass">
      <figure className={`executive-portrait ${portraitFailed ? 'has-fallback' : ''}`}><img src={portraitUrl} width="96" height="96" loading="eager" decoding="async" referrerPolicy="no-referrer" alt="Professional portrait of Anass Rharif" onError={imageFailed} /><span className="portrait-fallback" aria-hidden={!portraitFailed}>AR</span></figure>
      <div>
        <p className="academic-eyebrow">{profile.name} · {profile.position}</p>
        <h1>Cybersecurity Advisory</h1>
        <p>{profile.summary}</p>
        <p>{profile.education}</p>
        <a className="x1-link" href={profile.development.url}>{profile.development.title} · View credential ↗</a>
        <details className="x1-details"><summary>Advisory approach and capabilities</summary>
        <p>I am a Cybersecurity Governance, Risk &amp; Advisory professional with experience across cybersecurity, enterprise risk, regulatory compliance and technology within the payments and financial services environment. I help organisations translate complex cyber risks, regulatory expectations and technical requirements into clear business priorities, pragmatic control strategies and actionable transformation programmes. My focus is on connecting cybersecurity with business objectives, ensuring that investment, remediation and governance decisions are directed toward the risks that matter most.</p>
        <p>My approach goes beyond determining whether an organisation is simply compliant or non compliant. I seek to understand what the business is protecting, where material exposure exists, whether controls are appropriately designed and operating effectively, and where management attention is most needed. From there, I help establish clear ownership, prioritise remediation based on risk and business impact, and provide leadership with the visibility, evidence and confidence required to make informed decisions and strengthen long term cyber resilience.</p>
        <p>Cybersecurity &amp; GRC Consultant specializing in enterprise security strategy, regulatory alignment, digital operational resilience, and AI governance across financial services and payment ecosystems.</p>
        <p>I help organizations bridge the gap between complex regulatory expectations and practical, business-aligned execution. My advisory work focuses on moving financial and payment institutions from fragmented security controls to structured, measurable, and audit-ready governance programs.</p>
        <p><strong>Core Advisory &amp; Consulting Capabilities</strong></p>
        <ul className="list-disc pl-5">
          <li><strong>Governance, Risk &amp; Compliance (GRC):</strong> Enterprise risk management, security maturity assessments, control mapping, and executive reporting</li>
          <li><strong>Multi-Framework &amp; Payment Compliance:</strong> ISO/IEC 27001, NIST CSF, NIST SP 800-53, PCI DSS, and SOC 2</li>
          <li><strong>Regulatory &amp; Resilience Alignment:</strong> DORA (Digital Operational Resilience Act), NIS2, GDPR, and EU AI Act governance</li>
          <li><strong>Operational Resilience &amp; Continuity:</strong> ICT risk governance, third-party risk management, and BCP/DR testing</li>
          <li><strong>Identity, Privacy &amp; Emerging Tech:</strong> IAM governance, data protection, and AI security frameworks</li>
          <li><strong>Pre-Sales &amp; Client Advisory:</strong> Translating regulatory and architectural requirements into clear, risk-based executive roadmaps</li>
        </ul>
        <p>I view cybersecurity not merely as a technical control layer, but as a core enabler of institutional trust, resilience, and sustainable growth.</p>
        <p>Beyond client engagements, I publish practical GRC frameworks, maturity assessment tools, and emerging technology governance resources on my independent platform.</p>
        <p>Platform · <a href="https://arharif.github.io/">arharif.github.io</a></p>
        </details>
        <div className="executive-contact" aria-label="Contact Anass Rharif">
          <a href="mailto:rharifanass@gmail.com">Email Anass</a>
          <a href="https://www.linkedin.com/in/rharif-anass-/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
        </div>
      </div>
    </header>

    <section className="about-section" aria-labelledby="capability-title">
    <p className="academic-eyebrow">My Key Advisory Focus</p><h2 id="capability-title">Connected Cyber Capabilities</h2>
    <div className="capability-map"><div className="capability-branches">{capabilities.map((c,i)=><button key={c.name} aria-controls="capability-detail" aria-pressed={i===selected} onClick={()=>setSelected(i)} onKeyDown={e=>selectWithArrows(e,selected,capabilities.length,setSelected)} style={{'--mark':['#287b7c','#b28b4a','#5279ae','#9569ad','#49855b','#9c5b6e','#657986'][i]} as CSSProperties}>{c.name}</button>)}</div>
    <div id="capability-detail" aria-live="polite"><Network aria-hidden="true"/><p className="academic-eyebrow">Business &amp; risk outcomes</p><h3>{capability.name}</h3><p>{capability.description}</p><h4>{capability.alignment}</h4><p>{capability.focus}</p></div></div></section>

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
      <button className="cycle-return" onClick={()=>{setStage(0);document.getElementById("stage-understand")?.focus()}}>↶ Return to Understand with lessons from Evolve</button>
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

    <footer className="executive-objective"><blockquote><strong>My objective is to turn cyber risk into clearer decisions, stronger resilience and greater confidence in the organisation’s ability to operate and transform securely.</strong></blockquote></footer>
  </article>;
}
