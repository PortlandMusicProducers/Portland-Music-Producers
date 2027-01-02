import type { Body, Tuning } from "./physics";
import { highest, topAt, undersideAt, type Surface } from "./terrain";

/**
 * How to rest, judged from what is around: lean back against something beside you, sit on an
 * edge with legs dangling over it, lie down where there is room, or just sit.
 */
export type Rest = { kind: "lean" | "dangle" | "lie" | "sit"; facing: 1 | -1; x: number };

export function findRest(body: Body, surfaces: Surface[], t: Tuning, random = Math.random): Rest {
  const options: Rest[] = [{ kind: "sit", facing: body.facing, x: body.x }];
  const reach = t.halfWidth * 3.5;
  const probe = Math.max(2, t.halfWidth / 4);

  for (const side of [-1, 1] as const) {
    // Something standing up beside the character, at least half its height: lean on it, facing away.
    for (let d = t.halfWidth * 0.5; d <= reach; d += probe) {
      if (isWall(surfaces, body.x + side * d, body.y, t)) {
        options.push({ kind: "lean", facing: side === 1 ? -1 : 1, x: body.x + side * Math.max(0, d - t.halfWidth * 0.7) });
        break;
      }
    }
    // The ground ending nearby with a real drop after it: sit on the edge, facing out.
    for (let d = 0; d <= reach; d += probe) {
      const x = body.x + side * d;
      if (isWall(surfaces, x, body.y, t)) break;
      if (!highest(surfaces, [x], body.y - t.stepUp, body.y + t.height * 0.6)) {
        if (d > probe) options.push({ kind: "dangle", facing: side, x: x - side * t.halfWidth * 0.35 });
        break;
      }
    }
  }

  // Lying down needs level ground a little longer than the character, and nothing solid in the way.
  const length = t.height * 0.62;
  let level = true;
  for (let x = body.x - length; x <= body.x + length && level; x += probe * 2) {
    const ground = highest(surfaces, [x], body.y - t.stepUp * 0.5, body.y + t.stepUp * 0.5);
    level = !!ground && !isWall(surfaces, x, body.y, t);
  }
  if (level) options.push({ kind: "lie", facing: body.facing, x: body.x });

  // Prefer the more particular ways to rest when they are available.
  const special = options.filter((option) => option.kind !== "sit");
  const pool = special.length > 0 && random() < 0.85 ? special : options;
  return pool[Math.floor(random() * pool.length)]!;
}

function isWall(surfaces: Surface[], x: number, feet: number, t: Tuning): boolean {
  for (const surface of surfaces) {
    if (!surface.undersides && !surface.spec.sides) continue;
    const top = topAt(surface, x);
    if (!(top < feet - t.height * 0.5 && top > feet - t.height * 1.6)) continue;
    if (surface.undersides && !(undersideAt(surface, x) > feet - t.stepUp)) continue;
    return true;
  }
  return false;
}
