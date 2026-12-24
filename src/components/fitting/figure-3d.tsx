"use client";
import type { BodyShape, Measurements, WornItem } from "@/lib/garment";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Group } from "three";
import { buildOutfit, type Outfit } from "./engine/garments";
import { materialFor } from "./engine/materials";

const query = "(prefers-reduced-motion: reduce)";
export const useReducedMotion = () => useSyncExternalStore((f) => { const m = matchMedia(query); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(query).matches, () => false);

const BODY_KEYS = ["heightCm", "chestCm", "waistCm", "hipCm"] as const;

/** Builds the dressed figure, gliding between measurements at a lighter mesh and settling on the full one. */
export function useOutfit(shape: BodyShape, body: Measurements, items: WornItem[], detail = 1): Outfit {
  const still = useReducedMotion(), itemKey = JSON.stringify(items.map((i) => [i.productId, i.spec, i.colorHex, i.size]));
  const [frame, setFrame] = useState({ body, shape, settled: true }), at = useRef(body);
  const { heightCm, chestCm, waistCm, hipCm } = body;
  useEffect(() => {
    const to = { heightCm, chestCm, waistCm, hipCm }, from = at.current, start = performance.now(), ms = still ? 0 : 260;
    if (BODY_KEYS.every((k) => from[k] === to[k])) { setFrame((f) => (f.shape === shape ? f : { body: to, shape, settled: true })); return; }
    let raf = 0;
    const tick = (now: number) => {
      const t = ms ? Math.min(1, (now - start) / ms) : 1, e = 1 - (1 - t) ** 3;
      at.current = Object.fromEntries(BODY_KEYS.map((k) => [k, from[k] + (to[k] - from[k]) * e])) as Measurements;
      setFrame({ body: at.current, shape, settled: t === 1 }); if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [shape, heightCm, chestCm, waistCm, hipCm, still]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- itemKey covers items by value
  const outfit = useMemo(() => buildOutfit({ shape: frame.shape, body: frame.body, items, detail: frame.settled ? detail : 0.6 * detail }), [frame, itemKey, detail]);
  useEffect(() => () => outfit.parts.forEach((p) => p.geo.dispose()), [outfit]);
  return outfit;
}

/** The dressed figure at true scale, standing on y = 0. New garments drop onto it. */
export function Figure3D({ outfit, stand = true, animate = true }: { outfit: Outfit; stand?: boolean; animate?: boolean }) {
  const still = useReducedMotion(), invalidate = useThree((s) => s.invalidate);
  const known = useRef<Map<number, number> | null>(null), groups = useRef(new Map<number, Group>());
  const ids = [...new Set(outfit.parts.map((p) => p.productId))], key = ids.join();
  useEffect(() => {
    const now = performance.now(), prev = known.current;
    known.current = new Map(key.split(",").map((s) => { const id = +s; return [id, prev && !prev.has(id) && animate && !still ? now : (prev?.get(id) ?? 0)]; }));
    invalidate();
  }, [key, animate, still, invalidate]);
  useFrame(() => {
    for (const [id, start] of known.current ?? []) {
      const g = groups.current.get(id); if (!g || !id) continue;
      const t = Math.min(1, (performance.now() - start) / 520), e = (1 - t) ** 3;
      g.position.y = e * 0.16; g.scale.set(1 + e * 0.05, 1, 1 + e * 0.05); g.visible = true;
      if (t < 1) invalidate();
    }
  });
  const pole = 0.47 * outfit.height + outfit.lift;
  return (
    <group>
      <group position-y={outfit.lift}>
        {ids.map((id) => (
          <group key={id} ref={(g) => { if (g) groups.current.set(id, g); else groups.current.delete(id); }}>
            {outfit.parts.filter((p) => p.productId === id).map((p) => <mesh key={p.id} geometry={p.geo} material={materialFor(p)} castShadow receiveShadow dispose={null} />)}
          </group>
        ))}
      </group>
      {stand && <>
        <mesh position-y={pole / 2} castShadow><cylinderGeometry args={[0.0055, 0.0055, pole, 16]} /><meshStandardMaterial color="#c9c4c6" metalness={0.95} roughness={0.28} /></mesh>
        <mesh position-y={-0.006} receiveShadow castShadow><cylinderGeometry args={[0.215, 0.219, 0.012, 72]} /><meshStandardMaterial color="#bdb7bb" metalness={0.9} roughness={0.34} /></mesh>
      </>}
    </group>
  );
}
