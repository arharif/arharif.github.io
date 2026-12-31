import { Menu, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {safeStorage} from "@/lib/storage";
import { syncBrowserThemeColor, useTheme } from "@/lib/theme";
import { SiteSearchButton } from "./SiteSearchButton";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { X1Mark } from "./branding/X1Mark";

const links = [
  ["/x1-academic", "X1 Academic"],
  ["/insights-innovation", "X1 Insights"],
  ["/games", "X1 Arcade"],
  ["/about-x1", "About Me"],
];
function ArcadeAppearance(){
  const storage="x1:arcade:appearance"
  const read=()=>safeStorage.get(storage)==="summer"?"summer":"classic"
  const [value,pick]=useState(read)
  const [failed,warn]=useState(false)
  useEffect(()=>{
    const sync=(e:StorageEvent)=>{
      if(e.key!==null&&e.key!==storage)return
      const next=read()
      pick(next);document.documentElement.dataset.lounge=next;syncBrowserThemeColor()
      warn(false)
    }
    window.addEventListener("storage",sync)
    return ()=>window.removeEventListener("storage",sync)
  },[])
  return <div className="arcade-appearance">
    <select aria-label="Arcade appearance" title="Arcade appearance" value={value} onChange={e=>{
      const next=e.target.value==="summer"?"summer":"classic"
      safeStorage.set(storage,next)
      pick(next);warn(read()!==next)
      document.documentElement.dataset.lounge=next
      syncBrowserThemeColor()
    }}>
      <option value="classic">Classic</option>
      <option value="summer">Summer Lounge</option>
    </select>
    {failed&&<span role="status">Appearance changed for this visit only.</span>}
  </div>
}
export function Navbar() {
  const [mode, setMode] = useTheme();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [location.pathname]);
  return (
    <header
      className="uni-nav"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <div className="uni-nav-inner">
        <Link to="/" aria-label="X1 home">
          <X1Mark size="sm" />
        </Link>
        <nav id="gateway-nav" aria-label="Primary navigation" data-open={open}>
          {links.map(([to, label]) => {
            const withinInsights = to === "/insights-innovation" && /^\/(professional|personal)(\/|$)/.test(location.pathname);
            const withinAcademic = to === "/x1-academic" && ["/knowledge-atlas","/decision-lab"].includes(location.pathname.replace(/\/$/, ""));
            return withinInsights || withinAcademic
              ? <Link key={to} to={to} className="active" aria-current="location" onClick={() => setOpen(false)}>{label}</Link>
              : <NavLink key={to} to={to} onClick={() => setOpen(false)}>{label}</NavLink>;
          })}
        </nav>
        <div className="uni-utilities">
          <SiteSearchButton />
          {["/games","/world-tour","/arcade-trials"].includes(location.pathname.replace(/\/+$/, "")) ? <ArcadeAppearance/> : <ThemeSwitcher mode={mode} onChange={setMode} />}
          <Link to="/account" aria-label="X1 account" title="X1 account">
            <UserRound size={19} />
          </Link>
          <button
            ref={trigger}
            className="mobile-toggle"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="gateway-nav"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
