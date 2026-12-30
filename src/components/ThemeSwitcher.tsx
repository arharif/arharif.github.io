import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  palettes,
  themeModes,
  themeSwatch,
  type ThemeMode,
} from "@/lib/palettes";

export function ThemeSwitcher({
  mode,
  onChange,
}: {
  mode: ThemeMode;
  onChange: (mode: ThemeMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(mode);
  const [announcement, setAnnouncement] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    menu.current
      ?.querySelector<HTMLButtonElement>("[aria-checked=true]")
      ?.focus();
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  function toggle() {
    setFocused(mode);
    setAnnouncement("");
    setOpen(!open);
  }
  return (
    <div
      ref={root}
      className="palette-picker"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        className="palette-trigger"
        type="button"
        aria-label="Open theme selector"
        title={palettes[mode][0]}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        onKeyDown={(event) => {
          if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
            event.preventDefault();
            toggle();
          }
        }}
      >
        <span
          className="theme-swatch"
          aria-hidden="true"
          style={{ background: themeSwatch(mode) }}
        />
      </button>
      {open && (
        <div
          ref={menu}
          className="palette-menu"
          role="menu"
          aria-label="Theme options"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              close();
              return;
            }
            const buttons = Array.from(
              event.currentTarget.querySelectorAll<HTMLButtonElement>(
                ":scope > [role=menuitemradio]",
              ),
            );
            const index = buttons.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            const count = buttons.length;
            const next = {
              ArrowRight: (index + 1) % count,
              ArrowDown: (index + 1) % count,
              ArrowLeft: (index + count - 1) % count,
              ArrowUp: (index + count - 1) % count,
              Home: 0,
              End: count - 1,
            }[event.key];
            if (next !== undefined) {
              event.preventDefault();
              buttons[next].focus();
            }
          }}
        >
          {themeModes.map((id) => {
            const label = palettes[id][0];
            return (
              <button
                key={id}
                type="button"
                title={label}
                role="menuitemradio"
                aria-label={`Activate ${label}`}
                aria-checked={id === mode}
                tabIndex={id === focused ? 0 : -1}
                onFocus={() => setFocused(id)}
                onClick={() => {
                  onChange(id);
                  close();
                  setAnnouncement(label + " selected");
                }}
              >
                <span
                  className="theme-swatch"
                  aria-hidden="true"
                  style={{ background: themeSwatch(id) }}
                />
                
                <span>{label}</span>
                {id === mode && (
                  <Check
                    className="swatch-check"
                    size={16}
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </div>
  );
}
