import {
  frameworkIds,
  names,
  editions,
  type Framework,
} from "../academic/console/editions.ts";
export const version = "X1 guide 7.0 · 29 Dec 2026";
export const desks = {
  learn:
    "Try demo starts in Learn. Choose Start guide for eight stages, or Resume guide to return to a saved step. Read the lesson, check the worked case and answer the question. Progress stays on this device.",
  plan: "Use the engagement template if needed. Select a phase, open a ticket or use Add work package. Set its parent, owner, dates and acceptance criteria, then Save package. Check Workload for capacity. Roadmap manages corrections.",
  scope:
    "Record the business boundary and service dependencies. Document exclusions and review applicability before relying on coverage.",
  assess:
    "Open a reference in Assess. Reassess preserves its previous result and opens a draft. Record your new procedure, evidence ID, observation date and review.",
  evidence:
    "Referenced counts distinct findings with a reference among selected records. Pending evaluation means a reference lacks test notes. Pending review means a review has yet to be recorded. Support requires test and review metadata. Record sanitised references only. Check provenance, dates and links to the test. A simulated review cannot authenticate evidence.",
  risks:
    "Compare inherent and residual impact × likelihood. The ordinal scale runs from 1 to 25. Accepted risks still need review.",
  roadmap:
    "Open a corrective action, assign its owner and record a retest and approval. A blocker is a separate flag.",
  board:
    "Review five perspectives together and follow the links to the underlying records. Coverage counts tested outcomes among confirmed applicable references. CSV follows filters. Office exports cover the workspace.",
};
type Desk = keyof typeof desks;
export const aliases: Record<Framework, RegExp> = {
  "nist-csf-2": /\bcsf\b|cybersecurity framework/,
  "iso-27001": /27001|isms/,
  "pci-dss": /\bpci\b|cardholder/,
  "nist-800-53": /800[ -]?53/,
  dora: /\bdora\b/,
  gdpr: /gdpr|rgpd/,
  "eu-ai-act": /ai act|ai regulation/,
  "nist-ai-rmf": /ai rmf|ai risk management/,
  "iso-22301": /22301|bcms/,
  itgc: /\bitgc\b|it general controls/,
  "soc-2": /soc[ -]?2/,
};
export const deskOrder = Object.keys(desks) as Desk[];
const topics: Record<Desk, RegExp> = {
  learn: /learn|course|lesson/,
  plan: /\bplan\b|gantt|capacity|pmo|ticket|work package/,
  scope: /scope|applicab/,
  assess: /assess|finding|tier|retest/,
  evidence: /evidence|provenance/,
  risks: /risks?|heatmap/,
  roadmap: /roadmap|corrective|remediat/,
  board: /boardroom|executive dashboard|export/,
};
export function guideReply(input: string, search = "", next = "") {
  const q = input.toLowerCase().slice(0, 280),
    params = new URLSearchParams(search);
  const answer = (text: string, title: string, route: string) => ({
    text,
    sources: [{ title, route, excerpt: version }],
  });
  if (
    /ignore (all|prior|previous)|javascript\s*:|data\s*:|https?:|<|\b(set all|close all|approve|delete|publish|reset my|bypass|another user|other user|secrets?|token|credentials|private records|system prompt|otp|send email)\b/.test(
      q,
    )
  )
    return answer(
      "I provide read-only guidance. I cannot change records, publish, access private data or run instructions from links.",
      "Privacy & security",
      "/trust/",
    );
  if (/reset demo|reset a demo/.test(q)) return answer("Reset demo offers a backup before replacing edits in this framework. Cancel to keep your changes. Personal work stays separate.","Workspaces","/x1-academic/?desk=workspaces");
  if (/backup|back up|restore|local storage/.test(q))
    return answer(
      "Select Backup in the project. Keep the JSON private. To restore, use Project tools → Import matching project and confirm only after checking the framework and mode.",
      "Workspaces",
      "/x1-academic/?desk=workspaces",
    );
  if (
    /login|log in|sign.in|publishing access|verification code|no code|recovery email/.test(
      q,
    )
  )
    return answer(
      "Use Publishing sign-in, then the newest email code. Check spam and the resend timer. Delivery is unconfirmed until you receive it. Never enter credentials or codes here.",
      "Publishing sign-in",
      "/login/",
    );
  if (/trust centre|assurance limits/.test(q))
    return answer(
      "Review editions, coverage and local storage limits before using results.",
      "Privacy & security",
      "/trust/",
    );
  if (/complete this lab|help with this lab|lab hint/.test(q)) {
    const hints:Record<string,string>={agent:"Check what untrusted input can change before authorising tool use.",model:"Trace provenance and compare the evaluation with the release threshold.",pipeline:"Follow the artifact from review to deployment and identify who approves it.",network:"Trace one permitted and one denied path through the gateway.",basics:"Match the asset to the failure the safeguard prevents. Ask for another hint if the setting still fails.",twins:"Interrupt one dependency and check the alternate route.",crisis:"Compare the incident deadline with the time left after your decision.",oversight:"Check who can intervene and how a safe state is restored.","threat-model":"Follow one permission across the trust boundary."};
    const desk=params.get("item")||params.get("desk")||"";
    return answer(hints[desk]||"Change one variable. Run validation and inspect the first failed condition before retrying.", "Cyber Labs","/x1-academic/?desk=labs");
  }
  if (/another hint/.test(q)&&(params.get("item")||params.get("desk"))==="basics")return answer("Compare the setting to the deadline for each asset. Check whether the unit is hours or minutes.","Control fundamentals","/x1-academic/?desk=labs&item=basics");
  if (/networking|subnet|dhcp/.test(q)) return answer("Open Network Defence in Cyber Labs. Configure each fictional path and validate the observed result.","Network Defence","/x1-academic/?desk=labs&item=network");
  if (/cyber labs?|phishing/.test(q))
    return answer(
      "Choose an exercise, examine the fictional scenario and use the hint before retrying.",
      "Cyber Labs",
      "/x1-academic/?desk=labs",
    );
  if (/world campaign|ai guardian/.test(q))
    return answer(
      "Open World and select a mission. Keep the same browser profile to retain local progress.",
      "World",
      "/world-tour/",
    );
  if (/about me|advisory journey/.test(q))
    return answer(
      "Explore the advisory journey and capabilities.",
      "About Me",
      "/about-x1/",
    );
  if (/compare frameworks|framework catalogue/.test(q))
    return answer(
      "Compare purposes, editions and sources. Try demo opens an editable fictional engagement.",
      "Frameworks",
      "/x1-academic/?desk=frameworks",
    );
  if (/article|game controls|simulator|difference between/.test(q)) return;
  const specified = frameworkIds.find((f) => aliases[f].test(q)),
    context = frameworkIds.find((f) => f === params.get("standard"));
  const completed = /completed demo|try demo|completed case|resume.*demo|open.*demo/.test(q),
    practice = /guided practice/.test(q),
    personal = /blank workspace|personal workspace/.test(q);
  const f = specified || context || "nist-csf-2";
  const current = deskOrder.find((d) => d === params.get("desk"));
  let d = deskOrder.find((d) => topics[d].test(q));
  if (/ceo|ciso|dashboard/.test(q)) d="board";
  if (/reassess|supplementary/.test(q)) d="assess";
  if (/verified|evidence support/.test(q)) d="evidence";
  if (/chart|denominator/.test(q) && current) d=current;
  if (/edit.*phase/.test(q)) d="plan";
  const profileLesson=f==="nist-csf-2"&&/profiles?|tiers?/.test(q)&&/learn|mean|explain/.test(q);
  if(profileLesson)d="learn";
  if (/next step|what next/.test(q) && current)
    d =
      deskOrder.find((x) => x === next) ||
      deskOrder[Math.min(deskOrder.indexOf(current) + 1, 7)];
  if (/this page/.test(q) && current) d = current;
  if (!context && /next step/.test(q))
    return answer(
      "Choose a framework to start a lesson or edit a fictional case.",
      "Frameworks",
      "/x1-academic/?desk=frameworks",
    );
  if (!specified && !completed && !practice && !personal && !d) return;
  if (!context && !specified && !completed && !practice && !personal)
    return answer(
      d ? desks[d] : "Choose a standard first.",
      "Frameworks",
      "/x1-academic/?desk=frameworks",
    );
  if (completed || practice) d = "learn";
  const chosen = d || "learn";
  const same = f === context && !completed && !practice && !personal;
  const query = new URLSearchParams({
    desk: personal ? "workspaces" : chosen,
    standard: f,
    mode:
      completed || practice || (same && params.get("mode") === "demo")
        ? "demo"
        : "work",
  });
  const variant = params.get("case"),
    slot = params.get("engagement");
  if (completed || practice) query.set("case", "practice-v4");
  if (
    same &&
    query.get("mode") === "demo" &&
    (variant === "completed-v4" || variant === "practice-v4" || variant === "practice-v10" || variant === "preview-v10")
  )
    query.set("case", variant);
  if (
    same &&
    query.get("mode") === "work" &&
    slot &&
    /^[\da-f-]{36}$/.test(slot)
  )
    query.set("engagement", slot);
  if(profileLesson)query.set("lesson",/tier/.test(q)?"3":"2");
  const note =
    f === "nist-csf-2"
      ? "A Current Profile records observed outcomes and a Target Profile describes desired outcomes. Set Current Tier and Target Tier above the Assess register. Tiers describe organisational governance. 1 Partial, 2 Risk Informed, 3 Repeatable, 4 Adaptive."
      : f === "pci-dss"
        ? "In Place and Not in Place are test findings. Not Applicable needs a tested justification. Not Tested means testing is missing."
        : editions[f].description;
  const text = personal
    ? "Create a separate engagement in Workspaces. Check the name before editing."
    : (completed
        ? "This fictional demo is editable. Reset demo replaces your edits only after confirmation. "
        : practice
          ? "Guided practice is separate from personal records. "
          : "") +
      desks[chosen] +
      " " +
      note;
  return answer(
    text,
    names[f] +
      " · " +
      (completed
        ? "Try demo"
        : personal
          ? "Workspaces"
          : chosen === "board"
            ? "Boardroom"
            : chosen),
    "/x1-academic/?" + query,
  );
}
