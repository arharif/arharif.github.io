import type { AssistantSectionKey } from "./assistantContext";

// Keep existing context identifiers for page-level guidance and themes.
export function assistantIdentity(section: AssistantSectionKey) {
  if(section==="games") return "phantom"
  if(["insights","professional","personal"].includes(section)) return "astronaut"
  return section==="landing"||section==="academic"?"face":"orb"
}
export function AssistantPortrait({section}:{section:AssistantSectionKey}) {
 return <svg className="living-face compass-mark" data-context={section} viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
 <circle cx="24" cy="24" r="23" fill="#fffdfa"/>
 <circle cx="24" cy="24" r="21" fill="none" stroke="#03454a" strokeWidth="1.7"/>
 <path fill="#d7ac5a" d="M24 4 28 20 24 24 20 20Z"/>
 <path fill="#03454a" d="M4 24 19.8 20.3 23.7 24 19.8 27.8ZM44 24 28.2 20.3 24.3 24 28.2 27.8ZM24 44 20 28 24 24.3 28 28Z"/>
 </svg>
}
