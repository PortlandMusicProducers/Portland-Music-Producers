import type { ReactNode } from "react";
import type { Color, ShapeName } from "./types";

// Drawn with currentColor so any shape can take any palette color.
const shapes: Record<ShapeName, { viewBox: string; body: ReactNode }> = {
  disc: { viewBox: "0 0 100 100", body: <circle cx="50" cy="50" r="50" /> },
  half: { viewBox: "0 0 100 50", body: <path d="M0 50a50 50 0 0 1 100 0z" /> },
  arc: {
    viewBox: "0 0 100 100",
    body: <path d="M0 100A100 100 0 0 1 100 0v22A78 78 0 0 0 22 100zM36 100a64 64 0 0 1 64-64v18a46 46 0 0 0-46 46zM66 100a34 34 0 0 1 34-34v34z" />,
  },
  steps: { viewBox: "0 0 120 60", body: <path d="M0 60V48h24V36h24V24h24V12h24V0h24v60z" /> },
  // Steps up to a wide landing, with room at the top for a door and someone standing at it.
  landing: { viewBox: "0 0 150 60", body: <path d="M0 60V48h24V36h24V24h24V12h24V0h54v60z" /> },
  stripes: {
    viewBox: "0 0 100 60",
    body: [0, 16, 32, 48, 64, 80].map((x, i) => <path key={x} d={`M${x} 60V${[24, 6, 34, 0, 18, 42][i]}h9v60z`} />),
  },
};

export function Shape({ name, color }: { name: ShapeName; color: Color }) {
  const { viewBox, body } = shapes[name];
  return (
    <svg viewBox={viewBox} fill="currentColor" style={{ color: `var(--${color})` }} aria-hidden="true">
      {body}
    </svg>
  );
}
