/**
 * Where an aggregator order's money goes, from a published worked example
 * (Restaurant Daily, May 2026). One bar, parts of a whole.
 */
const PARTS = [
  { label: "Restaurant keeps", pct: 53.5, color: "var(--leaf)", ink: "#fff" },
  { label: "Commission", pct: 19.0, color: "#8a5a1a", ink: "#fff" },
  { label: "Discounts it funds", pct: 17.5, color: "#c98510", ink: "var(--ink)" },
  { label: "In-app ads", pct: 4.4, color: "#9aa4ae", ink: "var(--ink)" },
  { label: "Packaging", pct: 4.0, color: "#b9c1c8", ink: "var(--ink)" },
  { label: "Payment fee", pct: 1.7, color: "#d5dbe0", ink: "var(--ink)" },
];

export function TakeRate() {
  return (
    <figure>
      <div className="flex h-14 w-full overflow-hidden rounded-xl" role="img" aria-label="Of ₹100 in menu price, the restaurant keeps about ₹53.5">
        {PARTS.map((p) => (
          <div key={p.label} style={{ width: `${p.pct}%`, background: p.color, color: p.ink }}
            className="flex items-center justify-center border-r-2 border-paper text-[13px] font-bold last:border-r-0" title={`${p.label}: ${p.pct}%`}>
            {p.pct >= 9 ? `₹${p.pct}` : ""}
          </div>
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[14px] sm:grid-cols-3">
        {PARTS.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: p.color }} aria-hidden />
            <span>{p.label}</span>
            <span className="ml-auto tabular-nums text-slate">₹{p.pct}</span>
          </li>
        ))}
      </ul>
      <figcaption className="mt-3 text-[13px] text-slate">
        Out of every ₹100 of menu price on a promoted aggregator order. Worked example from{" "}
        <a className="underline underline-offset-2" href="https://restaurantdaily.vercel.app/blog/discount-cost-analysis-swiggy-zomato-india">
          Restaurant Daily
        </a>
        ; real splits vary by restaurant.
      </figcaption>
    </figure>
  );
}
