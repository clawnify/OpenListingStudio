// Small shared primitives on the Clawnify app design system: cards with an
// inset ring, one ink action per screen, chips for facts, badges for signals.

import { useRef, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-surface shadow-edge rounded-md ${className}`}>{children}</div>;
}

export function Zone({ children, className = "", first = false }: { children: ReactNode; className?: string; first?: boolean }) {
  return <div className={`p-5 ${first ? "" : "border-t border-border"} ${className}`}>{children}</div>;
}

/** A card's title (heading-2): sentence case, its count riding beside it. */
export function CardTitle({ children }: { children: ReactNode }) {
  return <h2 className="card-title mb-3">{children}</h2>;
}

/** A dialog's title (heading-3). */
export function DialogTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-4 text-[0.9375rem] font-semibold">{children}</h2>;
}

/** A group title inside a form or a dialog (label): 13px, muted, sentence case. */
export function SectionLabel({ children }: { children: ReactNode }) {
  return <div className="section-label mb-2">{children}</div>;
}

/** Enumerable fact: quiet gray, 4px corners, 20px tall. */
export function Chip({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex h-5 items-center gap-1 rounded-xs bg-sunken px-2 text-[0.8125rem] leading-5 text-muted ${className}`}>
      {children}
    </span>
  );
}

const BADGE_TONES: Record<string, string> = {
  success: "bg-success-tint text-success",
  warning: "bg-warning-tint text-warning",
  danger: "bg-danger-tint text-danger",
  info: "bg-info-tint text-info",
  neutral: "bg-sunken text-muted",
};

/** A signal: tint fill, same-hue text at medium weight, no border. */
export function Badge({ tone = "neutral", children }: { tone?: keyof typeof BADGE_TONES; children: ReactNode }) {
  return (
    <span className={`inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-full px-2 text-[0.8125rem] font-medium leading-5 ${BADGE_TONES[tone]}`}>
      {children}
    </span>
  );
}

export function statusBadge(status: string) {
  const tone =
    status === "done" || status === "ready" || status === "exported"
      ? "success"
      : status === "failed"
        ? "danger"
        : status === "generating" || status === "rendering"
          ? "info"
          : "neutral";
  return <Badge tone={tone as keyof typeof BADGE_TONES}>{status}</Badge>;
}

/**
 * The visible twin of an icon-only control's aria-label, drawn in a portal so
 * a scrolling container never clips it, and shown on keyboard focus too.
 */
export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const show = () => {
    const rect = ref.current?.getBoundingClientRect();
    if (rect) setAt({ x: rect.left + rect.width / 2, y: rect.top });
  };
  const hide = () => setAt(null);
  return (
    <span ref={ref} className="inline-flex" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {at
        ? createPortal(
            <span
              role="tooltip"
              className="pointer-events-none fixed z-[60] -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-sm bg-surface px-2 py-1 text-xs text-foreground shadow-float"
              style={{ left: at.x, top: at.y - 6 }}
            >
              {label}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}

// 28px, 8px corners, never a pill. The tighter left padding is an optical
// fix for a leading icon, so it applies only when there is one.
const buttonBase =
  "inline-flex h-7 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-sm px-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

/** The one ink action per screen. */
export const primaryButtonClass = `${buttonBase} bg-primary text-on-primary shadow-solid hover:bg-primary-hover has-[>svg:first-child]:pl-1.5`;
/** White with a raised shadow ring instead of a border. */
export const secondaryButtonClass = `${buttonBase} bg-surface text-foreground shadow-raised hover:bg-sunken has-[>svg:first-child]:pl-1.5`;
/** Cancel, row actions, toolbar view state. */
export const ghostButtonClass = `${buttonBase} text-muted hover:bg-sunken hover:text-foreground`;
/** A square icon-only control; pair it with a Tooltip and an aria-label. */
export const iconButtonClass =
  "inline-flex size-7 shrink-0 items-center justify-center rounded-sm text-muted transition-colors hover:bg-sunken hover:text-foreground";

export function PrimaryButton({ busy, children, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button {...rest} disabled={rest.disabled || busy} className={`${primaryButtonClass} ${className}`}>
      {busy && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  );
}

export function SecondaryButton({ busy, children, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean }) {
  return (
    <button {...rest} disabled={rest.disabled || busy} className={`${secondaryButtonClass} ${className}`}>
      {busy && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  );
}

export function GhostButton({ children, className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} className={`${ghostButtonClass} ${className}`}>
      {children}
    </button>
  );
}

export function Field({ label, children, meta }: { label: string; children: ReactNode; meta?: ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label className="section-label">{label}</label>
        {meta && <span className="h-4 text-xs tabular-nums text-muted">{meta}</span>}
      </div>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

// Fields: 32px, white with an inset ring; focus thickens it to ink with a
// halo, so nothing shifts by a pixel.
const field =
  "w-full rounded-sm bg-surface text-[0.9375rem] text-foreground shadow-edge transition-shadow placeholder:text-faint focus:shadow-[inset_0_0_0_1px_var(--ring),0_0_0_3px_var(--ring-halo)] focus:outline-none disabled:opacity-50";

/** A select that sets a field's value: the input's shape. */
export const selectClass = `h-8 px-2.5 ${field}`;
/** A select that changes what the page shows: the raised button shape, hugging its value. */
export const viewSelectClass =
  "h-7 rounded-sm bg-surface pl-2.5 pr-1.5 text-sm font-medium text-foreground shadow-raised transition-colors hover:bg-sunken focus:outline-none focus-visible:shadow-[inset_0_0_0_1px_var(--ring),0_0_0_3px_var(--ring-halo)]";

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`h-8 px-3 ${field} ${props.className || ""}`} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`px-3 py-2 ${field} ${props.className || ""}`} />;
}

/** One line of explanation and the way forward, never inside a frame of its own. */
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="py-14 text-center">
      <p className="mx-auto max-w-md text-sm text-muted">{children}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/** Loading is the shape of the answer: bars where the content will be. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <span aria-hidden="true" className={`skeleton block rounded-full ${className}`} />;
}

/** A page's own skeleton while its record loads: the toolbar's line, then rows. */
export function PageSkeleton() {
  return (
    <div aria-busy="true">
      <div className="flex h-10 items-center border-b border-border px-4">
        <Skeleton className="h-2.5 w-40" />
      </div>
      <div className="space-y-3 p-6">
        <Skeleton className="h-3 w-56" />
        <Skeleton className="h-3 w-96" />
        <Skeleton className="h-3 w-72" />
      </div>
    </div>
  );
}

export function PreviewBanner() {
  return (
    <div className="mb-4 rounded-md bg-warning-tint px-4 py-2.5 text-[0.8125rem] text-warning">
      <span className="font-semibold">Just a preview.</span> This is sample data so you can see how the studio works — add your
      first brand kit and product to start.
    </div>
  );
}

/** Counter meta for a char-limited field: “142 / 200”. Turns red past the cap. */
export function counter(len: number, max: number, unit = "") {
  return <span className={len > max ? "text-danger font-semibold" : ""}>{len} / {max}{unit}</span>;
}
