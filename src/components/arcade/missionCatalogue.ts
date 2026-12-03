export type Decision = { action: string; consequence: string; score: number; cost: number };
export type Station = { title: string; risk: string; signal: string; asset: string; decisions: Decision[] };
type Choice = [action: string, consequence: string, score?: number, cost?: number];
const station = (title: string, risk: string, asset: string, signal: string, ...options: Choice[]): Station => ({
  title, risk, asset, signal,
  decisions: options.map(([action, consequence, score = 0, cost = 0]) => ({ action, consequence, score, cost })),
});
export const missions = {
  'cyber-defense': {
    title: 'Cyber Defense Simulator', type: 'Security operations', setting: 'Security operations centre', color: '#52c9ff',
    objective: 'Triage the alert queue and contain confirmed incidents while preserving payment operations.',
    resource: 'Response capacity',
    stations: [
      station('Alert correlation', 'High', 'Billing workstation 17', 'Repeated user sign-ins, remote process creation and unusual outbound traffic align on one asset.',
        ['Correlate endpoint, identity and firewall evidence', 'You established a plausible timeline and raised the alert priority.', 100, 1],
        ['Close the duplicate alerts', 'Closing correlated events lost context and delayed investigation.'],
        ['Disconnect the finance subnet', 'The outage impacted billing before the affected host was confirmed.', 20, 4]),
      station('Triage queue', 'Critical', 'Merchant settlement', 'A privileged login and unapproved export are recent. A blocked scan and a printer outage also await review.',
        ['Triage the privileged export first', 'You protected the most consequential asset and kept lower-priority tickets visible.', 100, 1],
        ['Investigate the printer first', 'The priority queue delayed the review of high-impact access.'],
        ['Assign every alert critical priority', 'The team lost meaningful prioritization and ran short on capacity.', 25, 3]),
      station('Containment console', 'High', 'Billing workstation 17', 'Endpoint isolation is available. The billing cluster is healthy and the response team needs evidence.',
        ['Isolate the host and preserve evidence', 'You stopped the activity while protecting investigative evidence and billing availability.', 100, 2],
        ['Wipe the host immediately', 'The activity stopped locally, but relevant evidence was lost.', 30, 3],
        ['Keep the host online for observation', 'The confirmed incident retained room to spread.']),
      station('Recovery gate', 'Elevated', 'Finance reporting', 'The workstation is rebuilt. Its old credential is still valid and the team has yet to verify monitoring coverage.',
        ['Rotate affected credentials and verify before release', 'You verified the recovery criteria and reduced reinfection risk.', 100, 1],
        ['Reconnect on the strength of the rebuild', 'The identity exposure remained active.'],
        ['Hold every finance endpoint offline', 'Critical reporting missed its window without a proportionate safety benefit.', 20, 4]),
    ],
  },
  'human-firewall': {
    title: 'Human Firewall', type: 'Workplace awareness', setting: 'Enterprise office', color: '#55e0b0',
    objective: 'Protect people, devices and information during a demanding workday.', resource: 'Response capacity',
    stations: [
      station('Supplier email', 'Suspicious', 'Accounts payable', 'A familiar supplier requests urgent bank changes from an unfamiliar reply address.',
        ['Verify via the known supplier number and report', 'Independent verification protects the payment and gives security the original evidence.', 100, 1], ['Reply to confirm the new details', 'The requester controls the same conversation.'], ['Pay and reconcile tomorrow', 'The payment could be irreversible.']),
      station('Unattended desk', 'Exposed', 'Finance workstation', 'A colleague left a workstation open with customer records displayed.',
        ['Lock the screen and let the colleague know', 'The customer data was shielded and the colleague can improve their practice.', 100, 0], ['Open their inbox to find them', 'You expanded access beyond your authorization.'], ['Leave it open for convenience', 'Anyone nearby could access the records.']),
      station('USB drive', 'Suspicious', 'Meeting-room device', 'An unmarked drive was left beside a shared meeting-room computer.',
        ['Give it to security without plugging it in', 'The device can be handled under approved procedures.', 100, 0], ['Try it on the meeting-room PC', 'Shared equipment can still expose accounts and networks.'], ['Try it on a personal laptop', 'The risk moved to another device.']),
      station('Reception visitor', 'Unverified', 'Staff-only area', 'A visitor wearing a supplier shirt asks you to hold the secure door and says they are late.',
        ['Direct them to reception for verification and escort', 'You protected the boundary and offered a way for legitimate work to continue.', 100, 0], ['Let the visitor in because of the uniform', 'A uniform does not verify access rights.'], ['Lend them your badge', 'The access record would falsely attribute their actions to you.']),
      station('Printed records', 'Sensitive', 'Shared printer', 'A sheet with customer identifiers was abandoned in the output tray.',
        ['Secure it and follow the information handling procedure', 'You prevented further exposure and preserved the incident trail.', 100, 0], ['Photograph it to tell the team', 'You created another uncontrolled copy.'], ['Leave it on the table', 'The records remain available to others.']),
      station('Password request', 'Credential risk', 'Service desk', 'A caller asks for your password to finish a support ticket.',
        ['Decline and verify the ticket using the published help desk', 'The password remained private and legitimate support can continue.', 100, 0], ['Share the password temporarily', 'There is no safe temporary disclosure of a live password.'], ['Send part of the password', 'Partial disclosure may still compromise the account.']),
      station('Repeated MFA prompts', 'Critical', 'Your account', 'Multiple sign-in prompts arrive while your phone sits idle.',
        ['Deny, report and review your sessions through the known portal', 'You stopped the attempted approval and enabled investigation.', 100, 1], ['Approve to stop the prompts', 'The approval can open an unauthorized session.'], ['Mute the phone without reporting', 'The organization loses an early warning.']),
      station('External sharing', 'Sensitive', 'Customer export', 'A partner needs totals, but the only file at hand contains full customer-level data.',
        ['Create the minimum approved summary and restrict access', 'The partner can work without receiving unnecessary personal data.', 100, 1], ['Send a public link to the full file', 'The link can spread beyond intended recipients.'], ['Email a private copy of the full file', 'The recipient still receives more data than needed.', 30, 0]),
      station('Lobby QR poster', 'Unverified', 'Wi-Fi enrollment', 'A glossy sticker has been placed over the original guest-network QR code.',
        ['Use the official network instructions and report the poster', 'You avoided the unverified destination and protected other visitors.', 100, 0], ['Scan and sign in with company credentials', 'The QR destination has not been verified.'], ['Forward the QR code to colleagues', 'You distributed an unverified prompt.']),
      station('Executive voice call', 'High', 'Director approval', 'A familiar voice demands immediate access to payroll and tells you to skip documented approval.',
        ['Call back via the directory and follow normal approval', 'Known contact channels and standard approvals remove reliance on voice recognition.', 100, 1], ['Trust the recognizable voice', 'An impersonator can imitate audio and urgency.'], ['Ask for another voice message', 'The same channel still lacks independent verification.']),
    ],
  },
  'zero-trust': {
    title: 'Zero Trust: The Mission', type: 'Identity and access', setting: 'Identity operations campus', color: '#ac93ff',
    objective: 'Keep essential work moving while limiting access to verified users, devices and services.', resource: 'Service capacity',
    stations: [
      station('Developer escalation', 'Privileged', 'Production database', 'A deployment requires a narrow administrative operation for a 20-minute maintenance window.',
        ['Approve scoped just-in-time access with MFA and logging', 'The work can proceed with limited dwell time and a traceable grant.', 100, 1], ['Assign permanent administrator rights', 'The account retains unnecessary exposure.'], ['Cancel the deployment without review', 'Delay can be avoided through an approved bounded grant.', 20, 3]),
      station('Device health', 'Untrusted', 'Customer export', 'A valid user requests export from an unmanaged device missing the security baseline.',
        ['Offer permitted read-only use or a managed device', 'You kept the task available while restricting sensitive export.', 100, 1], ['Allow export because the password is correct', 'Identity alone does not establish device trust.'], ['Disable the employee account', 'You disrupted approved work without a proportionate response.', 20, 3]),
      station('Supplier onboarding', 'Elevated', 'Support tenant', 'A supplier needs diagnostic views for one tenant this week. A shared role spans all tenants.',
        ['Use a named scoped role with sponsor and expiry', 'Access is attributable, time limited and isolated to the support need.', 100, 1], ['Share an internal account', 'You removed attribution and broad access persists.'], ['Grant the existing multi-tenant role', 'Unrelated tenants were unnecessarily exposed.']),
      station('Service boundary', 'Critical', 'Payroll API', 'A reporting application asks for access to payroll because it resides on the same network segment.',
        ['Use a distinct workload identity and explicit API policy', 'Only the approved operations are available and the flow can be logged.', 100, 1], ['Trust traffic inside the network', 'Network location does not identify the workload.'], ['Open all routes within the datacentre', 'An unrelated service could reach payroll.']),
      station('Transfer review', 'Elevated', 'Finance approvals', 'An employee moved to reconciliation but retains their former payment approval role.',
        ['Remove obsolete rights and reassess conflicting duties', 'The employee retains their new work and excess approval rights are revoked.', 100, 1], ['Wait for next year’s access review', 'The privilege gap remains open.'], ['Mirror a manager’s complete access', 'The new role now includes rights outside its scope.']),
    ],
  },
  'critical-infrastructure': {
    title: 'Critical Infrastructure Defender', type: 'Operational resilience', setting: 'Industrial control facility', color: '#ffc36c',
    objective: 'Preserve safe operation across a simulated utility incident and handover.', resource: 'Operational headroom',
    stations: [
      station('Zone boundary', 'Elevated', 'Control network', 'An office system needs a read-only production metric. Existing network paths expose more than that metric.',
        ['Publish approved telemetry through the controlled boundary', 'A bounded flow limits exposure while making the metric available.', 100, 1], ['Bridge office and control networks', 'An office incident could affect operational systems.'], ['End all operational visibility', 'The business loses useful data when a safe boundary is possible.', 20, 3]),
      station('Engineering access', 'High', 'Operator consoles', 'A supplier needs remote diagnostics during a maintenance window. The plant remains in normal operation.',
        ['Require sponsored time-limited access and operator oversight', 'The session is bounded, attributable and aligned with safe operations.', 100, 1], ['Leave supplier access enabled indefinitely', 'An unused route stays available after the work.'], ['Share the operator credential', 'Attribution and separation of duties are lost.']),
      station('Monitoring station', 'Critical', 'Process telemetry', 'A reading conflicts with independent instruments. An unplanned isolation could affect safe operation.',
        ['Cross-check readings and invoke the approved operator procedure', 'The team can assess safety before changing connectivity.', 100, 2], ['Shut down the network immediately', 'You introduced a potentially unsafe change without operator coordination.', 0, 4], ['Dismiss the disagreement', 'A real anomaly may worsen.']),
      station('Recovery cell', 'High', 'Configuration baseline', 'A replacement controller is available. The newest backup was captured during the anomaly.',
        ['Validate a known-good configuration offline with operations', 'Recovery preserves configuration integrity and safe authorization.', 100, 2], ['Restore the newest backup directly', 'The unwanted change may be restored as well.'], ['Switch to production before testing', 'The team has no evidence of safe restoration.']),
    ],
  },
  'orbital-guardian': {
    title: 'Orbital Guardian', type: 'Mission resilience', setting: 'Orbital relay station', color: '#ee91fa',
    objective: 'Preserve trustworthy telemetry while working within finite power and contact windows.', resource: 'Power reserve',
    stations: [
      station('Telemetry array', 'High', 'Attitude telemetry', 'A fresh packet sequence disagrees with onboard state and the lower-rate independent feed.',
        ['Validate provenance and cross-check the independent feed', 'The accepted data carries an integrity check and corroboration.', 100, 1], ['Accept the fastest feed', 'Speed cannot establish integrity.'], ['Drop all telemetry for the pass', 'Loss of situational awareness consumes recovery margin.', 20, 3]),
      station('Contact planning', 'Elevated', 'Ground relay', 'The high-throughput contact is short. Essential state and bulk science data are competing for bandwidth.',
        ['Reserve capacity for authenticated health traffic', 'The mission keeps essential status while using remaining bandwidth for science.', 100, 1], ['Prioritize bulk traffic for throughput', 'Essential state may miss the contact window.'], ['Use every backup link concurrently', 'Battery reserve drops without clear benefit.', 30, 4]),
      station('Command validation', 'Critical', 'Command queue', 'A high-impact request lacks expected authorization evidence. An emergency safe posture is available.',
        ['Hold the request and verify with mission control', 'The authorized chain stays intact and the safe posture remains available.', 100, 1], ['Execute the request because it is urgent', 'Urgency did not validate command provenance.'], ['Purge all queued operations', 'Approved mission work was lost unnecessarily.', 20, 3]),
      station('Continuity bay', 'High', 'Power and redundancy', 'The primary relay appears degraded. A verified backup is ready with lower throughput.',
        ['Fail over for essential traffic and monitor recovery', 'The mission retains safe communications within available power.', 100, 2], ['Keep retrying the high-power primary', 'Repeated retries consumed power needed for later recovery.', 0, 4], ['Switch off both paths', 'The mission loses communications entirely.']),
    ],
  },
  'quantum-escape': {
    title: 'Quantum Escape', type: 'Puzzle and exploration', setting: 'Quantum research laboratory', color: '#8ff4ff',
    objective: 'Reconstruct the evidence trail, unlock the containment controls and leave the laboratory.', resource: 'Hint credits',
    stations: [
      station('Clock synchronization', 'Puzzle 1', 'Local timebase', 'Wall panel: beacon A arrived at 14:02 UTC, B at 09:05 UTC−05, C at 15:04 UTC+01.',
        ['A → C → B', 'The corrected timestamps are 14:02, 14:04 and 14:05 UTC.', 100], ['B → A → C', 'Compare the readings only after converting them to the same time zone.'], ['C → B → A', 'Time zone offsets change the displayed hour but preserve the minute.']),
      station('Integrity cabinet', 'Puzzle 2', 'Evidence material', 'A sealed challenge card lists digest 44A9. Cabinet entries show ALPHA 44A6, BRAVO 44A9, CHARLIE 4AA9.',
        ['BRAVO', 'The exact digest matches the trusted record.', 100], ['ALPHA', 'This digest differs at its final character.'], ['CHARLIE', 'Compare every character against the sealed record.']),
      station('Split responsibility', 'Puzzle 3', 'Override circuit', 'The same person cannot propose and approve. Lee can propose, Sam can approve, and Kai can only observe.',
        ['Lee proposes and Sam approves', 'The two roles are independent and authorized.', 100], ['Sam proposes and approves', 'Combining proposal and approval breaks the separation rule.'], ['Kai proposes and Lee approves', 'Neither action is assigned to the correct person.']),
      station('Exit sequence', 'Puzzle 4', 'Containment door', 'Use the number of the middle time beacon (A=1, B=2, C=3), the final digit of the trusted digest, then the number of actors who approved.',
        ['391', 'The coordinates reconcile the verified timeline, integrity check and approval record.', 100], ['492', 'Use the middle beacon value and count only the approver.'], ['291', 'Check the timeline again before selecting the first digit.']),
    ],
  },
} satisfies Record<string, {title: string; type: string; setting: string; color: string; objective: string; resource: string; stations: Station[]}>;
export type MissionId = keyof typeof missions;
export const race = { title: 'Neon Velocity', type: 'Checkpoint racing', setting: 'Midnight ring', color: '#ff76bb', objective: 'Drive through six checkpoint gates, manage speed through bends and protect your vehicle.' };

export const drivingInstructions = 'Hold W or ↑ to accelerate, S or ↓ to brake, and steer with A/D or the arrow keys. Touch controls are available.';
export const missionInstructions = 'Move with WASD, arrow keys or the touch pad. Drag to rotate the camera. Approach the active station and press E or choose Inspect. Text controls are available.';
export const activeGames = Object.entries({...missions, 'neon-velocity': race}).map(([key, game]) => ({
  key, ...game, instructions: key === 'neon-velocity' ? drivingInstructions : missionInstructions,
}));
