import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export const inr = (n: number) =>
  `₹${Math.round(n).toLocaleString("en-IN")}`;

export const num = (n: number) => Math.round(n).toLocaleString("en-IN");

type Variant = "primary" | "agent" | "quiet" | "ghost";

const styles: Record<Variant, string> = {
  primary: "bg-ink text-paper hover:bg-ink/85",
  agent: "bg-turmeric text-ink hover:brightness-95",
  quiet: "bg-paper text-ink border border-line hover:border-ink/40",
  ghost: "text-ink hover:bg-ink/5",
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:opacity-45 disabled:cursor-not-allowed";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={`${base} ${styles[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${base} ${styles[variant]} ${className}`} {...props} />;
}

export function Stat({
  label,
  value,
  hint,
  tone = "ink",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "ink" | "leaf" | "turmeric";
}) {
  const color = tone === "leaf" ? "text-leaf" : tone === "turmeric" ? "text-[#9a6a06]" : "text-ink";
  return (
    <div className="min-w-0">
      <div className="text-[13px] text-slate">{label}</div>
      <div className={`font-display text-[28px] leading-tight font-bold ${color}`}>{value}</div>
      {hint && <div className="text-[13px] text-slate">{hint}</div>}
    </div>
  );
}

export function Panel({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`rounded-2xl border border-line bg-paper ${className}`} {...props} />;
}

export function Chip({ children, tone = "steel" }: { children: ReactNode; tone?: "steel" | "turmeric" | "leaf" | "chilli" }) {
  const t = {
    steel: "bg-steel text-ink",
    turmeric: "bg-turmeric-soft text-[#7a5205]",
    leaf: "bg-leaf-soft text-leaf",
    chilli: "bg-[#f6dcd5] text-chilli",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12.5px] font-medium ${t}`}>{children}</span>;
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight ${className}`}>
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
        <circle cx="11" cy="11" r="9.5" fill="none" stroke="var(--turmeric)" strokeWidth="2" strokeDasharray="3 3" />
        <circle cx="11" cy="11" r="3.5" fill="var(--ink)" />
      </svg>
      Hattira
    </span>
  );
}
