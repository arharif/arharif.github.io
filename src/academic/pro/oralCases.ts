import type { Framework } from "../console/editions";

// Fictional oral examinations. Keep the supported response first in the data.
// The UI varies its position. Each follow-up is specific to the learner's role.
type Case = [
  question: string,
  supported: string,
  alternative: string,
  rationale: string,
];
export const oralCases: Record<Framework, [Case, Case, Case, Case]> = {
  "nist-csf-2": [
    [
      "The supplier restore stalled. Which function owns the restart activity?",
      "Recover",
      "Govern",
      "Recover covers restoring operations. Govern sets expectations and accountability for the exercise.",
    ],
    [
      "Which statement belongs in the Current Profile?",
      "The local restore passed. Supplier recovery remains untested.",
      "Every dependency must recover by the next quarter.",
      "A current outcome needs observation. The proposed deadline belongs in the target and action plan.",
    ],
    [
      "An operator offers a screenshot of a green dashboard. What closes the supplier gap?",
      "A timed joint restore with a reconciled transaction",
      "The dashboard plus the internal restoration checklist",
      "Neither internal record establishes recovery beyond the handoff. Trace the same transaction across it.",
    ],
    [
      "A two-week budget covers a joint exercise or a new scorecard. What reduces decision uncertainty first?",
      "Fund the joint test and review missed recovery objectives",
      "Fund a new scorecard and infer a higher Tier",
      "The exercise tests the missing relationship. A Tier cannot be calculated by averaging outcomes.",
    ],
  ],
  "iso-27001": [
    [
      "The payroll team moved to a contractor. Which interface matters for scope?",
      "The contractor account lifecycle and its access to payroll",
      "Only the internal payroll office",
      "Outsourcing changes who operates the process. Information exchanges and access still need an accountable owner.",
    ],
    [
      "An access control is necessary but its rollout is incomplete. How should it appear?",
      "Include it with justification, actual status and a treatment owner",
      "Exclude it until rollout completes",
      "An unfinished treatment is a gap. Treating it as an exclusion hides the work required.",
    ],
    [
      "The supplier lists twelve joiners. The internal review lists nine. What should you do?",
      "Reconcile identifiers and investigate the three unmatched joiners",
      "Sample only the nine accounts common to both lists",
      "Sampling the overlap suppresses the very discrepancies that the review needs to explain.",
    ],
    [
      "The contract renews tomorrow. Which interim authority is defensible?",
      "Limit access, assign a risk owner and set a dated review",
      "Delegate residual risk acceptance entirely to the vendor",
      "The service owner needs authority and a review point. Contract terms alone cannot show that access works as intended.",
    ],
  ],
  "pci-dss": [
    [
      "Which item can alter the payment environment without storing a card number?",
      "An unrestricted administration host",
      "An isolated kiosk with tested separation",
      "A privileged management path can change payment systems even when it stores no account data.",
    ],
    [
      "The new support path bypasses the tested boundary. What belongs on the diagram?",
      "Both endpoints, access direction and the enforcement point",
      "Only the payment database and its storage region",
      "A reviewer needs the new connection and the control separating its endpoints to plan a test.",
    ],
    [
      "The last segmentation test was Monday and the support route changed Tuesday. Which evidence is current?",
      "A scoped retest after the Tuesday change",
      "Monday’s successful test plus the change request",
      "The request records intent. Only a test of the changed path supports reliance on the boundary.",
    ],
    [
      "What can you tell the acquirer before retesting?",
      "The path is included provisionally with restricted access and a retest date",
      "Historical isolation confirms the new path is excluded",
      "A provisional boundary and a named retest preserve transparency while the scope question remains open.",
    ],
  ],
  "nist-800-53": [
    [
      "What does selecting a baseline establish?",
      "A starting set for documented tailoring",
      "Proof that the selected controls operate",
      "Selection states expectations. Implementation and assessment require separate evidence.",
    ],
    [
      "The provider authenticates users while your tenant assigns roles. Who tests the role mapping?",
      "The tenant team, alongside provider authentication evidence",
      "Only the identity provider",
      "The local assignment is a separate responsibility with its own parameter, owner and test.",
    ],
    [
      "A provider report covers last year. Which check addresses a newly activated region?",
      "Verify the report boundary and test the region-specific configuration",
      "Carry forward the prior conclusion unchanged",
      "Geography, service and period all constrain reliance on provider evidence.",
    ],
    [
      "Funding covers one assurance sprint. Which gap has no other owner?",
      "Local tenant permissions outside the provider report",
      "A duplicate assessment of the same covered provider period",
      "Duplicating covered work leaves local permissions unexamined. Record the reliance limits and assign local validation.",
    ],
  ],
  dora: [
    [
      "Two vendors recover through a single operator. What does the service map reveal?",
      "A common dependency that can affect both recovery routes",
      "Two independent recovery routes",
      "Count independent capabilities, including subcontractors. Distinct contract names can conceal shared infrastructure.",
    ],
    [
      "The incident clock is running and the affected customer count is unknown. What goes in the register?",
      "Known timestamps, affected functions and an assigned classification review",
      "A final low-impact classification based on missing counts",
      "Unknown impact needs an owner and a time to reassess. Silence cannot be counted as zero impact.",
    ],
    [
      "A provider passed a desk exercise. Which evidence tests actual recovery?",
      "A timed restoration trace involving the backup operator",
      "The signed agenda and attendance list",
      "Attendance establishes participation. A trace links a service request to actual restoration and acceptance.",
    ],
    [
      "The alternate supplier uses the same backup operator. What would change your funding decision?",
      "A demonstration of recovery without that operator",
      "A second contract with the same recovery dependency",
      "A second contract leaves concentration unchanged unless an independent recovery path can be demonstrated.",
    ],
  ],
  gdpr: [
    [
      "Who determines the purpose in this fictional service?",
      "The agency deciding why reconciliation data is used",
      "The hosting service following the agency’s instructions",
      "Trace decisions about purpose and means. Hosting alone does not establish who directs the use.",
    ],
    [
      "A team wants a second copy for analytics. Which field must be resolved before release?",
      "The distinct purpose, necessity and retention decision",
      "The name of the exported file",
      "A new use calls for an assessment of its own. A renamed export does not resolve why each field is needed.",
    ],
    [
      "The deletion ticket is closed. What would show whether the copy was removed?",
      "Sample the destination after expiry and review exceptions",
      "Read the ticket title and closure date",
      "A ticket can close before every copy is handled. Verify the outcome on the destination using minimal evidence.",
    ],
    [
      "No one has justified the extra fields. Which instruction protects the people involved?",
      "Hold secondary use while the privacy lead evaluates necessity and risk",
      "Approve indefinite use because the copy is encrypted",
      "Encryption reduces some exposure but cannot explain the purpose or justify indefinite retention.",
    ],
  ],
  "eu-ai-act": [
    [
      "Which activity changes the opportunity to be interviewed?",
      "Ranking candidates for the shortlist",
      "Offering appointment slots after a human selection",
      "Trace the actual influence on selection before considering classification and applicable exceptions.",
    ],
    [
      "The tool now rejects low-ranked applicants automatically. What changes first in the file?",
      "The documented purpose, workflow, effect and role review",
      "Only the vendor’s release number",
      "The same software can be used differently. Review the new use and its timing before relying on a previous assessment.",
    ],
    [
      "An override button exists. How do you test whether oversight is meaningful?",
      "Inspect reversals and observe a reviewer challenging a result",
      "Count screens with an override icon",
      "An icon is a design feature. A test should show authority, time, access to evidence and the ability to intervene.",
    ],
    [
      "The review panel cannot reverse rankings. What interim decision is supportable?",
      "Restrict ranking pending an effective human route and legal review",
      "Retain automated rejection and add a disclosure banner",
      "Disclosure alone cannot restore an absent review route. Set a decision owner and conditions for restart.",
    ],
  ],
  "nist-ai-rmf": [
    [
      "Which question belongs in Map before reporting recall?",
      "Who is missing from the validation population?",
      "What percentage of the observed positives were flagged?",
      "Map establishes context and affected groups. Calculating observed recall belongs in Measure.",
    ],
    [
      "Fifty-one of sixty confirmed cases were flagged. Which conclusion follows?",
      "Observed recall is 85% in the sampled population",
      "Precision is 85% for new customers",
      "Precision needs all flagged cases as its denominator. New customers were absent from this test.",
    ],
    [
      "Training and validation contain repeat visits by the same customers. What test reduces dependence?",
      "Hold out customers and evaluate the omitted cohort separately",
      "Shuffle visits randomly across both sets",
      "Visits from a familiar customer can leak information into evaluation. Separate groups and document the sampling window.",
    ],
    [
      "The pilot cannot yet measure new-customer misses. Which operating boundary is defensible?",
      "Route new customers to human review and set a stop trigger",
      "Expand automatically on the strength of the aggregate recall",
      "The omitted cohort has no validated error estimate. Limit exposure and monitor a recorded threshold.",
    ],
  ],
  "iso-22301": [
    [
      "A server is up but orders cannot be reconciled. What should the business clock measure?",
      "Time until the service can process verified orders",
      "Time until the first server responds",
      "Define service acceptance with the business owner before timing the exercise.",
    ],
    [
      "Could a five-minute faster restart alone meet the objective?",
      "No. The sequence still takes 57 minutes.",
      "Yes. Restart finishes at minute 30.",
      "Thirty minutes plus 27 for reconciliation still exceeds the 45-minute target by 12 minutes.",
    ],
    [
      "Two exercise logs use different time zones. What is the first review action?",
      "Normalise timestamps and verify the acceptance event",
      "Subtract the displayed clock readings directly",
      "Comparing unlike clocks can reverse the finding. Bind start and acceptance to the same time basis.",
    ],
    [
      "A parallel check could save twenty minutes. What must precede a better recovery commitment?",
      "An end-to-end retest including integrity checks",
      "Subtract the estimated saving from the customer promise",
      "The proposed 42 minutes is a hypothesis. Verify safe parallel operation and business acceptance first.",
    ],
  ],
  itgc: [
    [
      "Which financial assertion could an unauthorised pricing change affect?",
      "Accuracy of recorded sales",
      "Only the availability of the developer portal",
      "A pricing change can alter transaction amounts without causing an outage.",
    ],
    [
      "A release identifier differs from its approved change. What connects the records?",
      "A trace from approved revision to deployed build and reviewer",
      "A matching application name",
      "The name identifies a product. The trace identifies which revision actually reached production.",
    ],
    [
      "Two sampled changes lack approval and three emergency changes were never sampled. What can you report?",
      "Two observed exceptions and three cases requiring testing",
      "Five confirmed violations",
      "Untested items are a coverage limitation. Keep them separate from demonstrated exceptions.",
    ],
    [
      "Approval coverage is incomplete at reporting close. Which interim response supports reliance?",
      "Require independent reconciliation until the exception review closes",
      "Assume the untested changes are routine",
      "An independent reconciliation addresses the transaction risk while the missing approvals are investigated.",
    ],
  ],
  "soc-2": [
    [
      "What can the service team issue after this exercise?",
      "An internal readiness assessment",
      "An independent assurance opinion",
      "A readiness team can identify gaps and prepare evidence. Its exercise cannot substitute for independent assurance.",
    ],
    [
      "Reviews are monthly in two regions. Which key preserves the expected frequency?",
      "Region and month, linked to the responsible reviewer",
      "One annual record per service",
      "A region-month key exposes missing periods and keeps each review traceable to an owner.",
    ],
    [
      "Both regions provide the final month. What is the remaining evidence gap?",
      "Five earlier months in each region",
      "No gap because both regions appear",
      "Geographic coverage for one month leaves ten region-month observations unexamined.",
    ],
    [
      "A customer requests assurance over six months. What should the account lead say?",
      "Describe the evidence boundary and schedule the missing reviews",
      "Confirm six months of operation from the latest records",
      "Represent only what has been verified. The missing period needs its own evidence and independent review.",
    ],
  ],
};
