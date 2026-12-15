/**
 * Geometry for <Flowchart>: nodes sit in grid cells, arrows run between node sides with
 * right-angle bends. Pure functions so the validator and tests can use them too.
 */

export const SHAPES = ["box", "diamond", "pill", "circle"] as const;
export const SIDES = ["top", "right", "bottom", "left"] as const;
export const TONES = ["default", "primary", "muted"] as const;
export const HEADS = ["end", "start", "both", "none"] as const;
export type Shape = (typeof SHAPES)[number];
export type Side = (typeof SIDES)[number];
export type Tone = (typeof TONES)[number];
export type Head = (typeof HEADS)[number];

/** Grid cell size and the margin around the field, in px. */
export const COL = 220;
export const ROW = 116;
export const PAD = 28;
/** Most columns and rows a flowchart can use. */
export const MAX_COLS = 8;
export const MAX_ROWS = 40;

const SIZE: Record<Shape, { w: number; h: number }> = {
  box: { w: 172, h: 72 },
  diamond: { w: 180, h: 88 },
  pill: { w: 172, h: 52 },
  circle: { w: 72, h: 72 },
};

export interface NodeBox {
  /** Centre and size, in px from the field's top-left. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where a node with this shape sits: centred in its cells, `span` columns wide. */
export function nodeBox(
  shape: Shape,
  col: number,
  row: number,
  span = 1,
): NodeBox {
  const size = SIZE[shape];
  const w = shape === "circle" ? size.w : size.w + (span - 1) * COL;
  return {
    x: PAD + (col - 1 + span / 2) * COL,
    y: PAD + (row - 0.5) * ROW,
    w,
    h: size.h,
  };
}

export function fieldSize(
  nodes: { col: number; row: number; span?: number }[],
) {
  const cols = Math.max(1, ...nodes.map((n) => n.col + (n.span ?? 1) - 1));
  const rows = Math.max(1, ...nodes.map((n) => n.row));
  return { width: cols * COL + 2 * PAD, height: rows * ROW + 2 * PAD };
}

type Pt = [number, number];
const DIR: Record<Side, Pt> = {
  top: [0, -1],
  right: [1, 0],
  bottom: [0, 1],
  left: [-1, 0],
};

/** The middle of a node's side: for every shape that's on its outline. */
export function port(b: NodeBox, side: Side): Pt {
  const [dx, dy] = DIR[side];
  return [b.x + (dx * b.w) / 2, b.y + (dy * b.h) / 2];
}

/** Sides to use when the author didn't say: facing sides, or out sideways and in from above/below. */
export function defaultSides(a: NodeBox, b: NodeBox): [Side, Side] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dy) < 1) return dx > 0 ? ["right", "left"] : ["left", "right"];
  if (Math.abs(dx) < 1) return dy > 0 ? ["bottom", "top"] : ["right", "right"];
  return [dx > 0 ? "right" : "left", dy > 0 ? "top" : "bottom"];
}

/** Stub length out of a side before the first bend. */
const STUB = 18;

/**
 * Right-angle route from side `s1` of the first node to side `s2` of the second. Returns the
 * corner points, first and last on the node outlines.
 */
export function route(a: NodeBox, s1: Side, b: NodeBox, s2: Side): Pt[] {
  const p1 = port(a, s1);
  const p2 = port(b, s2);
  const d1 = DIR[s1];
  const d2 = DIR[s2];
  const s: Pt = [p1[0] + d1[0] * STUB, p1[1] + d1[1] * STUB];
  const t: Pt = [p2[0] + d2[0] * STUB, p2[1] + d2[1] * STUB];
  const h1 = d1[0] !== 0;
  const h2 = d2[0] !== 0;
  let pts: Pt[];
  if (h1 && h2) {
    if (d1[0] === d2[0]) {
      // Both out of the same side: a bracket around whichever sticks out further.
      const x = d1[0] > 0 ? Math.max(s[0], t[0]) : Math.min(s[0], t[0]);
      pts = [p1, [x, p1[1]], [x, p2[1]], p2];
    } else if ((t[0] - s[0]) * d1[0] >= 0) {
      const mx = (p1[0] + p2[0]) / 2;
      pts = [p1, [mx, p1[1]], [mx, p2[1]], p2];
    } else {
      const my = (p1[1] + p2[1]) / 2;
      pts = [p1, s, [s[0], my], [t[0], my], t, p2];
    }
  } else if (!h1 && !h2) {
    if (d1[1] === d2[1]) {
      const y = d1[1] > 0 ? Math.max(s[1], t[1]) : Math.min(s[1], t[1]);
      pts = [p1, [p1[0], y], [p2[0], y], p2];
    } else if ((t[1] - s[1]) * d1[1] >= 0) {
      const my = (p1[1] + p2[1]) / 2;
      pts = [p1, [p1[0], my], [p2[0], my], p2];
    } else {
      const mx = (p1[0] + p2[0]) / 2;
      pts = [p1, s, [mx, s[1]], [mx, t[1]], t, p2];
    }
  } else if (h1) {
    const corner: Pt = [p2[0], p1[1]];
    pts =
      (corner[0] - p1[0]) * d1[0] > 0 && (corner[1] - p2[1]) * d2[1] > 0
        ? [p1, corner, p2]
        : [p1, s, [s[0], t[1]], t, p2];
  } else {
    const corner: Pt = [p1[0], p2[1]];
    pts =
      (corner[1] - p1[1]) * d1[1] > 0 && (corner[0] - p2[0]) * d2[0] > 0
        ? [p1, corner, p2]
        : [p1, s, [t[0], s[1]], t, p2];
  }
  return simplify(pts);
}

/** Drops repeated points and points in the middle of a straight run. */
function simplify(pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (
      last &&
      Math.abs(last[0] - p[0]) < 0.5 &&
      Math.abs(last[1] - p[1]) < 0.5
    )
      continue;
    const prev = out[out.length - 2];
    if (
      prev &&
      last &&
      ((Math.abs(prev[0] - last[0]) < 0.5 && Math.abs(last[0] - p[0]) < 0.5) ||
        (Math.abs(prev[1] - last[1]) < 0.5 && Math.abs(last[1] - p[1]) < 0.5))
    )
      out.pop();
    out.push(p);
  }
  return out;
}

/** SVG path through the points with rounded corners. */
export function pathData(pts: Pt[], radius = 10): string {
  const f = (n: number) => Math.round(n * 10) / 10;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1];
    const [cx, cy] = pts[i];
    const [nx, ny] = pts[i + 1];
    const lin = Math.hypot(cx - px, cy - py);
    const lout = Math.hypot(nx - cx, ny - cy);
    const r = Math.min(radius, lin / 2, lout / 2);
    const ax = cx - ((cx - px) / lin) * r;
    const ay = cy - ((cy - py) / lin) * r;
    const bx = cx + ((nx - cx) / lout) * r;
    const by = cy + ((ny - cy) / lout) * r;
    d += ` L${f(ax)} ${f(ay)} Q${f(cx)} ${f(cy)} ${f(bx)} ${f(by)}`;
  }
  const end = pts[pts.length - 1];
  return `${d} L${f(end[0])} ${f(end[1])}`;
}

/**
 * Where a label goes: halfway along the longest straight run, beside it on vertical runs
 * and above it on horizontal ones.
 */
export function labelSpot(pts: Pt[]): {
  x: number;
  y: number;
  anchor: "start" | "middle";
} {
  let best = 0;
  let len = -1;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    if (l > len + 0.5) {
      len = l;
      best = i;
    }
  }
  const [ax, ay] = pts[best];
  const [bx, by] = pts[best + 1];
  const x = (ax + bx) / 2;
  const y = (ay + by) / 2;
  return Math.abs(ax - bx) < 0.5
    ? { x: x + 7, y: y + 4, anchor: "start" }
    : { x, y: y - 7, anchor: "middle" };
}

/** "win:left" → ["win", "left"]; no side → [id, undefined]. */
export function parseEnd(end: string): [string, Side | undefined] {
  const i = end.lastIndexOf(":");
  if (i < 0) return [end, undefined];
  return [end.slice(0, i), end.slice(i + 1) as Side];
}
