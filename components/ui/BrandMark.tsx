/** IronSync wordmark: a red plate glyph with system type. */
export function BrandMark({ className = "", tone = "default" }: { className?: string; tone?: "default" | "ink" }) {
  return (
    <span className={"inline-flex items-center gap-2 " + className}>
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="var(--brand)" />
        <path
          d="M8 12.5v7M11.5 10v12M20.5 10v12M24 12.5v7M11.5 16h9"
          stroke="var(--on-brand)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={
          "font-display text-[20px] font-bold leading-none tracking-tight " +
          (tone === "ink" ? "text-on-ink" : "text-primary")
        }
      >
        IronSync
      </span>
    </span>
  );
}
