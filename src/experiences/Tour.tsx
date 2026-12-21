import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { playerProgress } from "@/components/arcade/progress";
import { read } from "./storage";
import { trials } from "./puzzles";
import { wins } from "./Trials";
const worlds = [
  ["Cyber City", 0, 1, "Restore the relay grid", "Neon Racing", "neon-racing", "Neon crest", "#59e7e0"],
  [
    "Forgotten Library",
    3,
    1,
    "Recall the missing manuscript order",
    "X1 Chess",
    "x1-chess",
    "Amber quill",
    "#f5c56d",
  ],
  [
    "Space Station",
    2,
    1,
    "Ration repair crews in the orbital port",
    "Space Explorer",
    "space-explorer",
    "Orbit ring",
    "#9abfff",
  ],
  [
    "Quantum Laboratory",
    1,
    1,
    "Synchronise the photon array",
    "Gravity Shift",
    "gravity-shift",
    "Prism",
    "#be9eff",
  ],
  [
    "Lost Civilization",
    0,
    2,
    "Restore the ancient signal network",
    "Lost Kingdom",
    "lost-kingdom",
    "Jade sun",
    "#6af4b5",
  ],
] as const;
function Panorama({ scene }: { scene: number }) {
  return (
    <svg viewBox="0 0 640 248" role="img" aria-label={worlds[scene][0] + " landscape"}>
      <defs>
        <linearGradient id="horizon" x2="0%" y2="100%">
          <stop stopColor="#080d2a" />
          <stop offset="100%" stopColor={worlds[scene][7]} />
        </linearGradient>
      </defs>
      <rect width="640" height="248" rx="16" fill="url(#horizon)" />
      {Array.from({ length: 64 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 139) % 631}
          cy={(i * i * 47) % 159}
          r={i % 3 === 0 ? 1.3 : 0.65}
          fill="#fffeef"
        />
      ))}
      <circle cx={scene % 2 ? 162 : 458} cy="109" r="73" fill="#ffeed0" opacity=".83" />
      <path fill="#20204b" d="M0 157 75 99 181 144 214 136 311 178 469 114 526 136 640 92V248H0Z" />
      <g fill="#11132c" stroke={worlds[scene][7]} strokeWidth="2">
        {scene === 0 &&
          Array.from({ length: 22 }, (_, i) => (
            <g key={i} transform={"translate(" + (i * 30 - 10) + " " + (45 + ((i * i * 29) % 118)) + ")"}>
              <path d="M0 200V0H32V200M6 6H22M6 13H22M7 20H15M19 0V-13" />
            </g>
          ))}
        {scene === 1 && (
          <>
            <path d="M135 230V95L322 29 508 95V230ZM135 95H507M170 83H470" />
            {[173, 251, 329, 407].map((x) => (
              <path
                key={x}
                transform={"translate(" + x + " 111)"}
                d="M0 110V28A28 28 0 0 1 56 28V110ZM8 33H48M8 50H48M8 67H48M8 84H48"
              />
            ))}
          </>
        )}
        {scene === 2 && (
          <g transform="translate(300 115) rotate(-16)">
            <ellipse rx="115" ry="55" />
            <ellipse rx="100" ry="40" fill="#51547e" />
            <path d="M-212 0H212M0 -80V82M-220 -24H-120V24H-220ZM120 -24H220V24H120Z" />
            <circle r="26" />
          </g>
        )}
        {scene === 3 && (
          <g transform="translate(313 123)">
            {[0, 60, 120].map((r) => (
              <ellipse key={r} transform={"rotate(" + r + ")"} rx="145" ry="45" fill="none" strokeWidth="4" />
            ))}
            <path d="M0 -36 30 16 0 36 -30 16ZM0 -36V36" />
          </g>
        )}
        {scene === 4 && (
          <>
            <path d="M98 236 255 64H380L530 236M276 63V27H357V63M234 90H403M211 118H422M187 146H448M155 178H477M266 235 308 64H328L369 235" />
            <path d="M79 210V55H116V210M493 206V95H537V206" />
          </>
        )}
      </g>
      <path fill="#0b0d22" d="M0 185 110 210 261 199 475 226 640 180V248H0Z" />
    </svg>
  );
}
function LegacyTour() {
  const progress = read("trials", wins, [0, 0, 0, 0]);
  const goal = worlds.findIndex(([, id, s]) => progress[id] < s);
  const current = goal < 0 ? worlds.length : goal;
  const [scene, select] = useState(Math.min(current, 4));
  const [best, record] = useState<Record<string, number>>({}),
    [offline, error] = useState(false);
  useEffect(() => {
    playerProgress()
      .then((p) => record(p.best ?? {}))
      .catch(() => error(true));
  }, []);
  const [name, id, level, mission, game, key, badge] = worlds[scene];
  return (
    <>
      <div className="xp-split xp-tour">
        <section>
          <Panorama scene={scene} />
          <div className="xp-label">
            World 0{scene + 1} / 05 · {scene < current ? badge + " equipped" : "Earn the " + badge}
          </div>
          <h2>{name}</h2>
          <p>
            {mission}. Clear stage {level} in {trials[id]} to earn this crest.
          </p>
          <Link className="xp-link" to={"/arcade-trials?id=" + id + "&stage=" + (level - 1)}>
            Play {trials[id]} →
          </Link>
          <Link className="xp-link" to={"/games?game=" + key}>
            Bonus · {game} →
          </Link>
          <p>
            {offline
              ? "Could not read local game history."
              : Object.hasOwnProperty.call(best, key)
                ? "Bonus star earned · best score " + best[key]
                : "Record a round in the featured game for a bonus star."}
          </p>
        </section>
        <aside>
          <h2>Travel map</h2>
          <p>{current} / 5 worlds cleared · Each crest opens the next stop.</p>
          <div className="xp-tree">
            {worlds.map(([title, , , , , , crest, color], i) => (
              <button key={title} disabled={i > current} aria-pressed={i === scene} onClick={() => select(i)}>
                <svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true">
                  <circle cx="20" cy="20" r="18" fill="#111329" />
                  <path
                    d={
                      [
                        "M9 28V15H15V28H19V7H25V28H29V20H32V28",
                        "M8 12 20 16 32 12V26L20 30 8 26ZM20 16V30",
                        "M7 24Q11 11 24 14T30 26 7 24ZM12 31 28 9",
                        "M7 21 20 7 33 21 20 33ZM20 7V33",
                        "M7 30 20 8 33 30ZM13 21H27M10 26H30",
                      ][i]
                    }
                    stroke={color}
                    fill="none"
                    strokeWidth="2"
                  />
                </svg>{" "}
                {title} · {i < current ? crest : i > current ? "Locked" : "Open"}
              </button>
            ))}
          </div>
          <Link to="/games">All catalogue games →</Link>
        </aside>
      </div>
    </>
  );
}

import Worlds from './cyber/Worlds'
import {useSearchParams} from "react-router-dom"
import Guardian from "../astra/Guardian"
export default function Tour(){
 const [q]=useSearchParams()
 return q.has("legacy")||q.has("mission")||q.has("stage")||q.has("view")?<article className="xp" data-area="games"><Link to="/world-tour/">← AI Guardian Adventure</Link><Worlds legacy={<LegacyTour/>}/></article>:<Guardian/>
}
