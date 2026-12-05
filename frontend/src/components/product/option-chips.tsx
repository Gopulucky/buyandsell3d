"use client";

import { cn } from "@/lib/utils";

// Names a creator is likely to give a colour. Anything else shows as plain text, never a guessed swatch.
const SWATCH: Record<string, string> = {
  white: "#FFFFFF", "bone white": "#F2EFE6", ivory: "#F5F0E8", cream: "#EFE6D2", black: "#141414", graphite: "#333333",
  grey: "#9A9A96", gray: "#9A9A96", "ash grey": "#B8B8B4", silver: "#C4C6C8", red: "#C4282E", orange: "#E07B2D",
  yellow: "#E8C547", green: "#3F8F5F", blue: "#2F5FC4", navy: "#1F2F5C", purple: "#6A4BB5", pink: "#E58AAE",
  brown: "#7A5236", beige: "#D9C7A8", gold: "#C9A24B", natural: "#E5D9C0", terracotta: "#B8573A",
};
const swatchFor = (name: string) => SWATCH[name.trim().toLowerCase()];

/**
 * A row of round-cornered options for one choice (material, colour, size). A radio group, so the
 * keyboard and screen readers get the same "one of these" behaviour the select had.
 */
export function OptionChips({ label, options, value, onChange, swatches = false }: {
  label: string;
  options: string[];
  value: string;
  onChange: (option: string) => void;
  swatches?: boolean;
}) {
  return (
    <div>
      <p className="mb-2 text-sm text-muted-foreground">{label}</p>
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2.5">
        {options.map((option) => {
          const checked = option === value;
          const swatch = swatches ? swatchFor(option) : undefined;
          return (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => onChange(option)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-sm transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                checked ? "border-[1.5px] border-primary font-medium" : "border border-border hover:border-input",
              )}
            >
              {swatch && <span aria-hidden="true" className="h-4 w-4 rounded-full border border-input" style={{ background: swatch }} />}
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
