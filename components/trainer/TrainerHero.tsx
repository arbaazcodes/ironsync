import Image from "next/image";
export function TrainerHero({
  eyebrow,
  title,
}: {
  eyebrow: string;
  title: React.ReactNode;
}) {
  return (
    <div className="relative isolate h-56 overflow-hidden rounded-[28px] bg-ink text-on-ink">
      <Image
        src="/trainer/coach-hero.png"
        alt=""
        fill
        priority
        sizes="(min-width:1024px) 600px, 100vw"
        className="object-cover object-[right_20%] opacity-70 grayscale"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[var(--ink)] via-[rgba(20,17,15,0.8)] to-transparent" />
      <div className="relative z-10 flex h-full max-w-[68%] flex-col justify-center px-6">
        <p className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-brand">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
          {eyebrow}
        </p>
        <p className="font-display text-[44px] font-bold leading-[1.05] tracking-tight">
          {title}
        </p>
        <span className="mt-4 h-1 w-10 rounded-full bg-brand" aria-hidden="true" />
      </div>
    </div>
  );
}
