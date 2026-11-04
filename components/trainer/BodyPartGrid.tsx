import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BODY_PARTS, ROUTINES } from "@/lib/trainer/routine-catalog";

export function BodyPartGrid({ compact = false }: { compact?: boolean }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
    {BODY_PARTS.map(part => <Link key={part.id} href={`/dashboard/explore/${part.id}`}
      className="group overflow-hidden rounded-[20px] border border-border bg-surface hover:border-accent">
      <div className={`relative overflow-hidden bg-white ${compact ? "h-24" : "h-36"}`}>
        <Image src={`/training/${part.image}/${part.image === "Plank" ? 1 : 0}.jpg`} fill
          sizes="(max-width:640px) 45vw, 240px" alt="" className="exercise-image object-contain" />
        <span className="absolute right-2 top-2 rounded-full bg-white p-1.5 text-black"><ArrowUpRight size={15} /></span>
      </div>
      <div className="p-3"><h3 className="font-bold">{part.name}</h3>
        <p className="mt-1 text-[11px] text-primary-muted">{ROUTINES.filter(r => r.focus === part.id).length} guided workouts</p>
        {!compact && <p className="mt-2 text-[10px] leading-relaxed text-primary-muted">{part.subtitle}</p>}
      </div>
    </Link>)}
  </div>;
}
