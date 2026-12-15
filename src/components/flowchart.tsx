import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import {
  defaultSides,
  fieldSize,
  type Head,
  labelSpot,
  type NodeBox,
  nodeBox,
  PAD,
  parseEnd,
  pathData,
  route,
  type Shape,
  type Tone,
} from "@/lib/flowchart-layout";

/**
 * A flowchart: shapes placed on a grid, joined by arrows.
 *
 *   <Flowchart id="discard" title="Before each discard">
 *     <Node id="win" col={1} row={1} shape="diamond">Winning hand?</Node>
 *     <Node id="play" col={2} row={1} shape="pill" tone="primary">Play it</Node>
 *     <Node id="keep" col={1} row={2}>Keep your best draw</Node>
 *     <Arrow from="win" to="play" label="Yes" />
 *     <Arrow from="win" to="keep" label="No" />
 *     <Arrow from="keep:left" to="win:left" dashed />
 *   </Flowchart>
 *
 * Arrows leave and enter nodes at the middle of a side; add ":top", ":right", ":bottom" or
 * ":left" to an end to pick the side, otherwise the sides facing each other are used.
 */
export function Flowchart({
  id = "flow",
  title,
  children,
}: {
  id?: string;
  title?: string;
  children?: ReactNode;
}) {
  const kids = Children.toArray(children).filter(isValidElement);
  const nodes = kids
    .filter((c): c is ReactElement<NodeProps> => c.type === Node)
    .map((c) => {
      const p = c.props;
      const shape = p.shape ?? "box";
      const col = int(p.col);
      const row = int(p.row);
      const span = int(p.span ?? 1);
      return {
        ...p,
        shape,
        col,
        row,
        span,
        box: nodeBox(shape, col, row, span),
      };
    });
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const arrows = kids
    .filter((c): c is ReactElement<ArrowProps> => c.type === Arrow)
    .flatMap((c) => {
      const p = c.props;
      const [fromId, fromSide] = parseEnd(p.from);
      const [toId, toSide] = parseEnd(p.to);
      const a = byId.get(fromId);
      const b = byId.get(toId);
      if (!a || !b) return [];
      const [s1, s2] = defaultSides(a.box, b.box);
      const pts = route(a.box, fromSide ?? s1, b.box, toSide ?? s2);
      return [{ ...p, a, b, pts }];
    });
  // Grow the field to fit lines that go around the outside, and their labels.
  const grid = fieldSize(nodes);
  let width = grid.width;
  let height = grid.height;
  for (const a of arrows) {
    for (const [x, y] of a.pts) {
      width = Math.max(width, x + PAD);
      height = Math.max(height, y + PAD);
    }
    if (a.label) {
      const spot = labelSpot(a.pts);
      const w = a.label.length * 7.5;
      width = Math.max(
        width,
        (spot.anchor === "start" ? spot.x + w : spot.x + w / 2) + 8,
      );
    }
  }
  const tones = [...new Set(arrows.map((a) => a.tone ?? "default"))];
  const marker = (tone: Tone) => `${id}-head-${tone}`;

  return (
    <figure className="not-prose my-6 overflow-hidden rounded-xl border bg-fd-card">
      {title && (
        <figcaption className="border-b px-4 py-2.5 text-sm font-semibold">
          {title}
        </figcaption>
      )}
      <div className="overflow-x-auto bg-[radial-gradient(var(--color-fd-border)_1px,transparent_1px)] [background-size:18px_18px]">
        <div className="relative mx-auto" style={{ width, height }}>
          <svg
            aria-hidden
            width={width}
            height={height}
            className="absolute inset-0 overflow-visible"
          >
            <defs>
              {tones.map((tone) => (
                <marker
                  key={tone}
                  id={marker(tone)}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M0 0.5 L10 5 L0 9.5 z" fill={STROKE[tone]} />
                </marker>
              ))}
            </defs>
            {arrows.map((arrow, i) => {
              const tone = arrow.tone ?? "default";
              const head: Head = arrow.head ?? "end";
              const spot = arrow.label ? labelSpot(arrow.pts) : null;
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: arrows have no id and never reorder
                <g key={i}>
                  <path
                    d={pathData(arrow.pts)}
                    fill="none"
                    stroke={STROKE[tone]}
                    strokeWidth={arrow.thick ? 2.75 : 1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={
                      arrow.dotted ? "0.5 5" : arrow.dashed ? "6 5" : undefined
                    }
                    markerEnd={
                      head === "end" || head === "both"
                        ? `url(#${marker(tone)})`
                        : undefined
                    }
                    markerStart={
                      head === "start" || head === "both"
                        ? `url(#${marker(tone)})`
                        : undefined
                    }
                  />
                  {spot && (
                    <text
                      x={spot.x}
                      y={spot.y}
                      textAnchor={spot.anchor}
                      className="text-[11px] font-bold tracking-wide uppercase"
                      fill={STROKE[tone]}
                    >
                      {arrow.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          {nodes.map((n) => (
            <FlowNode
              key={n.id}
              shape={n.shape}
              tone={n.tone ?? "default"}
              box={n.box}
            >
              {n.children}
            </FlowNode>
          ))}
        </div>
      </div>
      {arrows.length > 0 && (
        <ul className="sr-only">
          {arrows.map((a, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: arrows have no id and never reorder
            <li key={i}>
              From “{a.a.children}” {a.label ? `(${a.label}) ` : ""}to “
              {a.b.children}”
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}

const STROKE: Record<Tone, string> = {
  default: "var(--color-fd-muted-foreground)",
  primary: "var(--color-fd-primary)",
  muted:
    "color-mix(in oklab, var(--color-fd-muted-foreground) 55%, transparent)",
};

const int = (v: unknown) => Math.max(1, Math.round(Number(v)) || 1);

interface NodeProps {
  id: string;
  col: number | string;
  row: number | string;
  /** box (default), diamond, pill or circle. */
  shape?: Shape;
  /** How many columns a box, diamond or pill covers. */
  span?: number | string;
  tone?: Tone;
  children?: ReactNode;
}
interface ArrowProps {
  /** Node id, optionally with a side: "win" or "win:left". */
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  dotted?: boolean;
  thick?: boolean;
  /** Where the arrowheads go: end (default), start, both or none. */
  head?: Head;
  tone?: Tone;
}

/** A shape in a <Flowchart>. Rendered by its flowchart. */
export function Node(_: NodeProps) {
  return null;
}
/** A line between two nodes of a <Flowchart>. Rendered by its flowchart. */
export function Arrow(_: ArrowProps) {
  return null;
}

const NODE_TONE: Record<Tone, string> = {
  default: "border-fd-muted-foreground/40 bg-fd-background",
  primary:
    "border-fd-primary bg-[color-mix(in_oklab,var(--color-fd-primary)_14%,var(--color-fd-background))] font-semibold",
  muted:
    "border-dashed border-fd-muted-foreground/40 bg-fd-card text-fd-muted-foreground",
};
const DIAMOND_TONE: Record<
  Tone,
  { fill: string; stroke: string; dash?: string }
> = {
  default: {
    fill: "var(--color-fd-background)",
    stroke:
      "color-mix(in oklab, var(--color-fd-muted-foreground) 40%, transparent)",
  },
  primary: {
    fill: "color-mix(in oklab, var(--color-fd-primary) 14%, var(--color-fd-background))",
    stroke: "var(--color-fd-primary)",
  },
  muted: {
    fill: "var(--color-fd-card)",
    stroke:
      "color-mix(in oklab, var(--color-fd-muted-foreground) 40%, transparent)",
    dash: "5 4",
  },
};

function FlowNode({
  shape,
  tone,
  box,
  children,
}: {
  shape: Shape;
  tone: Tone;
  box: NodeBox;
  children: ReactNode;
}) {
  const place = {
    left: box.x - box.w / 2,
    top: box.y - box.h / 2,
    width: box.w,
    height: box.h,
  };
  const text = "text-center text-[13px] leading-[1.25] [&_p]:m-0";
  if (shape === "diamond") {
    const t = DIAMOND_TONE[tone];
    return (
      <div className="absolute flex items-center justify-center" style={place}>
        <svg
          aria-hidden
          className="absolute inset-0"
          width={box.w}
          height={box.h}
          viewBox={`0 0 ${box.w} ${box.h}`}
        >
          <polygon
            points={`${box.w / 2},1 ${box.w - 1},${box.h / 2} ${box.w / 2},${box.h - 1} 1,${box.h / 2}`}
            fill={t.fill}
            stroke={t.stroke}
            strokeWidth="1.5"
            strokeDasharray={t.dash}
            strokeLinejoin="round"
          />
        </svg>
        <div
          className={`relative font-medium ${tone === "muted" ? "text-fd-muted-foreground" : ""} ${tone === "primary" ? "font-semibold" : ""} ${text}`}
          style={{ maxWidth: box.w * 0.62 }}
        >
          {children}
        </div>
      </div>
    );
  }
  const radius = shape === "box" ? "rounded-lg" : "rounded-full";
  return (
    <div
      className={`absolute flex items-center justify-center border-[1.5px] px-3 shadow-sm ${radius} ${NODE_TONE[tone]} ${text}`}
      style={place}
    >
      {children}
    </div>
  );
}
