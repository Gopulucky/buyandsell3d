import type { SVGProps } from "react";

// The ten storefront icons from the "buy&sell3D — Colour & Type Exploration" Figma file
// (Components page, C/Icon/*): a 24px grid, 1.6px round-capped stroke, drawn in currentColor.
// Names match lucide-react's so a call site only changes its import.
export type FigmaIconProps = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number | string };

function icon(name: string, ...paths: string[]) {
  const Icon = ({ size = 24, ...props }: FigmaIconProps) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {paths.map((d) => <path key={d} d={d} />)}
    </svg>
  );
  Icon.displayName = name;
  return Icon;
}

export const Search = icon("Search",
  "M17.5 11C17.5 14.5899 14.5899 17.5 11 17.5C7.41015 17.5 4.5 14.5899 4.5 11C4.5 7.41015 7.41015 4.5 11 4.5C14.5899 4.5 17.5 7.41015 17.5 11Z",
  "M16 16L20.5 20.5");
export const ShoppingCart = icon("ShoppingCart",
  "M3 4H5.2L7.5 15H17.7L19.7 7H6.4",
  "M10.8 19C10.8 19.718 10.218 20.3 9.5 20.3C8.78203 20.3 8.2 19.718 8.2 19C8.2 18.282 8.78203 17.7 9.5 17.7C10.218 17.7 10.8 18.282 10.8 19Z",
  "M18.3 19C18.3 19.718 17.718 20.3 17 20.3C16.282 20.3 15.7 19.718 15.7 19C15.7 18.282 16.282 17.7 17 17.7C17.718 17.7 18.3 18.282 18.3 19Z");
export const Heart = icon("Heart",
  "M12 19.5C12 19.5 5 15.2 5 10.1C5.05207 9.30662 5.34539 8.54811 5.84064 7.92612C6.33589 7.30412 7.00942 6.84836 7.77097 6.61989C8.53252 6.39143 9.3457 6.40118 10.1016 6.64784C10.8574 6.89451 11.5198 7.3663 12 7.99999C12.4802 7.3663 13.1426 6.89451 13.8984 6.64784C14.6543 6.40118 15.4675 6.39143 16.229 6.61989C16.9906 6.84836 17.6641 7.30412 18.1594 7.92612C18.6546 8.54811 18.9479 9.30662 19 10.1C19 15.2 12 19.5 12 19.5Z");
export const Sun = icon("Sun",
  "M16 12C16 14.2091 14.2091 16 12 16C9.79086 16 8 14.2091 8 12C8 9.79086 9.79086 8 12 8C14.2091 8 16 9.79086 16 12Z",
  "M12 3V5M12 19V21M3 12H5M19 12H21M5.6 5.6L7 7M17 17L18.4 18.4M5.6 18.4L7 17M17 7L18.4 5.6");
export const Download = icon("Download", "M12 4V15M16.5 10.5L12 15L7.5 10.5M5 19.5H19");
export const Trash2 = icon("Trash2", "M4.5 7H19.5M9.5 7V4.5H14.5V7M6.5 7L7.5 20H16.5L17.5 7M10 11V16.5M14 11V16.5");
export const Minus = icon("Minus", "M6 12H18");
export const Plus = icon("Plus", "M6 12H18M12 6V18");
export const User = icon("User",
  "M15.8 8.50001C15.8 10.5987 14.0987 12.3 12 12.3C9.90133 12.3 8.20001 10.5987 8.20001 8.50001C8.20001 6.40133 9.90133 4.70001 12 4.70001C14.0987 4.70001 15.8 6.40133 15.8 8.50001Z",
  "M4.5 20C5.7 16.2 8.5 14.5 12 14.5C15.5 14.5 18.3 16.2 19.5 20");
export const Check = icon("Check", "M5 12.5L9.5 17L19 7.5");
