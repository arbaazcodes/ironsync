"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { trainingExercise } from "@/lib/program/exercises";
import { reviewedExerciseDemo, type ExerciseDemo } from "@/lib/trainer/exercise-demos";

/** Only reviewed, exact-exercise clips are eligible; photos remain the fallback. */
export function ExerciseMedia({
  exerciseId,
  compact = false,
  playing,
}: {
  exerciseId: string;
  playing?: boolean;
  compact?: boolean;
}) {
  const exercise = trainingExercise(exerciseId);
  const [selection, setSelection] = useState({ id: exerciseId, position: 0 });
  const [failed, setFailed] = useState<string[]>([]);
  const markFailed = (src: string) => setFailed(previous => previous.includes(src) ? previous : [...previous, src]);
  const position = selection.id === exerciseId ? selection.position : 0;
  const source = exercise?.images[position];
  const hasSecond = exercise && exercise.images[0] !== exercise.images[1];
  const demo = reviewedExerciseDemo(exerciseId);
  if (demo && !failed.includes(demo.src)) return <ExerciseVideo key={demo.src} demo={demo} name={exercise?.name || "Exercise"} playing={playing} onError={() => markFailed(demo.src)} />;
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-white">
      {source && !failed.includes(source) ? (
        <div className="exercise-media-frame relative aspect-square w-full">
          {[...new Set(compact ? exercise!.images.slice(0, 1) : exercise!.images)].map((image, i) => <Image
            key={image}
            src={image}
            fill
            sizes={compact ? "240px" : "(min-width:1024px) 480px, 90vw"}
            alt={i === position ? `${exercise?.name}, reference position ${position + 1}` : ""}
            aria-hidden={i !== position}
            loading={compact ? "lazy" : "eager"}
            onError={() => markFailed(image)}
            className={`exercise-image object-contain ${i === position ? "opacity-100" : "opacity-0"}`}
          />)}
        </div>
      ) : (
        <div className="exercise-media-frame flex aspect-square flex-col items-center justify-center gap-3 p-6 text-center text-sm text-neutral-600">
          <ImageOff size={28} />
          <p>Image unavailable. Open the step-by-step guide.</p>
        </div>
      )}
      {!compact && hasSecond && (
        <div className="grid grid-cols-2 gap-1 border-t border-neutral-200 bg-neutral-100 p-1">
          {[0, 1].map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={position === i}
              onClick={() => setSelection({ id: exerciseId, position: i })}
              className={`min-h-11 rounded-lg text-xs font-bold ${position === i ? "bg-primary text-background" : "text-primary-muted"}`}
            >
              Position {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function ExerciseVideo({ demo, name, playing, onError }: { demo: ExerciseDemo; name: string; playing?: boolean; onError: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (playing === false) element.pause();
    if (playing === true && document.visibilityState === "visible" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) void element.play().catch(() => {});
    const visibility = () => { if (document.visibilityState !== "visible") element.pause(); };
    document.addEventListener("visibilitychange", visibility);
    return () => { element.pause(); document.removeEventListener("visibilitychange", visibility); };
  }, [playing]);
  return <figure className="overflow-hidden rounded-2xl border border-border bg-surface"><video ref={video} className="aspect-square w-full object-contain" aria-label={`${name} movement demonstration`} src={demo.src} poster={demo.poster} controls playsInline muted loop preload="none" onError={onError} /><figcaption className="px-3 py-2 text-[11px] text-primary-muted">AI-generated movement reference · Follow the written form cues.</figcaption></figure>;
}
