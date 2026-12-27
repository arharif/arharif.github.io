import type { Framework } from "../console/editions.ts";
export const sectors: Array<[string, string, string, string, Framework[]]> = [
  [
    "Banking & payments",
    "banking-payments",
    "Two advisers reviewing payment operations",
    "Keep checkout and settlement available when a processor fails.",
    ["pci-dss", "dora", "itgc"],
  ],
  [
    "Industrial infrastructure",
    "industrial-infrastructure",
    "Engineers monitoring a manufacturing process",
    "Protect production telemetry and rehearse recovery of time-critical operations.",
    ["nist-csf-2", "iso-22301"],
  ],
  [
    "AI technology",
    "ai-technology",
    "Researchers inspecting model evaluations",
    "Test decisions affecting people and agree when a human should intervene.",
    ["eu-ai-act", "nist-ai-rmf"],
  ],
  [
    "Cloud & digital services",
    "cloud-digital-services",
    "Engineer in a data centre",
    "Separate supplier assurances from controls the service team must test.",
    ["iso-27001", "nist-800-53", "gdpr", "soc-2"],
  ],
];
export const decisions: Record<Framework, [string, string, string]> = {
  "nist-csf-2": [
    "Prioritise gaps between Current and Target Profiles",
    "Production cells → telemetry gateway → operations centre",
    "Protect the monitoring path before expanding remote maintenance.",
  ],
  "iso-27001": [
    "Approve the treatment plan and resolve SoA exceptions",
    "Field teams → managed devices → service desk",
    "Reconcile control selection with the ISMS boundary and risk owners.",
  ],
  "pci-dss": [
    "Confirm the card data boundary and fund retesting",
    "Checkout → payment gateway → acquirer",
    "Trace connected services before accepting exclusions.",
  ],
  "nist-800-53": [
    "Prioritise unfinished assessment objectives",
    "Research workspace → build pipeline → artefact registry",
    "Resolve high-impact objectives before expanding the baseline.",
  ],
  dora: [
    "Authorise a settlement fallback exercise",
    "Credit institution → settlement service → ICT provider",
    "Measure interruption time and validate provider exit arrangements.",
  ],
  gdpr: [
    "Resolve processing purposes and retention exceptions",
    "Member request → support record → analytics processor",
    "Confirm lawful basis and deletion duties for each purpose.",
  ],
  "eu-ai-act": [
    "Resolve operator roles before extending recruitment use",
    "Applicant → ranking service → hiring manager",
    "Confirm classification, oversight and relevant application dates.",
  ],
  "nist-ai-rmf": [
    "Set a monitoring threshold for assisted fraud review",
    "Merchant order → triage model → human review",
    "Escalate uncertain outcomes before changing the referral threshold.",
  ],
  "iso-22301": [
    "Allocate recovery capacity against tested shortfalls",
    "Authorisation → clearing → reconciliation",
    "Compare exercise results with service recovery and data loss objectives.",
  ],
  itgc: [
    "Resolve access and change exceptions before close",
    "Loan servicing → posting interface → general ledger",
    "Test the operating sample separately from design suitability.",
  ],
  "soc-2": [
    "Confirm the service boundary and evidence window",
    "Tenant → reconciliation service → host",
    "Match design evidence to the as-of date or cover the operating period.",
  ],
};
export function fraction(n: number, d: number) {
  return d
    ? n + " / " + d + " (" + ((100 * n) / d).toFixed(1) + "%)"
    : "Unavailable";
}
