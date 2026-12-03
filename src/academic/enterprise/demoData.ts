import { itgc } from "./itgc";
import { trustCriteria } from "./soc";
import type { EnterpriseFramework } from "./workpapers";

type Row = [tool: string, ...fields: string[]];
type Finding = {
  control: string;
  title: string;
  asset: string;
  impact: string;
  owner: string;
  evidence: string;
  action: string;
  severity: number;
};
const recovery = [
  {
    service: "Card authorization",
    owner: "Rin Alvarez",
    impact:
      "At 15 min, merchants start routing away. At 2 h, sustained declines breach contractual continuity tolerances.",
    mtpd: 2,
    rto: 0.5,
    rpo: 0.05,
    rlo: 65,
    dependency: "Network HSM and token directory",
    recovered: 0.42,
    lost: 0.033,
    output: 72,
    evidence: "BC-TR-14",
  },
  {
    service: "Clearing and presentment",
    owner: "Ada Imani",
    impact: "A 2 h delay creates backlogs. At 8 h, two scheme cutoffs are missed and interchange is exposed.",
    mtpd: 8,
    rto: 3,
    rpo: 0.25,
    rlo: 90,
    dependency: "Scheme gateway and replicated message journal",
    recovered: 2.6,
    lost: 0.31,
    output: 94,
    evidence: "BC-TR-15",
  },
  {
    service: "Merchant settlement",
    owner: "Maya Chen",
    impact:
      "At 4 h, funding files require re-approval. At 12 h, merchants miss same-day funding and treasury must use bridge liquidity.",
    mtpd: 12,
    rto: 4,
    rpo: 0.25,
    rlo: 85,
    dependency: "Ledger replica and sponsor bank file exchange",
    recovered: 4.7,
    lost: 0.11,
    output: 82,
    evidence: "BC-TR-16",
  },
] as const;

const continuityFindings: Finding[] = [
  {
    control: "8.4.5",
    title: "Sponsor-bank failover misses settlement cutoff",
    asset: "Merchant settlement",
    impact: "Delayed merchant funding and temporary liquidity draw",
    owner: "Maya Chen",
    evidence: "BC-TR-16",
    action:
      "Pre-authorize the secondary bank route and repeat the end-to-end settlement run at the next clearing window.",
    severity: 5,
  },
  {
    control: "8.3.5",
    title: "Clearing journal recovery exceeded data-loss objective",
    asset: "Clearing and presentment",
    impact: "Additional reconciliation time and duplicate-file risk",
    owner: "Ada Imani",
    evidence: "BC-TR-15",
    action: "Shorten journal replication lag and reconcile sequence ranges before releasing replayed files.",
    severity: 4,
  },
  {
    control: "8.4.3",
    title: "Two APAC merchant contacts missed the first notice",
    asset: "Crisis notification",
    impact: "Late updates during rerouting decisions",
    owner: "Maya Chen",
    evidence: "BC-TT-03",
    action: "Add regional deputies and test the fallback contact channel.",
    severity: 3,
  },
];
const itgcFindings: Finding[] = [
  {
    control: "ITGC-UD-03",
    title: "Leaver disablement missed the 24-hour control",
    asset: "BridgeLedger / IdP",
    impact:
      "Former staff retained access to financial reporting data for 31 hours. The independent grant and activity review bounded exposure.",
    owner: "Identity lifecycle manager",
    evidence: "UD-LEAV-017",
    action:
      "Add an independent daily unmatched-leavers check and retest the next four weeks against HR and directory records.",
    severity: 4,
  },
  {
    control: "ITGC-CM-02",
    title: "Emergency release merged before independent review",
    asset: "Settlement Engine",
    impact:
      "The exception affected a deployment that can alter posting logic. Daily posting totals reconciled, but the review did not cover calculation logic.",
    owner: "Release manager",
    evidence: "CM-DEP-089",
    action: "Enforce emergency review before merge and inspect the subsequent emergency release population.",
    severity: 5,
  },
];
const socFindings: Finding[] = [
  {
    control: "CC8.1",
    title: "One production release lacks reviewer evidence",
    asset: "Juniper Ledger Cloud release pipeline",
    impact: "An independently approved release cannot be demonstrated throughout the observation period.",
    owner: "Release manager",
    evidence: "SOC-REL-028",
    action: "Bind deployment jobs to signed reviewer identity and inspect the next four releases.",
    severity: 4,
  },
  {
    control: "A1.3",
    title: "Recovery exercise exceeded the two-hour service target",
    asset: "Reconciliation worker fleet",
    impact: "Queued reconciliations resumed 18 minutes after the contracted restoration target.",
    owner: "Service reliability lead",
    evidence: "SOC-DR-02",
    action: "Automate queue ownership handover and rerun the regional recovery exercise.",
    severity: 4,
  },
  {
    control: "P4.3",
    title: "One expired export retained after its scheduled purge",
    asset: "Support export archive",
    impact: "A support export remained in restricted storage for three days beyond the retention schedule.",
    owner: "Privacy operations lead",
    evidence: "SOC-PR-009",
    action: "Include archived exports in inventory-driven deletion and verify the next two deletion runs.",
    severity: 3,
  },
];
const itgcPlan = [
  "ITGC-UD-01",
  "ITGC-UD-02",
  "ITGC-UD-03",
  "ITGC-PA-01",
  "ITGC-AR-01",
  "ITGC-AR-02",
  "ITGC-AS-03",
  "ITGC-CM-01",
  "ITGC-CM-02",
  "ITGC-CM-03",
  "ITGC-CM-04",
  "ITGC-EC-01",
  "ITGC-OP-01",
  "ITGC-OP-02",
  "ITGC-DB-01",
  "ITGC-TP-01",
];
const itgcScenarios = [
  {
    id: "ITGC-UD-03",
    system: "BridgeLedger / IdP",
    period: ["2026-01-01", "2026-09-30"],
    total: 43,
    sample: 12,
    checks: "HR termination timestamp, disablement timestamp and session revocation",
    source:
      "HR separations tied to directory revocation logs using the personnel identifier; retained timestamp/time-zone checks.",
    sampleReason:
      "Include all privileged leavers and select standard leavers across all three quarters. Nonstatistical selection.",
    samples: [
      [
        "017",
        "2026-04-17",
        "31-hour lag for a standard leaver. No activity on the account after termination.",
        "Exception",
      ],
      ["032", "2026-07-03", "Access disabled within 2 hours and active sessions revoked.", "Pass"],
      [
        "041",
        "2026-09-21",
        "Contractor access expired on the end date and no group memberships remained.",
        "Pass",
      ],
    ],
  },
  {
    id: "ITGC-CM-02",
    system: "Settlement Engine",
    period: ["2026-01-01", "2026-09-30"],
    total: 126,
    sample: 18,
    checks: "Independent reviewer, approval before merge and deployment linkage",
    source:
      "Production deployment log independently tied to the protected source branch and release ticket inventory.",
    sampleReason:
      "Include each emergency release and spread standard selections across change types and quarters. Nonstatistical selection.",
    samples: [
      [
        "089",
        "2026-07-23",
        "Reviewer signed after an emergency release was merged. Daily totals reconciled with no posting variance.",
        "Exception",
      ],
      [
        "035",
        "2026-03-11",
        "Independent reviewer approved 18 minutes before merge. Commit and deployed image matched.",
        "Pass",
      ],
      [
        "121",
        "2026-09-19",
        "Approval and financial regression evidence present before the change window.",
        "Pass",
      ],
    ],
  },
  {
    id: "ITGC-OP-01",
    system: "Settlement scheduler",
    period: ["2026-01-01", "2026-09-30"],
    total: 273,
    sample: 15,
    checks: "Successful completion, incident escalation and rerun authorization",
    source: "Daily scheduler exports tied to settlement calendar days and sponsor-bank receipt identifiers.",
    sampleReason:
      "Include cutoff-adjacent cycles and recorded reruns alongside ordinary processing days. Nonstatistical selection.",
    samples: [
      [
        "241",
        "2026-08-29",
        "Rerun approved before processing; clearing totals and unique payment IDs matched.",
        "Pass",
      ],
      ["259", "2026-09-16", "Scheduled run and bank acknowledgement reconcile to the daily close.", "Pass"],
    ],
  },
] as const;
const itgcEvidence = (id: string) => "BW-" + id.replace("ITGC-", "");
const continuityEvidence = (id: string) => "BC-" + id.replace(/\./g, "-");
const socEvidence = (id: string) => "JL-" + id.replace(/\./g, "-");
const caseScope = {
  "iso-22301":
    "Aster Meridian Payments operates authorization in Frankfurt and Singapore, a replicated clearing journal in Dublin and settlement with two sponsor banks. The BCMS covers operations, treasury, SRE and critical suppliers. Payroll is outside scope and does not support continuity of the three prioritized services.",
  itgc: "Bridgewater Mutual relies on Settlement Engine, BridgeLedger, the production scheduler and enterprise identity for the 2026 financial close. Scope traces cash, settlement liabilities and fee revenue to completeness, accuracy and cutoff. The evidence window is January through September, with year-end roll-forward still due.",
  "soc-2":
    "Juniper Ledger Cloud provides merchant reconciliation and settlement reporting. The boundary includes API ingestion, processing workers, EU production databases, customer support and incident response. The hosted reconciliation service includes all five Trust Services Categories. The marketing site, customer banks and the payroll system sit outside the boundary.",
} satisfies Record<EnterpriseFramework, string>;

export const enterpriseScope = caseScope;

export const enterpriseFindings = {
  "iso-22301": continuityFindings,
  itgc: itgcFindings,
  "soc-2": socFindings,
} satisfies Record<EnterpriseFramework, Finding[]>;

const isoRows: Row[] = [
  ...recovery.flatMap((item): Row[] => [
    [
      "bia",
      item.service,
      item.owner,
      item.impact,
      String(item.mtpd),
      String(item.rto),
      String(item.rpo),
      String(item.rlo),
      item.dependency,
      item.evidence,
    ],
    [
      "dependencies",
      item.service,
      item.dependency,
      item.service === "Merchant settlement" ? "Supplier" : "Technology",
      item.service === "Card authorization"
        ? ".25"
        : item.service === "Clearing and presentment"
          ? "1.6"
          : "3.2",
      "Activate second region or alternate bank route. Reconcile shared keys and access with the dependency owner.",
      item.owner,
      item.evidence,
    ],
    [
      "exercise",
      item.service + " failover",
      "2026-11-19",
      item.service,
      "Technical recovery",
      String(item.rto),
      String(item.recovered),
      String(item.rpo),
      String(item.lost),
      "Primary region and dependent interconnect unavailable. Time measured from declaration to independently validated service. Data loss measured from last replayable commit.",
      item.owner,
      item.evidence,
      String(item.rlo),
      String(item.output),
    ],
  ]),
  [
    "strategies",
    "Warm authorization region",
    "Card authorization",
    ".45",
    "70",
    "180000",
    "Selected",
    "Pre-stage scheme keys and validate capacity quarterly. A cold restore exceeds the approved RTO.",
    "Rin Alvarez",
    "BC-DS-21",
  ],
  [
    "strategies",
    "Dual authorized bank routes",
    "Merchant settlement",
    "3.9",
    "90",
    "94000",
    "Selected",
    "Requires bank countersignature before cutover. Treasury can bridge a missed funding batch pending reconciliation.",
    "Maya Chen",
    "BC-DS-24",
  ],
  [
    "plan",
    "BCP-04 · Regional processing outage",
    "Operations incident commander / treasury deputy",
    "Declare when elevated declines persist for 10 minutes and regional recovery is unlikely within the authorization RTO. Commander owns activation and escalation.",
    "Notify scheme and sponsor bank channels. Merchant communications lead publishes verified updates; compliance records notification decisions.",
    "Route traffic to secondary region. Hold unsettled files and prioritize validated items due before the next clearing cutoff.",
    "Promote token directory, verify key access, restore authorization and replay journal by unique sequence. Activate secondary bank through Treasury.",
    "Reconcile inputs, outputs and bank acknowledgments. Verify service objectives and obtain Treasury/Operations approval for failback.",
    "BCP-04",
  ],
  [
    "audit",
    "4 · Scope and context",
    "Review approver, jurisdictional scope, environmental dependencies and interested-party requirements.",
    "Conforms",
    "Frankfurt and Singapore dependency maps reconciled to merchant contracts and physical flood/heat exposure review.",
    "Ellis Morgan",
    "2026-11-10",
    "Verified",
    "BC-4-1",
  ],
  [
    "audit",
    "5–7 · Governance and support",
    "Compare continuity policy, objectives, deputies, training records and offline runbook access.",
    "Conforms",
    "Two alternate commanders located the signed policy and offline activation runbook during the walkthrough.",
    "Ellis Morgan",
    "2026-11-11",
    "Verified",
    "BC-7-5-3",
  ],
  [
    "audit",
    "8.4.5 · Recovery and restoration",
    "Compare settlement timeline and observed capacity against approved objectives.",
    "Nonconformity",
    "Sponsor bank delayed release. Retest countersigned alternate route and include Treasury acceptance before closure.",
    "Maya Chen",
    "2026-12-16",
    "In progress",
    "BC-TR-16",
  ],
  [
    "audit",
    "9–10 · Review and corrective action",
    "Trace technical exercises and prior commitments to an approved review report and an independent retest.",
    "Opportunity",
    "Board accepted authorization results and funded two follow-ups. Improve recovery evidence timestamp precision before the next exercise.",
    "Ellis Morgan",
    "2026-12-21",
    "Open",
    "BC-MR-06",
  ],
  ...continuityFindings.map(
    (issue): Row => [
      "continuity-risks",
      issue.title,
      issue.asset + " · " + issue.control,
      "Medium",
      issue.severity > 3 ? "High" : "Medium",
      issue.impact,
      issue.action,
      issue.owner,
      "2026-12-16",
      "In progress",
      issue.evidence,
    ],
  ),
];

function remainingAuditSamples(test: (typeof itgcScenarios)[number]): Row[] {
  const control = itgc.find((item) => item.id === test.id)!;
  return Array.from({ length: test.sample - test.samples.length }, (_, index) => {
    const number = String(index + 1).padStart(3, "0");
    const month = String((index % 9) + 1).padStart(2, "0");
    const day = String(Math.floor(index / 9) + 15).padStart(2, "0");
    const result =
      test.id === "ITGC-UD-03"
        ? "Directory access was disabled within 24 hours and the session log confirms revocation."
        : test.id === "ITGC-CM-02"
          ? "Independent approval preceded merge; approved commit matches the deployment manifest."
          : "Scheduler log and bank acknowledgement match the cycle; any rerun was approved before completion.";
    return [
      "testing",
      test.id + " / " + number,
      `2026-${month}-${day}`,
      test.checks,
      "Pass",
      result,
      "Ellis Morgan",
      control.owner,
      itgcEvidence(test.id) + "/" + number,
      "Period sample",
    ];
  });
}
const auditRows: Row[] = [
  [
    "scope",
    "Cash and settlement liabilities",
    "Completeness and cutoff",
    "Daily posting and bank clearing reconciliation",
    "Settlement Engine → BridgeLedger → Bank statement import",
    "Material settlement liability relies on complete automated posting and time-bounded bank confirmation.",
    "Samira Hart",
    "BW-SCOPE-01",
  ],
  [
    "scope",
    "Merchant processing fees",
    "Accuracy and occurrence",
    "Fee calculation and month-end accrual",
    "Settlement Engine pricing rules, release pipeline and BridgeLedger",
    "Fee accrual depends on a controlled pricing release and independent reconciled volume.",
    "Samira Hart",
    "BW-SCOPE-02",
  ],
  [
    "scope",
    "Financial-close disclosures",
    "Completeness and accuracy",
    "Close package and consolidation",
    "BridgeLedger close reports, workforce identity and scheduler",
    "Review relies on report parameters, authorized access and job completeness.",
    "Samira Hart",
    "BW-SCOPE-03",
  ],
  ...itgc
    .filter((control) => itgcPlan.includes(control.id))
    .map((control): Row => {
      const scenario = itgcScenarios.find((test) => test.id === control.id);
      return [
        "rcm",
        control.risk + " · accuracy/completeness",
        control.id,
        scenario?.system ?? "BridgeLedger / finance technology",
        "IT general control",
        "Key",
        control.activity + ". Cadence: " + control.cadence + ".",
        control.owner,
        itgcEvidence(control.id),
      ];
    }),
  ...itgcScenarios.flatMap((test): Row[] => {
    const [start, end] = test.period;
    const control = itgc.find((item) => item.id === test.id)!;
    return [
      [
        "walkthrough",
        test.id + " · " + test.system,
        "2026-10-12",
        control.walkthrough,
        "Design reviewed against policy. A recent event was traced from trigger to independent evidence.",
        "Effective",
        "Implemented",
        control.owner,
        itgcEvidence(test.id),
      ],
      [
        "population",
        test.id + " · " + test.system,
        start,
        end,
        String(test.total),
        String(test.sample),
        test.source,
        test.sampleReason,
        control.owner,
        itgcEvidence(test.id),
      ],
      ...test.samples.map(
        ([number, date, notes, result]): Row => [
          "testing",
          test.id + " / " + number,
          date,
          test.checks,
          result,
          notes,
          "Ellis Morgan",
          control.owner,
          itgcEvidence(test.id) + "/" + number,
          "Period sample",
        ],
      ),
      ...remainingAuditSamples(test),
    ];
  }),
  [
    "testing",
    "ITGC-UD-03 / RET-01",
    "2026-11-24",
    "Daily unmatched-leavers review, HR-to-directory tie-out and independent sign-off",
    "Pass",
    "Initial post-fix retest verified 10 of 10 daily reconciliations. Two additional weeks remain before closing the issue.",
    "Ellis Morgan",
    "Identity lifecycle manager",
    "BW-UD-03/RET-01",
    "Retest",
  ],
  ...itgcFindings.map(
    (issue): Row => [
      "exceptions",
      issue.control + " · " + issue.title,
      "Operating deficiency",
      issue.impact,
      issue.control.endsWith("03")
        ? "Finance reviewed the account activity and stale grants. Review covers observed activity, not the timely revocation objective."
        : "Independent daily totals tie-out detects settlement imbalance. It does not test pricing changes.",
      issue.action,
      issue.owner,
      "2026-12-18",
      "In progress",
      issue.evidence,
    ],
  ),
  [
    "conclusion",
    "2026 period to September",
    "Qualified by exception",
    "Population and design work support scoped reliance subject to the two operating deficiencies and year-end roll-forward.",
    "Validate post-remediation operation, determine combined effect with Finance, and complete Q4 before final audit conclusions.",
    "Samira Hart",
    "2026-11-27",
    "BW-EXEC-01",
  ],
];

const socRows: Row[] = [
  [
    "readiness",
    "Juniper Ledger Cloud",
    "Type I",
    "2026-06-30",
    "",
    "Internal design and description review at the observation start. All five categories support contractual service commitments.",
    "Nadia Vale",
    "JL-DES-01",
  ],
  [
    "readiness",
    "Juniper Ledger Cloud",
    "Type II",
    "2026-07-01",
    "2026-09-30",
    "Three-month practice window for sample selection and evidence coverage. A CPA would agree the independent scope and period separately.",
    "Nadia Vale",
    "JL-PLAN-02",
  ],
  [
    "description",
    "JL-DES-01 · Management system description",
    "Tenant reconciliation, exception handling and settlement reporting for merchant finance teams.",
    "99.9% monthly availability, a two-hour recovery objective, tenant isolation, validated report totals and governed retention.",
    "Tenant API, reconciliation workers, metadata and object stores, incident and support teams and verified operating procedures.",
    "August queue backlog resolved in 31 minutes with verified replay completeness. The September recovery exercise identified an availability exception.",
    "Security, Availability, Processing Integrity, Confidentiality and Privacy are included. The criterion matrix links each control and accountable role.",
    "Customers manage their tenant administrators, validate clearing data supplied to the service, and review reconciled exceptions.",
    "Cumulus Hosting supplies compute and network controls under the carve-out method. Follow-up covers the latest assurance reporting gap.",
    "All five categories are selected. Consent-specific criteria are marked inapplicable where processing is contractually directed and consent is not the basis for ingestion or disclosure.",
    "Queue engine replaced in August. Configuration change, parity evidence and approvals are recorded.",
    "Nadia Vale",
    "JL-DES-01",
  ],
  ...trustCriteria.map(
    (control): Row => [
      "control-map",
      control.id,
      control.risk,
      control.guidance + " Cadence: " + control.cadence + ".",
      control.owner,
      "Applies to the scoped reconciliation service and its operating interfaces.",
      socEvidence(control.id),
    ],
  ),
  [
    "evidence",
    "CC8.1 · independent release approvals",
    "2026-07-01",
    "2026-09-30",
    "Exception",
    "All 28 releases reconciled with deployment history. Release 028 has no independently recorded reviewer.",
    "Release manager",
    "2026-12-13",
    "SOC-REL-028",
  ],
  [
    "evidence",
    "A1.3 · disaster recovery exercise",
    "2026-09-18",
    "2026-09-18",
    "Exception",
    "Recovery target 120 min, observed 138 min. Queue ownership created 18 minutes of delay.",
    "Service reliability lead",
    "2026-12-15",
    "SOC-DR-02",
  ],
  [
    "evidence",
    "PI1.4 · verified settlement outputs",
    "2026-07-01",
    "2026-09-30",
    "Reviewed",
    "Reconciliation exports tied to all scheduled reporting windows. Tested reports matched independent source totals.",
    "Processing owner",
    "2026-10-12",
    "JL-PI1-4",
  ],
  [
    "evidence",
    "P4.3 · automatic export expiry",
    "2026-07-01",
    "2026-09-30",
    "Exception",
    "One case retained an expired export for three days. Archive is approved and access remained restricted.",
    "Privacy operations lead",
    "2026-12-18",
    "SOC-PR-009",
  ],
  [
    "effectiveness",
    "CC8.1 / Release 028",
    "2026-09-27",
    "28 deployments reconciled against container registry metadata. Six selected with coverage across three months.",
    "Checked reviewer identity, timestamps and traceability. No independent approval was retained for release 028.",
    "Exception",
    "Release manager",
    "SOC-REL-028",
  ],
  [
    "effectiveness",
    "CC8.1 / Release 015",
    "2026-08-08",
    "Same 28-deployment population and approval selection.",
    "Qualified reviewer approved, tests passed before deployment and stable digest matched.",
    "Pass",
    "Release manager",
    "JL-CC8-1/015",
  ],
  ...[
    ["004", "07-12"],
    ["010", "07-29"],
    ["019", "08-24"],
    ["025", "09-16"],
  ].map(
    ([number, date]): Row => [
      "effectiveness",
      "CC8.1 / Release " + number,
      "2026-" + date,
      "Same 28-deployment population and approval selection.",
      "Independent reviewer approved before merge. The signed build matched the released digest.",
      "Pass",
      "Release manager",
      "JL-CC8-1/" + number,
    ],
  ),
  [
    "effectiveness",
    "A1.3 / Regional recovery",
    "2026-09-18",
    "One regional recovery exercise was scheduled and one occurred in period.",
    "Checked service probes and worker restart logs. Observed 138 minutes against 120 minutes.",
    "Exception",
    "Service reliability lead",
    "SOC-DR-02",
  ],
  [
    "effectiveness",
    "PI1.4 / Merchant report 1780",
    "2026-08-31",
    "92 scheduled report windows, traced to scheduler and delivery ledger.",
    "Verified complete authorized output and reconciled report totals with the upstream source.",
    "Pass",
    "Processing owner",
    "JL-PI1-4/1780",
  ],
  [
    "effectiveness",
    "P4.3 / Expired export 009",
    "2026-08-21",
    "Verified expiry inventory against support archive object metadata.",
    "Observed one expired export in controlled storage three days beyond its deletion date.",
    "Exception",
    "Privacy operations lead",
    "SOC-PR-009",
  ],
  [
    "subservices",
    "Cumulus Hosting",
    "Carve-out",
    "Compute, physical access, network availability and hosted key management.",
    "Juniper defines allowed tenant identities and confirms externally provided files.",
    "Hosting provider preserves facility controls and records host outages for Juniper.",
    "Provider report covers through August. September bridge letter and exception review requested.",
    "Vendor risk lead",
    "JL-SUB-01",
  ],
  [
    "subservices",
    "Merchant finance administrators",
    "Customer responsibility",
    "Administrators manage user grants, data feed authorization and financial exception review.",
    "Review privileged accounts monthly; validate data before upload; confirm disposition of reconciliations.",
    "None. Merchant organization uses the service as customer.",
    "Onboarding attestation and quarterly review of customer responsibilities.",
    "Customer success lead",
    "JL-CUEC-01",
  ],
  ...socFindings.map(
    (issue): Row => [
      "deficiencies",
      issue.control + " · " + issue.title,
      issue.severity > 3 ? "High" : "Medium",
      issue.impact,
      issue.action,
      issue.owner,
      "2026-12-18",
      "In progress",
      issue.evidence,
    ],
  ),
];

const rows = { "iso-22301": isoRows, itgc: auditRows, "soc-2": socRows } satisfies Record<
  EnterpriseFramework,
  Row[]
>;
const excludedPrivacy = new Set(["P3.2", "P6.1"]);

export function demoWorkpapers(framework: EnterpriseFramework) {
  return rows[framework].map(([tool, ...fields], index) => ({
    id: `11${framework === "iso-22301" ? "01" : framework === "itgc" ? "02" : "03"}0000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
    tool,
    values:
      tool === "control-map" && excludedPrivacy.has(fields[0])
        ? fields.map((value, i) =>
            i === 4
              ? "Excluded in this scenario. The service acts on documented customer instructions and does not depend on explicit consent for this activity."
              : value,
          )
        : fields,
    updated: "2026-11-27",
  }));
}

export function enterpriseAssessment(framework: EnterpriseFramework, id: string, fallbackOwner: string) {
  const issue = enterpriseFindings[framework].find((entry) => entry.control === id);
  const excluded = framework === "soc-2" && excludedPrivacy.has(id);
  const control =
    framework === "itgc"
      ? itgc.find((item) => item.id === id)
      : framework === "soc-2"
        ? trustCriteria.find((item) => item.id === id)
        : undefined;
  const tested =
    framework === "iso-22301"
      ? id.startsWith("8.4") || id === "8.5"
      : framework === "itgc"
        ? itgcScenarios.some((test) => test.id === id)
        : ["CC8.1", "A1.3", "PI1.4", "P4.3"].includes(id);
  const planned =
    framework === "itgc"
      ? itgcPlan.includes(id)
      : framework === "soc-2"
        ? !tested && /^CC[67]|^P[567]/.test(id)
        : false;
  const exclusion =
    "The reconciliation service processes records under documented merchant instructions. The scoped activity does not rely on explicit consent.";
  const evidenceId =
    issue?.evidence ??
    (framework === "iso-22301"
      ? continuityEvidence(id)
      : framework === "itgc"
        ? itgcEvidence(id)
        : socEvidence(id));
  return {
    current:
      excluded || (framework === "itgc" && !planned && !tested)
        ? null
        : issue || (planned && !tested)
          ? 2
          : tested
            ? 4
            : 3,
    target: tested || planned || issue ? 4 : 3,
    applicability: excluded ? ("Excluded" as const) : ("Applicable" as const),
    exclusion: excluded ? exclusion : "",
    evidence:
      excluded || (framework === "itgc" && !planned && !tested)
        ? ("Missing" as const)
        : tested
          ? ("Tested" as const)
          : planned
            ? ("Requested" as const)
            : ("Reviewed" as const),
    note:
      excluded || (framework === "itgc" && !planned && !tested)
        ? ""
        : `SAMPLE DATA · ${evidenceId}${issue ? " · See linked workpaper and corrective action." : ""}`,
    owner: issue?.owner ?? control?.owner ?? fallbackOwner,
    finding: issue
      ? issue.title + ". " + issue.action
      : planned && !tested && !excluded
        ? "Complete evidence collection and period testing before reliance."
        : "",
  };
}
