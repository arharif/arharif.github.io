import { odysseyTitles } from "../odyssey.ts";
const titles = [
  {
    key: "x1-football",
    title: "X1 Football",
    type: "Sports",
    family: "field",
    objective: "Break a compact defense and win under the floodlights.",
    instructions:
      "Move with WASD or the arrows. Approach the ball to dribble. Hold and release Space to shoot. Shift sprints. Click the pitch to aim your strike.",
    action: "Shoot",
    special: "Sprint",
    levels: ["Training Ground", "Coastal Derby", "Night Final"],
    color: "#83ffc7",
  },
  {
    key: "x1-super-adventure",
    title: "X1 Super Adventure",
    type: "Adventure",
    family: "platform",
    objective:
      "Restore the Celestial Gate with NOVA or revisit the original sky gardens.",
    instructions:
      "Move with A/D and W/S or the arrows. Jump with Space and dash with Shift. Collect the sunstones and reach the gate.",
    action: "Jump",
    special: "Dash",
    levels: [
      "Sunken Gardens",
      "Windmill Reach",
      "Aurora Bridge",
      ...odysseyTitles,
      "Sky Ruins · First light",
      "Sky Ruins · Aqueduct",
      "Sky Ruins · High arches",
      "Cloud Gardens · Mist",
      "Cloud Gardens · Bloom",
      "Cloud Gardens · Windfall",
      "Celestial Forge · Embers",
      "Celestial Forge · Zenith",
      "Celestial Forge · Starfall",
    ],
    color: "#ffcc79",
    featured: true,
  },
  {
    key: "neon-racing",
    title: "Neon Racing",
    type: "Racing",
    family: "drive",
    objective:
      "Race a rival through luminous circuits and time your boost out of the corners.",
    instructions:
      "W or ↑ accelerates, S or ↓ brakes, A/D steers. Space boosts while charge lasts. Shift uses the handbrake.",
    action: "Boost",
    special: "Handbrake",
    levels: ["Midnight Loop", "Prism Interchange", "Reactor Run"],
    color: "#ff7ac9",
    featured: true,
  },
  {
    key: "city-driver",
    title: "City Driver",
    type: "Racing",
    family: "drive",
    objective:
      "Explore an open city, then make a three-stop delivery without wrecking your coupe.",
    instructions:
      "W or ↑ accelerates, S or ↓ brakes or reverses, A/D steers. Press Space to collect, deliver, then park between the gold lines facing north or south. Shift uses the handbrake.",
    action: "Interact",
    special: "Handbrake",
    levels: ["Harbor Courier", "Midtown Dispatch", "After-hours Freight"],
    color: "#f8be77",
  },
  {
    key: "x1-basketball",
    title: "X1 Basketball",
    type: "Sports",
    family: "court",
    objective:
      "Find space, read the defender and time your release to beat the clock.",
    instructions:
      "Move with WASD or the arrows. Hold Space to build power, then release near the marker. Defend with Shift near the attacker to steal or block. Shots outside the arc earn two, others one. First to 5, 7 or 11, or lead after 90 seconds. Ties go to golden point.",
    action: "Shoot",
    special: "Defend",
    levels: ["Shootaround", "Street Match", "Overtime"],
    color: "#ffad76",
  },
  {
    key: "grand-adventure",
    title: "Grand Adventure",
    type: "Adventure",
    family: "world",
    objective:
      "Follow survey beacons into the highlands and map the observatory ruins.",
    instructions:
      "Explore with WASD or the arrows. Click to set a walking destination. Press Space beside a survey beacon to chart it. Shift sprints.",
    action: "Survey",
    special: "Sprint",
    levels: ["Sunrise Basin", "Copper Canyon", "Glacier Pass"],
    color: "#fbda91",
  },
  {
    key: "speed-kart",
    title: "Speed Kart",
    type: "Racing",
    family: "drive",
    objective:
      "Chain drifts, dodge bumpers and use charged boosts to beat the kart field.",
    instructions:
      "W or ↑ accelerates, S or ↓ brakes, A/D steers. Hold Shift through turns to charge a drift boost. Space fires the boost.",
    action: "Boost",
    special: "Drift",
    levels: ["Palm Pier", "Kite Valley", "Crown Cup"],
    color: "#9af5b5",
  },
  {
    key: "skyline-runner",
    title: "Skyline Runner",
    type: "Action",
    family: "platform",
    objective:
      "Clear rooftop gaps at speed, slide beneath signs and reach the skyline helipad.",
    instructions:
      "You run automatically. A/D shifts lanes. Space jumps and Shift slides beneath overhangs.",
    action: "Jump",
    special: "Slide",
    levels: ["Dusk District", "Signal Towers", "Night Sprint"],
    color: "#fa8bcc",
  },
  {
    key: "space-explorer",
    title: "Space Explorer",
    type: "Exploration",
    family: "flight",
    objective:
      "Recover lost beacons in a scattered asteroid field and return to the relay.",
    instructions:
      "A/D yaws and W/S pitches. Space pulses thrust. Shift brakes. Stay within 5 m below 5 m/s to scan, then dock below 6 m/s. Use the distance and bearing readout to find each beacon.",
    action: "Thrust",
    special: "Brake",
    levels: ["Iris Belt", "Quiet Orbit", "Violet Transit"],
    color: "#b2a8ff",
    featured: true,
  },
  {
    key: "flight-simulator",
    title: "Flight Simulator",
    type: "Exploration",
    family: "flight",
    objective:
      "Fly the approach rings and put your aircraft down on the marked runway.",
    instructions:
      "W/S pitches and A/D banks. Hold Space for power. Shift deploys landing flaps. Fly through both approach rings before descending to the runway.",
    action: "Throttle",
    special: "Flaps",
    levels: ["Coastal Approach", "Crosswind", "Short Runway"],
    color: "#b7efff",
  },
  {
    key: "x1-tennis",
    title: "X1 Tennis",
    type: "Sports",
    family: "court",
    objective:
      "Place groundstrokes beyond a rival who reads your court position.",
    instructions:
      "Use WASD or the arrows to cover the court. Press Space near the approaching ball to return it. Hold a direction as you swing to place it. Shift dashes.",
    action: "Swing",
    special: "Dash",
    levels: ["Practice Court", "Club Match", "Sundown Final"],
    color: "#e5fa9e",
  },
  {
    key: "x1-chess",
    title: "X1 Chess",
    type: "Puzzles",
    family: "tables",
    objective:
      "Find a winning line on a sculpted chessboard against a legal-move AI.",
    instructions:
      "Click or tap a piece then a highlighted square. Use the arrows to move the cursor and Space to select. All promotions become queens.",
    action: "Select",
    special: "Clear",
    levels: ["Opening Room", "Club Opponent", "Deep Calculation"],
    color: "#f1cd9e",
  },
  {
    key: "mountain-rider",
    title: "Mountain Rider",
    type: "Racing",
    family: "ride",
    objective:
      "Work the brakes, choose a line and keep your balance down a steep ridge.",
    instructions:
      "Steer with A/D and shift weight with W/S. Hold Shift to brake and Space to lift the front wheel over trail hazards. Two recoveries return you to the last 50 m marker with a five-second penalty.",
    action: "Lift wheel",
    special: "Brake",
    levels: ["Pine Ridge", "Slate Descent", "Cloudline"],
    color: "#9cefaf",
  },
  {
    key: "lost-kingdom",
    title: "Lost Kingdom",
    type: "Adventure",
    family: "world",
    objective:
      "Read the shrine markings, turn the pillars in sequence and enter the lost vault.",
    instructions:
      "Move with WASD or the arrows. Click to walk. Space turns a nearby rune pillar, and Shift sprints. Follow the rune sequence in the HUD.",
    action: "Turn rune",
    special: "Sprint",
    levels: ["Ember Court", "Glass Sanctuary", "Crown Vault"],
    color: "#ffb778",
  },
  {
    key: "battle-arena",
    title: "Battle Arena",
    type: "Action",
    family: "field",
    objective:
      "Outmaneuver rival hover bots in a neon sport arena with pulse shots and dash.",
    instructions:
      "Move with WASD or the arrows. Aim by pointing or tapping the arena, then hold Space to pulse. Shift dashes on a short cooldown.",
    action: "Pulse",
    special: "Dash",
    levels: ["Pulse Circuit", "Violet Court", "Champion Ring"],
    color: "#ff8eae",
  },
  {
    key: "neon-maze",
    title: "Neon Maze",
    type: "Puzzles",
    family: "tables",
    objective:
      "Follow glowing passages, recover the prism and find the exit before time runs out.",
    instructions:
      "Arrow keys or WASD move from tile to tile. Click an adjacent passage to move. Space sends a hint pulse, and Shift toggles the overhead view.",
    action: "Hint pulse",
    special: "Overhead",
    levels: ["Signal Maze", "Night Grid", "Prism Labyrinth"],
    color: "#92efff",
  },
  {
    key: "ocean-explorer",
    title: "Ocean Explorer",
    type: "Exploration",
    family: "world",
    objective:
      "Dive through coral arches, scan specimens and resupply before the gauge runs low.",
    instructions:
      "WASD swims across the reef. Hold Shift to descend. Hold Shift and Up to surface or Shift and Down to dive faster. Space scans nearby specimens or refills at the buoy.",
    action: "Scan / refill",
    special: "Dive",
    levels: ["Sunlit Reef", "Blue Drop-off", "Deep Garden"],
    color: "#7cece6",
  },
  {
    key: "x1-bowling",
    title: "X1 Bowling",
    type: "Sports",
    family: "court",
    objective:
      "Control speed and spin, read pin carry and chase a clean bowling card.",
    instructions:
      "A/D adjusts your release line and W/S adjusts spin. Hold and release Space to roll. A lane click also sets your release line.",
    action: "Bowl",
    special: "Center line",
    levels: ["House Pattern", "Sport Pattern", "Final Frame"],
    color: "#fabc8e",
  },
  {
    key: "gravity-shift",
    title: "Gravity Shift",
    type: "Puzzles",
    family: "tables",
    objective:
      "Rotate the force field, route the core around baffles and reach the receiver.",
    instructions:
      "WASD or arrows direct gravity. Space reverses gravity and Shift stabilizes the moving core. Tap the direction controls to reroute the sphere.",
    action: "Reverse",
    special: "Stabilize",
    levels: ["Field Lab", "Crossfield", "Core Chamber"],
    color: "#c4aaff",
  },
  {
    key: "survival-island",
    title: "Survival Island",
    type: "Adventure",
    family: "world",
    objective:
      "Find water, gather food and build a shelter before the weather closes in.",
    instructions:
      "Move with WASD or the arrows, or click to walk. Press Space to gather nearby supplies or build at camp. Press again to signal for rescue. Shift sprints at a thirst cost.",
    action: "Interact",
    special: "Sprint",
    levels: ["Landing Cove", "Trade Wind", "Storm Season"],
    color: "#ffcd83",
  },
  {
    key: "x1-grand-casino",
    title: "X1 Grand Casino",
    type: "Casino",
    family: "casino-hall",
    objective:
      "Walk the illuminated floor, discover the tables and collect floor stamps.",
    instructions:
      "Move with WASD or the arrows. Tap the floor to walk. Approach a table and press Space to open its game or Shift to collect its stamp.",
    action: "Enter table",
    special: "Collect stamp",
    levels: ["Main Floor Tour", "Club Circuit", "Complete Tour"],
    color: "#ffcf82",
    featured: true,
  },
  {
    key: "moroccan-carta",
    title: "Moroccan Carta",
    type: "Casino",
    family: "moroccan-cards",
    objective: "Play Ronda and Hez Jouj with a Moroccan forty-card deck.",
    instructions:
      "Choose a card with A/D or tap it. Press Space to play it. In Ronda, pair by rank and capture the ascending run. In Hez Jouj, match suit or rank and use Shift to draw.",
    action: "Play card",
    special: "Draw / rules",
    levels: [
      "Ronda · 25 points",
      "Ronda · 41 points",
      "Ronda · Expert",
      "Hez Jouj",
    ],
    color: "#ffc984",
    featured: true,
  },
  {
    key: "royal-blackjack",
    title: "Royal Blackjack",
    type: "Casino",
    family: "blackjack",
    objective:
      "Read the dealer, make your decisions and finish a series of hands ahead.",
    instructions:
      "A/D selects Hit, Stand, Double or Split when available. Press Space to confirm, or Shift to stand. Aces count as 1 or 11. The dealer stands on all 17s.",
    action: "Confirm",
    special: "Stand",
    levels: ["Velvet Room", "Gold Table", "Royal Series"],
    color: "#87ebbc",
  },
  {
    key: "poker-royale",
    title: "Poker Royale",
    type: "Casino",
    family: "poker",
    objective:
      "Read the rival across the table and make the best five-card hold’em hand.",
    instructions:
      "Use A/D to choose Check, Call, Raise or Fold and Space to confirm. Shift checks when possible or folds. The board opens across the flop, turn and river.",
    action: "Confirm",
    special: "Check / fold",
    levels: ["Opening Table", "Evening Match", "High Table"],
    color: "#edbafe",
  },
  {
    key: "golden-roulette",
    title: "Golden Roulette",
    type: "Casino",
    family: "roulette",
    objective:
      "Pick a color, parity or single pocket and watch the ball settle.",
    instructions:
      "A/D selects Red, Black, Odd, Even or Number. Use W/S to choose the number, or tap a pocket. Space spins the European wheel. Shift compares 370 independent trials with the expected count without spending points.",
    action: "Spin wheel",
    special: "Sample 370",
    levels: ["Gilded Room", "Midnight Series", "Royal Wheel"],
    color: "#ffce78",
  },
  {
    key: "lucky-arcade",
    title: "Lucky Arcade",
    type: "Casino",
    family: "reels",
    objective: "Time seven correct matches in ten attempts.",
    instructions:
      "Press Space when the centre matches the target, its successor or its predecessor, depending on the challenge. Shift shows the cycle.",
    action: "Match",
    special: "Cycle",
    levels: ["Match the target", "Next symbol", "Previous symbol"],
    color: "#ffa4df",
  },
  {
    key: "billiards-pro",
    title: "Billiards Pro",
    type: "Table Sports",
    family: "billiards",
    objective:
      "Control pace and angles, clear the colors and sink the black ball last.",
    instructions:
      "Aim with A/D or tap the table. Hold and release Space to shoot. Shift cycles the aim assist. Pocket the colored balls before the black ball.",
    action: "Shoot cue",
    special: "Aim assist",
    levels: ["Club Table", "Tournament Felt", "Tight Pockets"],
    color: "#8cf0bc",
  },
  {
    key: "air-hockey",
    title: "Air Hockey",
    type: "Table Sports",
    family: "air-hockey",
    objective: "Bank the puck past a fast opposing mallet.",
    instructions:
      "Move your mallet with WASD or the arrows, or drag on your half of the table. Space serves or nudges a nearby puck. Shift boosts your mallet briefly.",
    action: "Serve / tap",
    special: "Dash",
    levels: ["Glow Table", "Blue Circuit", "Final Faceoff"],
    color: "#93ddff",
    featured: true,
  },
  {
    key: "crazy-golf",
    title: "Crazy Golf",
    type: "Table Sports",
    family: "crazy-golf",
    objective:
      "Bank your putts through moving obstacles and finish each course under par.",
    instructions:
      "Aim with A/D or tap the course. Hold and release Space to putt. Shift lines up the cup. Advance through nine holes on each course.",
    action: "Putt",
    special: "Aim at cup",
    levels: ["Lantern Gardens", "Windmill Run", "Cloud Course"],
    color: "#e2f48c",
  },
  {
    key: "monster-trucks",
    title: "Monster Trucks",
    type: "Racing",
    family: "monster-trucks",
    objective:
      "Survive ramp landings and make each checkpoint across a rough stunt course.",
    instructions:
      "W accelerates, S brakes or reverses, A/D steers. Space bursts forward or levels the truck in the air. Shift returns to the last checkpoint.",
    action: "Burst / level",
    special: "Reset truck",
    levels: ["Dust Bowl", "Quarry Rush", "Summit Trial"],
    color: "#ffaa75",
    featured: true,
  },
  {
    key: "midnight-service",
    title: "Midnight Service",
    type: "Simulation",
    family: "kitchen",
    objective:
      "Prep, cook and plate a late-night menu before the dinner service closes.",
    instructions:
      "Walk with WASD or the arrows. Press Space at the station named on your ticket to prep, start cooking, lift the pan or serve. Watch the heat gauge and lift the pan when it reaches the target. Shift sprints.",
    action: "Use station",
    special: "Sprint",
    levels: [
      "First Seating",
      "Dinner Rush",
      "Last Orders",
      "Maintenance · lobby",
      "Maintenance · cold stores",
      "Maintenance · night watch",
    ],
    color: "#ffc57f",
  },
  {
    key: "scrap-carnival",
    title: "Scrap Carnival",
    type: "Action",
    family: "scrap",
    objective:
      "Pull scrap through a pinball scrapyard and launch it into the foundry.",
    instructions:
      "Steer with WASD or the arrows. Space switches between pulling nearby scrap and pushing it away. Tow scrap through the glowing orange foundry, or get behind it and push it in. Shift boosts. Avoid moving bumpers.",
    action: "Switch magnet",
    special: "Boost",
    levels: [
      "Copper Lot",
      "Pinball Press",
      "Afterburn",
      "Steel Rapids",
      "Flux Foundry",
    ],
    color: "#f6a5ff",
  },
  {
    key: "lockdown-relay",
    title: "Lockdown Relay",
    type: "Horror",
    family: "lockdown",
    objective:
      "Restore power to a sealed station and reach the lift while sentinels search the corridors.",
    instructions:
      "Walk with WASD or the arrows. Press Space near a relay to power it. Shift deploys a decoy that draws sentinels away. Restore every relay, then use Space near the lift. Watch the detection meter.",
    action: "Use relay",
    special: "Decoy",
    levels: ["Intake", "Maintenance", "Control Block"],
    color: "#ff9b73",
  },
  {
    key: "dead-air",
    title: "Dead Air",
    type: "Horror",
    family: "dead-air",
    objective:
      "Recover the lost transmission in an abandoned station before darkness overwhelms you.",
    instructions:
      "Walk with WASD or the arrows. Press Space at a receiver to step through frequencies until you match its target. Toggle your lantern with Shift. Warm pools of light recharge the lantern and settle your nerves. Tune every receiver and return to the exit.",
    action: "Tune receiver",
    special: "Lantern",
    levels: ["The Night Shift", "The Lower Rooms", "The Last Broadcast"],
    color: "#a8d5ff",
  },
  {
    key: "clockwork-courier",
    title: "Clockwork Courier",
    type: "Adventure",
    family: "clockwork",
    objective: "Carry a dispatch across the rooftops of a clockwork city.",
    instructions:
      "Run with A/D or the left and right arrows. Tap Space for a short hop or hold it for a higher jump. Shift swaps which colored bridges are solid. Collect every seal and reach the dispatch gate.",
    action: "Jump",
    special: "Swap bridges",
    levels: ["Brass Quarter", "The Liftworks", "Observatory Heights"],
    color: "#ffe08e",
  },
] as const;

export type ArcadeGame = (typeof titles)[number];
export type ArcadeId = ArcadeGame["key"];
export const activeGames: readonly ArcadeGame[] = titles;
export const categories = [
  "Adventure",
  "Racing",
  "Sports",
  "Exploration",
  "Action",
  "Puzzles",
  "Casino",
  "Table Sports",
  "Simulation",
  "Horror",
] as const;
const aliases: Record<string, ArcadeId> = {
  "neon-velocity": "neon-racing",
  "x1-racing": "neon-racing",
  "retro-car-racing": "neon-racing",
  "x1-platform-adventure": "x1-super-adventure",
  "phantom-dash": "skyline-runner",
  "neon-maze-escape": "neon-maze",
};
export const arcadeGame = (id: string | null) =>
  id ? activeGames.find((game) => game.key === (aliases[id] ?? id)) : undefined;
export const casinoGame = (game: ArcadeGame) => game.type === "Casino";
export const coverPath = (id: ArcadeId) => `/art/arcade/${id}.webp`;
