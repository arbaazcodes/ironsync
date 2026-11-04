/** Reproducible public-domain catalog import. Images are copied without modification. */
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";
const commit = "f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5";
const base = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/${commit}`;
const root = process.cwd();
const sourceFile = path.join(root, "build/catalog/source.json");
await mkdir(path.dirname(sourceFile), { recursive: true });
async function get(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw Error(`${response.status}: ${url}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
    }
  }
}
let raw;
try {
  raw = await readFile(sourceFile);
} catch {
  raw = await get(`${base}/dist/exercises.json`);
  await writeFile(sourceFile, raw);
}
const source = JSON.parse(raw);
const curated = await readFile(
  path.join(root, "lib/program/exercises.ts"),
  "utf8",
);
const known = new Set(
  [...curated.matchAll(/sourceId:\s*"([^"]+)"/g)].map((m) => m[1]),
);
const groups = {
  abdominals: "Core",
  abductors: "Legs",
  adductors: "Legs",
  biceps: "Arms",
  calves: "Legs",
  chest: "Chest",
  forearms: "Arms",
  glutes: "Glutes",
  hamstrings: "Legs",
  lats: "Back",
  "lower back": "Back",
  "middle back": "Back",
  neck: "Neck",
  quadriceps: "Legs",
  shoulders: "Shoulders",
  traps: "Back",
  triceps: "Arms",
};
const equipmentMap = {
  bands: "bands",
  barbell: "barbell",
  cable: "cable",
  dumbbell: "dumbbells",
  "e-z curl bar": "ez_bar",
  "exercise ball": "exercise_ball",
  "foam roll": "foam_roller",
  kettlebells: "kettlebell",
  machine: "machine",
  "medicine ball": "medicine_ball",
  other: "other",
};
const generated = [];
const excluded = [];
const photos = new Set();
for (const e of source) {
  if (
    !e.id ||
    !e.name ||
    !Array.isArray(e.instructions) ||
    !e.instructions.length ||
    !e.images?.length ||
    !groups[e.primaryMuscles?.[0]]
  ) {
    excluded.push({
      id: e.id,
      reason: !e.instructions?.length
        ? "Missing instructions"
        : !e.images?.length
          ? "Missing exact exercise images"
          : "Incomplete metadata",
    });
    continue;
  }
  for (const image of e.images) {
    if (!/^[\w .()'-]+\/[01]\.jpg$/.test(image))
      throw Error(`Unexpected image path: ${image}`);
    photos.add(image);
  }
  if (known.has(e.id)) continue;
  const muscle = groups[e.primaryMuscles[0]];
  const equipment =
    e.equipment === "body only" || e.id === "Bodyweight_Walking_Lunge"
      ? []
      : [equipmentMap[e.equipment] || "other"];
  if (
    /bench|incline dumbbell|decline dumbbell/i.test(
      e.name + " " + e.instructions.join(" "),
    ) &&
    !equipment.includes("machine")
  )
    equipment.push("bench");
  if (/pull.?up|chin.?up|hanging|muscle.?up/i.test(e.name) && !equipment.length)
    equipment.push("pullup_bar");
  const timed =
    ["cardio", "stretching"].includes(e.category) ||
    /plank|isometric|hold\b/i.test(e.name);
  generated.push({
    id: `library-${e.id
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}`,
    name: e.name,
    muscle,
    primaryMuscles: e.primaryMuscles,
    secondaryMuscles: e.secondaryMuscles,
    equipment: [...new Set(equipment)],
    equipmentNote:
      "Check the setup instructions for supports and attachments. Equipment tags summarize the source record.",
    pattern:
      muscle === "Chest"
        ? "push"
        : muscle === "Back"
          ? "pull"
          : muscle === "Shoulders"
            ? "shoulders"
            : muscle === "Arms"
              ? "arms"
              : muscle === "Core" || muscle === "Neck"
                ? "core"
                : muscle === "Glutes" || e.primaryMuscles.includes("hamstrings")
                  ? "hinge"
                  : "squat",
    level: e.level === "expert" ? "advanced" : e.level,
    measure: timed ? "seconds" : "reps",
    category: e.category,
    images: [
      `/training/${e.images[0]}`,
      `/training/${e.images[1] || e.images[0]}`,
    ],
    steps: e.instructions,
    cue: "Choose a load and range you can control. Read the complete setup before starting.",
    sourceId: e.id,
  });
}
if (new Set(generated.map((e) => e.id)).size !== generated.length)
  throw Error("Duplicate catalog IDs");
let completed = 0;
const routineCode = await readFile(
  path.join(root, "lib/trainer/routines.ts"),
  "utf8",
);
const availableSources = new Set(
  source.filter((e) => !excluded.some((x) => x.id === e.id)).map((e) => e.id),
);
for (const block of routineCode.matchAll(/sources:\s*\[([\s\S]*?)\]/g)) {
  for (const id of block[1].matchAll(/"([^"]+)"/g))
    if (!availableSources.has(id[1]))
      throw Error(`Routine references an unavailable exercise: ${id[1]}`);
}
let downloaded = 0;
const queue = [...photos];
async function worker() {
  while (queue.length) {
    const item = queue.pop();
    const destination = path.join(root, "public/training", item);
    let exists = false;
    try {
      exists = (await stat(destination)).size > 500;
    } catch {}
    if (!exists) {
      const bytes = await get(
        `${base}/exercises/${item.split("/").map(encodeURIComponent).join("/")}`,
      );
      if (bytes[0] !== 0xff || bytes[1] !== 0xd8)
        throw Error(`Invalid JPEG: ${item}`);
      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, bytes);
      downloaded++;
    }
    completed++;
    if (completed % 200 === 0)
      console.log(`${completed}/${photos.size} images ready`);
  }
}
await Promise.all(Array.from({ length: 12 }, worker));
await writeFile(
  path.join(root, "lib/program/exercise-catalog.json"),
  JSON.stringify(generated),
);
await writeFile(
  path.join(root, "lib/program/curated-exercise-metadata.json"),
  JSON.stringify(
    Object.fromEntries(
      source
        .filter((e) => known.has(e.id))
        .map((e) => [
          e.id,
          {
            primaryMuscles: e.primaryMuscles,
            secondaryMuscles: e.secondaryMuscles,
            category: e.category,
          },
        ]),
    ),
  ),
);
await writeFile(
  path.join(root, "public/training/catalog-provenance.json"),
  JSON.stringify(
    {
      source: "https://github.com/yuhonas/free-exercise-db",
      commit,
      license: "Unlicense",
      importedAt: new Date().toISOString(),
      sourceRecords: source.length,
      additionalRecords: generated.length,
      excluded,
      images: photos.size,
      entries: source
        .filter((e) => !excluded.some((x) => x.id === e.id))
        .map((e) => ({ id: e.id, images: e.images })),
    },
    null,
    2,
  ),
);
console.log(
  JSON.stringify({
    source: source.length,
    additional: generated.length,
    images: photos.size,
    downloaded,
  }),
);
