import {
  editions,
  frameworkIds,
  names,
  frameworkMetadata,
} from "@/academic/console/editions";
import { catalogue } from "@/academic/console/catalogue";
import { methods } from "@/academic/pro/methods";

export default function Trust() {
  return (
    <article className="x1-trust">
      <h1>Trust Centre</h1>
      <p>
        X1 Academic is an educational workspace. Its findings cannot establish
        legal compliance, certification or an auditor’s opinion. Fictional cases
        are separate from your own projects.
      </p>
      <p>Lesson progress and project records stay in this browser profile. Anyone sharing the profile may see them. Use sanitised examples and keep a backup before switching devices. Risk closure records a local decision. It does not establish an independent review.</p>
      <h2>Browser storage and recovery</h2>
      <p>Guest learning, bookmarks and game progress do not sync across devices. X1 does not encrypt browser-local workspaces. Never enter confidential evidence, passwords or personal records. Export backups before clearing this site’s storage in browser settings.</p>
      <p>Publishing is restricted to approved accounts. Report unexpected access through the owner’s contact link on <a href="/about-x1">About Me</a>. Include the public route and time, and omit credentials and private content.</p>
      <p>Try demo opens a fictional, editable case. Its original observations and reviews are simulated. Back up local edits before resetting a case. Earlier guided work remains separate in Workspaces. Project tools can prepare a browser copy of the public Academic interface for offline use. Clearing site data removes local projects and saved progress. Keep a separate JSON backup.</p>
      <p>The assistant offers local navigation help. It cannot approve findings, authenticate evidence or publish. The publishing preflight checks access restrictions separately from real mailbox delivery.</p>
      <h2>How to read a result</h2>
      <p>
        Resolve scope before testing. Conditional coverage divides documented
        assessments by confirmed applicable references. Unresolved scope and
        justified exclusions stay separate. Ratings are planning inputs. A
        reviewed reference or recorded second review does not authenticate a
        reviewer or the underlying document. Reused evidence needs a new test
        for each framework.
      </p>
      <h2>Coverage and publisher sources</h2>
      <p>
        Counts describe the active X1 index before tailoring. Only selected
        references and original learning guidance are provided. Check the
        publisher’s edition, amendments, effective dates and reuse terms before
        applying any criterion. Obtain licensed standards where required. No
        endorsement is implied.
      </p>
      {frameworkIds.map((f) => {
        const e = editions[f],
          n = catalogue(f).items.filter(
            (x) =>
              !x.withdrawn && (f !== "pci-dss" || !x.id.startsWith("PCI-")),
          ).length;
        return (
          <details key={f}>
            <summary>
              {names[f]} · {n} indexed
            </summary>
            <p>{e.edition}</p>
            <p>{methods[f].instruction}</p>
            <p>{e.application}</p>
            <p>{frameworkMetadata[f].reuse}</p>
            {e.sources.map(([name, href]) => (
              <a key={href} href={href} rel="noreferrer">
                {name}
              </a>
            ))}
          </details>
        );
      })}
      <h2>Privacy and security</h2>
      <p>
        Academic projects, preferences and game progress use browser storage.
        Anyone with access to this browser profile may read them. Export a
        backup before clearing site data. Use fictional or sanitised metadata
        only. Keep personal records, credentials and confidential evidence out
        of this workspace and its exports.
      </p>
      <p>
        Public reading needs no account. Supabase handles publishing credentials
        and email verification. Publishing depends on server permissions. Sign
        out before leaving a shared device.
      </p>
      <h2>Release checks and responsible disclosure</h2>
      <p>
        Review the <a href="/deployment.json">published revision</a> and its{" "}
        <a href="https://github.com/arharif/arharif.github.io/actions">
          workflow results
        </a>
        . Automated checks cannot guarantee security or email delivery. For a
        suspected security issue, use the private email contact in the footer.
        Include the route, time and a redacted description. Never post sensitive
        details in a public issue.
      </p>
    </article>
  );
}
