// Closed model of a fictional office. Addresses are labels, never destinations.
export const controls = {
  link: ["Access link", "Disconnected", "Connected"],
  device: ["LAN device", "Isolated port", "Switch"],
  ip: [
    "Employee address",
    "192.0.2.0",
    "192.0.2.14",
    "192.0.2.63",
    "192.0.2.73",
  ],
  mask: ["Prefix length", "/24", "/28", "/26", "/25"],
  dhcp: ["Address lease", "No lease", "Office pool · .14", "Guest pool · .73"],
  dns: ["portal.example", "No record", "198.51.100.9", "192.0.2.111"],
  route: ["198.51.100.0/24 next hop", "Discard", "192.0.2.1", "192.0.2.72"],
  vlan: ["Guest port", "Employee VLAN 10", "Guest VLAN 20"],
  policy: ["Gateway policy", "Permit all", "Deny all", "Staff HTTPS only"],
  order: [
    "Packet path",
    "Client → portal → gateway",
    "Client → gateway → portal",
    "Gateway → client → portal",
  ],
  service: ["Portal listener", "Stopped", "TCP 443", "TCP 80"],
} as const;
export type Key = keyof typeof controls;
export type Config = Record<Key, number>;
export const working: Config = {
  link: 1,
  device: 1,
  ip: 1,
  mask: 2,
  dhcp: 1,
  dns: 1,
  route: 1,
  vlan: 1,
  policy: 2,
  order: 1,
  service: 1,
};
export const modules: [string, string, string, Key[]][] = [
  [
    "Network fundamentals",
    "Connect two employee devices on the same local network. A switch forwards frames between connected ports.",
    "Both a live link and a forwarding device are required.",
    ["link", "device"],
  ],
  [
    "IPv4 addressing",
    "Choose a usable address in 192.0.2.0/26. The first and last addresses identify the subnet and its broadcast.",
    "This block spans .0 through .63. The gateway already uses .1.",
    ["ip"],
  ],
  [
    "Subnetting",
    "Reserve the smallest subnet for 45 hosts. Keep guests beginning at .64 outside the employee subnet.",
    "With prefix n, the block holds 2^(32−n) addresses. Reserve two for the network and broadcast.",
    ["mask"],
  ],
  [
    "DNS and DHCP",
    "Obtain an employee lease and resolve portal.example to the application server at 198.51.100.9.",
    "DHCP supplies a host configuration. DNS maps the service name to its address.",
    ["dhcp", "dns"],
  ],
  [
    "Routing",
    "Reach the application subnet via the office router at .1. A next hop must be reachable locally.",
    "192.0.2.72 belongs to another segment. Discard drops the packet.",
    ["route"],
  ],
  [
    "Segmentation",
    "Keep guests off employee VLAN 10. The gateway trusts the incoming segment, so a shared port would inherit staff privileges.",
    "Place guests on their own VLAN before relying on the routed policy.",
    ["vlan"],
  ],
  [
    "Firewall policy",
    "Permit staff to use HTTPS. Deny staff HTTP and all guest access to the portal.",
    "A default deny policy still needs a narrow exception for the staff application.",
    ["policy"],
  ],
  [
    "Packet flow",
    "Trace an outbound request between different subnets and enable the HTTPS listener.",
    "Traffic leaves the source, crosses the router and reaches the destination on TCP 443.",
    ["order", "service"],
  ],
  [
    "Troubleshooting",
    "The route is healthy. Restore a failed name lookup and an unavailable application. Check one layer at a time.",
    "Compare the DNS answer with 198.51.100.9, then inspect the listening port.",
    ["dns", "service"],
  ],
  [
    "Secure office project",
    "Deliver staff HTTPS to 198.51.100.9 with an employee lease in the smallest subnet for 45 hosts. Isolate guests and block HTTP.",
    "Use .1 as the office gateway. Validate addressing, routing, identity and the service independently.",
    [
      "link",
      "device",
      "dhcp",
      "mask",
      "dns",
      "route",
      "vlan",
      "policy",
      "order",
      "service",
    ],
  ],
];
export function simulate(index: number, c: Config) {
  const keys = modules[index][3];
  const log: {
    name: string;
    observed: string;
    expected: string;
    ok: boolean;
  }[] = [];
  const check = (name: string, observed: string, expected: string) =>
    log.push({ name, observed, expected, ok: observed === expected });
  const physical = !!(c.link && c.device);
  const size = 2 ** (32 - Number(controls.mask[c.mask + 1].slice(1)));
  const host = keys.includes("dhcp")
    ? [0, 14, 73][c.dhcp]
    : [0, 14, 63, 73][c.ip];
  const local = host > 1 && host < size - 1;
  const gateway = [0, 1, 72][c.route];
  const reachable =
    physical && local && gateway > 0 && gateway < size - 1 && gateway === 1;
  if (keys.includes("link"))
    check("Local forwarding", physical ? "Connected" : "Isolated", "Connected");
  if (keys.includes("ip") || keys.includes("dhcp"))
    check(
      "Staff host",
      local
        ? "Usable"
        : host === 0 && !c.dhcp
          ? "No lease"
          : "Reserved or outside subnet",
      "Usable",
    );
  if (keys.includes("mask")) check("Usable addresses", String(size - 2), "62");
  if (keys.includes("dns"))
    check("DNS reply", controls.dns[c.dns + 1], "198.51.100.9");
  if (keys.includes("route"))
    check("Office gateway", reachable ? "Reachable" : "No route", "Reachable");
  if (keys.includes("vlan"))
    check("Guest segment", c.vlan ? "Separated" : "Shared", "Separated");
  if (keys.includes("order"))
    check("Packet trace", controls.order[c.order + 1], controls.order[2]);
  if (keys.includes("service"))
    check("Listener", controls.service[c.service + 1], "TCP 443");
  if (index >= 5) {
    for (const [source, port] of [
      ["Staff", 443],
      ["Guest", 443],
      ["Staff", 80],
    ] as const) {
      const staff = source === "Staff" || !c.vlan;
      const allowed =
        c.policy === 0 || (c.policy === 2 && staff && port === 443);
      check(
        source + " TCP " + port,
        allowed ? "Allow" : "Deny",
        source === "Staff" && port === 443 ? "Allow" : "Deny",
      );
    }
    check(
      "End to end",
      reachable &&
        c.dns === 1 &&
        c.order === 1 &&
        c.service === 1 &&
        c.policy !== 1
        ? "Delivered"
        : "Unavailable",
      "Delivered",
    );
  }
  return log;
}
