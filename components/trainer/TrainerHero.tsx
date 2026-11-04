import Image from "next/image";
export function TrainerHero({
  eyebrow,
  title,
}: {
  eyebrow: string;
  title: React.ReactNode;
}) {
  return (
    <div className="relative isolate h-56 overflow-hidden rounded-3xl bg-[#111113] text-white">
      <Image
        src="/trainer/coach-hero.png"
        alt="IronSync training companion"
        fill
        priority
        sizes="(min-width:1024px) 600px, 100vw"
        className="object-cover object-center grayscale"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#111113] via-[#111113]/85 to-transparent" />
      <div className="relative z-10 flex h-full max-w-[66%] flex-col justify-center px-6">
        <p className="mb-4 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em] text-[#ff6376]">
          <span className="h-1.5 w-1.5 bg-[#e11d35]" />
          {eyebrow}
        </p>
        <p className="text-3xl font-extrabold leading-[1.08] tracking-tight">
          {title}
        </p>
        <span className="mt-5 h-1 w-8 rounded-full bg-[#e11d35]" />
      </div>
    </div>
  );
}
