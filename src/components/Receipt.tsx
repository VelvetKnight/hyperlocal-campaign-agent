import type { ReactNode } from "react";

export interface ReceiptLine {
  label: string;
  value: ReactNode;
  note?: string;
  tone?: "leaf" | "ink";
}

/**
 * Results printed like a thermal bill from the restaurant's own billing counter:
 * the format an owner already reads every night.
 */
export function Receipt({
  title,
  subtitle,
  lines,
  total,
  footer,
  className = "",
}: {
  title: string;
  subtitle?: string;
  lines: ReceiptLine[];
  total?: ReceiptLine;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <div className="rounded-t-md bg-[#fffdf7] px-6 pb-6 pt-6 font-mono text-[13.5px] text-ink shadow-[0_10px_24px_-16px_rgba(22,32,42,0.6)]">
        <div className="text-center">
          <div className="font-display text-[19px] font-extrabold tracking-tight">{title}</div>
          {subtitle && <div className="mt-1 text-[12px] text-slate">{subtitle}</div>}
        </div>
        <div className="my-4 border-t border-dashed border-ink/30" />
        <dl className="space-y-2.5">
          {lines.map((l) => (
            <div key={l.label}>
              <div className="flex items-baseline justify-between gap-4">
                <dt>{l.label}</dt>
                <dd className={`tabular-nums ${l.tone === "leaf" ? "font-bold text-leaf" : ""}`}>{l.value}</dd>
              </div>
              {l.note && <div className="text-[11.5px] text-slate">{l.note}</div>}
            </div>
          ))}
        </dl>
        {total && (
          <>
            <div className="my-4 border-t border-dashed border-ink/30" />
            <div className="flex items-baseline justify-between gap-4 text-[15px] font-bold">
              <span>{total.label}</span>
              <span className={`tabular-nums ${total.tone === "leaf" ? "text-leaf" : ""}`}>{total.value}</span>
            </div>
            {total.note && <div className="mt-1 text-[11.5px] text-slate">{total.note}</div>}
          </>
        )}
        {footer && (
          <>
            <div className="my-4 border-t border-dashed border-ink/30" />
            <div className="text-center text-[12px] leading-relaxed text-slate">{footer}</div>
          </>
        )}
      </div>
      {/* torn edge */}
      <svg viewBox="0 0 200 8" preserveAspectRatio="none" className="block h-2.5 w-full" aria-hidden>
        <path d="M0 0 H200 V2 L195 8 L190 2 L185 8 L180 2 L175 8 L170 2 L165 8 L160 2 L155 8 L150 2 L145 8 L140 2 L135 8 L130 2 L125 8 L120 2 L115 8 L110 2 L105 8 L100 2 L95 8 L90 2 L85 8 L80 2 L75 8 L70 2 L65 8 L60 2 L55 8 L50 2 L45 8 L40 2 L35 8 L30 2 L25 8 L20 2 L15 8 L10 2 L5 8 L0 2 Z" fill="#fffdf7" />
      </svg>
    </div>
  );
}
