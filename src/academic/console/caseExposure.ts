// Only seed new exercises. Previously saved registers remain under user control.
type Exposure = [asset: string, threat: string, cause: string, impact: string, treatment: string];
export const caseExposure: Record<"nist-csf-2" | "iso-27001" | "pci-dss", Record<string, Exposure>> = {
  "nist-csf-2": {
    "R-001": ["Line controller","Unplanned recipe change","Permanent vendor write access","A batch must be quarantined","Limit writes to approved maintenance windows"],
    "R-002": ["Plant access gateway","Stolen contractor credentials interrupt production","Remote access does not verify every service engineer","Loss of control over line availability","Test named remote sessions and emergency revocation"],
    "R-003": ["Controller backup store","Recovery image fails to load","Restores omit current firmware","Production cannot restart after a controller outage","Rebuild a spare controller from the approved image"],
    "R-004": ["Telemetry broker","Missing equipment alarms","New sensors are absent from monitoring","Operators miss a developing line fault","Reconcile device inventory against alarm feeds"],
    "R-005": ["Engineering stations","Uncorrected software defect","Maintenance windows deferred","Plant diagnostics become unavailable","Test the update on a spare station before the outage"],
    "R-006": ["Quality monitor","Missed process anomaly","Sensor readings lack common timestamps","Out-of-spec output reaches inspection","Correlate line events against inspection failures"],
    "R-007": ["Shift terminals","False maintenance request","Operators lack a callback procedure","Unauthorised maintenance is scheduled","Rehearse independent confirmation with shift leads"],
    "R-008": ["Contractor directory","Access persists beyond shutdown","End dates missing on seasonal accounts","Former engineers retain plant connectivity","Reconcile directory removals against completed contracts"],
  },
  "iso-27001": {
    "R-001": ["Field tablet administration","Unauthorised device enrolment","Broad administrator roles","A rogue device receives field records","Limit enrolment roles and review allocations"],
    "R-002": ["Field service desk","Fraudulent reset exposes maintenance orders","Recovery scripts omit contractor verification","Work orders can be viewed or redirected","Recheck identity before resetting a field account"],
    "R-003": ["Dispatch backups","Loss of dispatch history","Offline work orders excluded from backup","Maintenance priorities cannot be reconstructed","Restore dispatch records and reconcile offline jobs"],
    "R-004": ["Field device logs","Missing investigation trail","Logs expire before crews reconnect","Incident investigators cannot attribute changes","Verify upload on reconnection and review retention"],
    "R-005": ["Inspection tablets","Unsupported builds stay in service","Patch ownership is unclear","Sensitive site diagrams remain exposed","Assign build owners and confirm patch coverage"],
    "R-006": ["Equipment inventory","Unreported tablet loss","Returns are recorded outside the ISMS","Missing devices keep access to work orders","Reconcile equipment returns with device status"],
    "R-007": ["Field teams","False dispatch instructions","Crews rely on informal messages","Work is sent to the wrong location","Practise verification through the dispatch service"],
    "R-008": ["Maintenance roster","Expired crew privileges","Transfers do not trigger review","Former crew retain site permissions","Verify removal against the new assignment"],
  },
  "pci-dss": {
    "R-001": ["Merchant support console","Excess refund privileges","Support roles exceed job needs","Unapproved refunds create settlement losses","Review role assignments against refund authority"],
    "R-002": ["Card data environment","Checkout administrator account takeover","Supplier access coverage is unconfirmed","Exposure of card data or checkout disruption","Test authentication on every in-scope access path"],
    "R-003": ["Recovery archive","Unexpected card data in backup copies","Restored copies bypass the retention schedule","Sensitive data persists beyond the intended window","Sample restored copies and verify secure deletion"],
    "R-004": ["Payment audit logs","Loss of checkout event history","Retention differs across payment nodes","Transaction investigations lack reliable records","Test retention and retrieval on each node"],
    "R-005": ["Checkout components","Delayed payment software fixes","Third-party components lack patch owners","Disrupted authorisation and data exposure","Assign patch owners and inspect deployment evidence"],
    "R-006": ["Payment page","Unnoticed checkout script change","Page change alerts omit hosted dependencies","Payment data may be redirected","Test change detection against the checkout inventory"],
    "R-007": ["Merchant support inbox","False processor notices","Payment staff receive deceptive requests","An operator discloses sensitive account details","Retest phishing controls and reporting procedures"],
    "R-008": ["Acquirer support access","Obsolete merchant privileges","Contract transitions leave stale permissions","Former support staff can enter the payment service","Confirm access removal against the service roster"],
  },
};
