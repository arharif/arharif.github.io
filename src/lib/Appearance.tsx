import { setAppearance, useAppearance } from "./theme";
export function Appearance() {
  const active = useAppearance();
  return (
    <div className="appearance" role="group" aria-label="Colour scheme">
      {["System", "Light", "Dark", "Native"].map((name) => (
        <button
          type="button"
          key={name}
          role="menuitemradio"
          aria-checked={name.toLowerCase() === active}
          onClick={() => setAppearance(name.toLowerCase())}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
