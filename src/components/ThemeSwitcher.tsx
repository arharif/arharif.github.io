import { Check, Gem, Moon, Palette, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { palettes, type ThemeMode } from "@/lib/palettes";

const glyphs = { "onyx-black": Moon, "mature-white": Sun, rainbow: Palette, "champagne-gold": Gem };

export function ThemeSwitcher({
  mode,
  onChange,
}: {
  mode: ThemeMode;
  onChange: (mode: ThemeMode) => void;
}) {
  const Icon = glyphs[mode];
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    root.current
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
  return (
    <div
      ref={root}
      className="palette-picker"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        className="palette-trigger"
        aria-label="Open theme selector"
        title={palettes[mode][0]}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon size={17} aria-hidden="true" />
      </button>
      {open && (
        <div
          className="palette-menu"
          role="menu"
          aria-label="Theme options"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              close();
              return;
            }
            const buttons = Array.from(
              e.currentTarget.querySelectorAll("button"),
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
            }[e.key];
            if (next !== undefined) {
              e.preventDefault();
              buttons[next].focus();
            }
          }}
        >
          {(Object.keys(palettes) as ThemeMode[]).map((id) => {
            const [label, canvas, surface, , accent] = palettes[id];
            return (
              <button
                key={id}
                title={label}
                role="menuitemradio"
                aria-label={`Activate ${label}`}
                aria-checked={id === mode}
                onClick={() => {
                  onChange(id);
                  close();
                }}
              >
                <i aria-hidden="true"
                  style={{
                    background: `linear-gradient(135deg, ${canvas} 0 38%, ${surface} 38% 64%, ${accent} 64%)`,
                  }}
                />
                <span>{label}</span>
                {id === mode && <Check size={15} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
