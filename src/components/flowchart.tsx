import { ArrowDown, CornerDownRight, Undo2 } from "lucide-react";
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";

/**
 * A flowchart drawn as numbered steps, top to bottom. Questions (<Ask>) branch to the side;
 * the answer without an outcome carries on down. Steps can jump to another step by id, which
 * is how loops are drawn.
 *
 *   <Flowchart id="standard" title="Standard deck">
 *     <Ask id="check" yes="Play it">Is your hand already a winner?</Ask>
 *     <Ask yes="Keep that draw" yesTo="discard">Does a draw score 12 or more?</Ask>
 *     <Do>Keep your 3 highest cards</Do>
 *     <Do id="discard" to="check">Discard the rest</Do>
 *   </Flowchart>
 *
 * Outcomes can also be written as children when they need formatting or cards:
 *
 *   <Ask>
 *   Does a draw score 12 or more?
 *
 *   <Yes to="discard">Keep that draw: **outs × cards discarded**</Yes>
 *   </Ask>
 *
 * Every step gets an anchor (#<flowchart id>-<number>), so jumps are links that highlight
 * their target.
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
  const steps = Children.toArray(children).filter(
    (c): c is ReactElement<StepProps> =>
      isValidElement(c) && (c.type === Ask || c.type === Do),
  );
  const number = new Map<string, number>();
  steps.forEach((s, i) => {
    if (s.props.id) number.set(s.props.id, i + 1);
  });
  const anchor = (n: number) => `${id}-${n}`;
  const jump = (from: number, to: string | undefined) => {
    const n = to ? number.get(to) : undefined;
    return n ? (
      <JumpLink href={`#${anchor(n)}`} back={n <= from} n={n} />
    ) : null;
  };

  return (
    <figure className="not-prose my-6 rounded-xl border bg-fd-card p-4 sm:p-5">
      {title && (
        <figcaption className="mb-4 text-sm font-semibold">{title}</figcaption>
      )}
      <ol className="flex flex-col">
        {steps.map((step, i) => {
          const n = i + 1;
          const last = i === steps.length - 1;
          const isAsk = step.type === Ask;
          const p = step.props as AskProps & DoProps;
          const { body, yes, no } = isAsk
            ? splitOutcomes(p)
            : { body: p.children, yes: undefined, no: undefined };
          // An <Ask> carries on down through the answer that has no outcome of its own.
          const goesOn = isAsk ? (!yes ? "Yes" : !no ? "No" : null) : null;
          const continues = isAsk ? goesOn !== null : !p.to;
          const branch =
            goesOn === "Yes"
              ? no && { label: "No", ...no }
              : yes && { label: "Yes", ...yes };
          const second =
            goesOn === null && no ? { label: "No", ...no } : undefined;

          return (
            <li
              key={n}
              id={anchor(n)}
              className="group relative grid scroll-mt-24 grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 pb-5 last:pb-0 sm:grid-cols-[1.75rem_minmax(0,1fr)_minmax(0,1fr)]"
            >
              {continues && !last && (
                <span
                  aria-hidden
                  className="absolute top-7 bottom-0 left-[0.875rem] w-px -translate-x-1/2 bg-fd-muted-foreground/30"
                />
              )}
              <span className="relative flex size-7 items-center justify-center rounded-full border bg-fd-background text-xs font-semibold tabular-nums">
                {n}
              </span>
              <div className="min-w-0">
                <div
                  className={
                    isAsk
                      ? "rounded-lg border border-l-4 border-l-fd-primary bg-fd-background px-3 py-2 font-medium group-target:ring-2 group-target:ring-fd-primary/50 [&_p]:m-0"
                      : "rounded-lg bg-fd-secondary px-3 py-2 group-target:ring-2 group-target:ring-fd-primary/50 [&_p]:m-0"
                  }
                >
                  {body}
                </div>
                {goesOn && !last && (
                  <GoesOn className="hidden sm:flex">{goesOn}</GoesOn>
                )}
                {!isAsk && jump(n, p.to)}
              </div>
              {(branch || second) && (
                <div className="col-start-2 mt-2 flex flex-col gap-2 sm:col-start-3 sm:mt-0">
                  {[branch, second].map(
                    (b) =>
                      b && (
                        <Branch key={b.label} label={b.label}>
                          <div
                            className={
                              b.to
                                ? "rounded-lg border bg-fd-background px-3 py-2 [&_p]:m-0"
                                : "rounded-lg border border-fd-primary/40 bg-fd-primary/10 px-3 py-2 font-medium [&_p]:m-0"
                            }
                          >
                            {b.content}
                          </div>
                          {jump(n, b.to)}
                        </Branch>
                      ),
                  )}
                </div>
              )}
              {/* On phones the branch sits below the question, so "carry on down" goes after it. */}
              {goesOn && !last && (
                <GoesOn className="col-start-2 flex sm:hidden">{goesOn}</GoesOn>
              )}
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

interface StepProps {
  id?: string;
  children?: ReactNode;
}
interface AskProps extends StepProps {
  /** Short outcome for "yes", e.g. yes="Play it". */
  yes?: string;
  /** Short outcome for "no". */
  no?: string;
  /** Step id to go to after the "yes" outcome. */
  yesTo?: string;
  /** Step id to go to after the "no" outcome. */
  noTo?: string;
}
interface DoProps extends StepProps {
  /** Step id to go to next instead of the step below (draws a loop). */
  to?: string;
}
interface OutcomeProps {
  to?: string;
  children?: ReactNode;
}

/** A question. Rendered by its <Flowchart>. */
export function Ask(_: AskProps) {
  return null;
}
/** An action. Rendered by its <Flowchart>. */
export function Do(_: DoProps) {
  return null;
}
/** The outcome of answering yes to an <Ask>. */
export function Yes(_: OutcomeProps) {
  return null;
}
/** The outcome of answering no to an <Ask>. */
export function No(_: OutcomeProps) {
  return null;
}

interface Outcome {
  content?: ReactNode;
  to?: string;
}

/** Pulls <Yes>/<No> out of an <Ask>'s children (also from inside paragraphs) and merges the props. */
function splitOutcomes(p: AskProps) {
  const found: { yes?: Outcome; no?: Outcome } = {};
  const strip = (nodes: ReactNode): ReactNode =>
    Children.map(nodes, (child) => {
      if (!isValidElement<{ children?: ReactNode } & OutcomeProps>(child))
        return child;
      if (child.type === Yes || child.type === No) {
        found[child.type === Yes ? "yes" : "no"] = {
          content: child.props.children,
          to: child.props.to,
        };
        return null;
      }
      return child.props.children === undefined
        ? child
        : cloneElement(child, undefined, strip(child.props.children));
    });
  const body = strip(p.children);
  const outcome = (
    text: string | undefined,
    to: string | undefined,
    child: Outcome | undefined,
  ): Outcome | undefined =>
    child ?? (text || to ? { content: text, to } : undefined);
  return {
    body,
    yes: outcome(p.yes, p.yesTo, found.yes),
    no: outcome(p.no, p.noTo, found.no),
  };
}

/** The answer that carries on to the next step. */
function GoesOn({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`${className} mt-1.5 items-center gap-1 text-[11px] font-bold tracking-wide text-fd-muted-foreground uppercase`}
    >
      <ArrowDown className="size-3" aria-hidden />
      {children}
    </span>
  );
}

function Branch({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <CornerDownRight
        className="mt-2.5 size-4 shrink-0 text-fd-muted-foreground sm:hidden"
        aria-hidden
      />
      <span
        aria-hidden
        className="mt-[1.1rem] hidden h-px w-4 shrink-0 bg-fd-border sm:block"
      />
      <span className="mt-2 w-7 shrink-0 text-[11px] font-bold tracking-wide text-fd-muted-foreground uppercase">
        {label}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

function JumpLink({
  href,
  back,
  n,
}: {
  href: string;
  back: boolean;
  n: number;
}) {
  return (
    <a
      href={href}
      className="mt-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs text-fd-muted-foreground no-underline transition-colors hover:text-fd-foreground"
    >
      {back ? (
        <Undo2 className="size-3" aria-hidden />
      ) : (
        <ArrowDown className="size-3" aria-hidden />
      )}
      {back ? "Back to" : "Go to"} {n}
    </a>
  );
}
