import type { Framework } from "../console/editions";

// Original fictional counterexamples for discussion alongside the worked lessons.
type EvidenceCase = {
  question: string;
  initial: string;
  changed: string;
  implication: string;
};

export const evidenceCases: Record<Framework, EvidenceCase> = {
  "nist-csf-2": {
    question: "Which recovery outcome can go in the Current Profile?",
    initial: "The plant restored its order database. No customer could submit an order during the exercise.",
    changed: "A repeat exercise records a successful customer order, including supplier acknowledgement. The returns queue still has no test record.",
    implication: "Describe the demonstrated ordering path and its limits. Keep returns open against the Target Profile. A successful component restore alone cannot establish service recovery.",
  },
  "iso-27001": {
    question: "Can the supplier review finding be closed?",
    initial: "The control owner has signed a new monitoring procedure. The supplier register still omits the payroll processor.",
    changed: "The register now includes the processor. The team sampled three reviews, found a missed escalation and assigned an independent retest.",
    implication: "Record the correction separately from effectiveness. Link the risk, treatment decision and applicability rationale. Seek evidence that escalation works before closing the corrective action.",
  },
  "pci-dss": {
    question: "What does the test count actually tell the payment team?",
    initial: "A fictional checkout register contains 245 applicable checks. The team recorded a test for every check.",
    changed: "The test results show 241 In Place and four Not in Place. A newly identified support host still needs a boundary decision.",
    implication: "Report 245 of 245 tested for the original population and four gaps. Revisit the population before drawing a wider conclusion. Counting tests cannot establish compliance.",
  },
  "nist-800-53": {
    question: "Which part of the control is inherited?",
    initial: "The provider maintains a central identity service. A service report describes the provider’s authentication controls.",
    changed: "A sample shows that application administrators can grant a local exception without the central service.",
    implication: "Map provider responsibilities and system-specific exceptions separately. Inspect local grants, approval evidence and expiry. Keep the uncovered portion in the system assessment.",
  },
  dora: {
    question: "Do two suppliers give the service two recovery paths?",
    initial: "Two providers offer standby processing. Their contracts describe separate data centres.",
    changed: "The service map shows a shared message broker. During rehearsal the second provider was available but received no transactions.",
    implication: "Trace the critical function through the broker, its operator and the recovery sequence. Assign an owner and retest end-to-end processing with the common dependency unavailable.",
  },
  gdpr: {
    question: "Where does the deletion record stop?",
    initial: "The support team removed a ticket from its live queue and recorded the request as complete.",
    changed: "An export remains with an analytics processor. A separate archive is subject to a documented preservation decision.",
    implication: "Identify purposes, recipients and copies. Obtain the processor response and examine the archive decision, access limits and review date. Document the outstanding items for privacy review.",
  },
  "eu-ai-act": {
    question: "Can an evaluation follow the model into another use?",
    initial: "A writing assistant was evaluated for rewriting vacancy descriptions.",
    changed: "The proposed workflow ranks applicants and sends a shortlist to a hiring manager. The model weights have not changed.",
    implication: "Reassess the intended purpose, affected people, actor responsibilities and oversight. Verify applicable rules and dates for the changed use before deciding how to proceed.",
  },
  "nist-ai-rmf": {
    question: "Whose errors disappear in an average?",
    initial: "A triage model misses 10 of 200 urgent cases. The team reports a five percent miss rate.",
    changed: "Eight misses occur among the 20 urgent cases in a small service area. Two occur among the other 180.",
    implication: "The first group has a 40% observed miss rate and the second about 1.1%. Check sampling uncertainty and consequences. Agree a fallback and monitoring trigger with service owners.",
  },
  "iso-22301": {
    question: "Which recovery target did the rehearsal meet?",
    initial: "The service has a four-hour recovery time objective and a 15-minute recovery point objective.",
    changed: "Processing resumed after three hours. The most recent usable copy predates the disruption by 50 minutes.",
    implication: "The exercise met the time objective. The recovery point missed the target by 35 minutes. Record the exposure, test reconciliation and repeat the exercise after correction.",
  },
  itgc: {
    question: "Did the approval control operate throughout the reporting period?",
    initial: "The workflow requires approval before a standard change can be released.",
    changed: "The production log includes emergency deployments outside the normal workflow. The sample came only from the approval system.",
    implication: "Reconcile the population to deployments before sampling. Evaluate the emergency route and test its review timing separately. A configuration screenshot supports design only.",
  },
  "soc-2": {
    question: "What part of the service commitment does the evidence cover?",
    initial: "A service description includes customer exports and online storage. The team provides a successful restore from online storage.",
    changed: "The export service relies on a subservice organisation. The evidence covers only the final week of the proposed review period.",
    implication: "Map commitments to the system boundary, criteria and responsible parties. Resolve the subservice treatment and request period evidence. Keep readiness observations separate from an independent opinion.",
  },
};
