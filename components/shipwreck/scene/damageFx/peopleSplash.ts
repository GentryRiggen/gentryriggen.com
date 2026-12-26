import { SPLASH_SEEN_S } from "@/lib/shipwreck/people/splash";
import {
  fxHash,
  type DamageEffect,
  type DamageFxFrame,
  type FxBuffer,
} from "./fxFrame";

/**
 * The drops thrown up where somebody lands (`splash/SplashPeople.ts` draws
 * the rest of the splash): worked out from the splash's age, nothing kept.
 */

const DROPS = { high: 26, medium: 18, low: 10 } as const;
const LIFE_S = 1.5;

export class PeopleSplashFx implements DamageEffect {
  update(f: DamageFxFrame, out: FxBuffer): void {
    const { plan, scaleAt } = f.runtime.splash;
    if (!plan) return;
    const n = DROPS[f.quality];
    for (const p of plan.people) {
      const age = f.t - p.hitT;
      if (age <= 0 || age > Math.min(LIFE_S, SPLASH_SEEN_S)) continue;
      const x = p.hit[0];
      const z = -p.hit[1];
      const sea = f.seaY(x, z);
      const k = scaleAt(x, sea, z);
      for (let i = 0; i < n; i += 1) {
        const a = fxHash(i, p.who) * Math.PI * 2;
        const up =
          (2.6 + 3.6 * fxHash(i + 7, p.who)) * (0.75 + 0.35 * p.splash);
        const go = 0.7 + 1.9 * fxHash(i + 31, p.who);
        const y = up * age - 4.9 * age * age;
        if (y < -0.05) continue;
        const r = 0.3 + go * age;
        const fade = 1 - age / LIFE_S;
        out.push(
          x + Math.cos(a) * r * k,
          sea + y * k,
          z + Math.sin(a) * r * k,
          0.92,
          0.96,
          1,
          0.9 * fade,
          (0.16 + 0.2 * fxHash(i + 3, p.who)) * k
        );
      }
    }
  }
}
