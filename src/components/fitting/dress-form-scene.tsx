"use client";
import { DEFAULT_BODY, type BodyShape, type Measurements, type WornItem } from "@/lib/garment";
import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type Ref } from "react";
import { NoToneMapping, PCFShadowMap, type Group, type PerspectiveCamera } from "three";
import { Figure3D, useOutfit, useReducedMotion } from "./figure-3d";

export type View = "front" | "back" | "side";
export type DressFormHandle = { setView: (view: View) => void; snapshot: () => string };
export type DressFormProps = { shape: BodyShape; body?: Measurements; items: WornItem[]; className?: string; autoRotate?: boolean; initialView?: View; controls?: boolean; ref?: Ref<DressFormHandle> };
const ANGLE: Record<View, number> = { front: -0.24, side: -Math.PI / 2, back: Math.PI + 0.2 };

/** Softbox lighting shared by every scene. */
export function Studio({ warm = false }: { warm?: boolean }) {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={warm ? 0.3 : 0.62}>
      <color attach="background" args={[warm ? "#3a2029" : "#a29a9c"]} />
      <Lightformer form="rect" intensity={3.2} color="#fff6ee" position={[-3.5, 3, 3]} scale={[3, 5, 1]} target={[0, 1, 0]} />
      <Lightformer form="rect" intensity={1.6} color="#eef0ff" position={[4, 2, 1.5]} scale={[2, 5, 1]} target={[0, 1, 0]} />
      <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[4, 4, 1]} />
      <Lightformer form="rect" intensity={1.8} color="#ffe9e0" position={[0, 2, -4]} scale={[5, 3, 1]} target={[0, 1, 0]} />
    </Environment>
  );
}

type Turn = { angle: number; to: number | null; speed: number };
function Rig({ turn, height, reach, autoRotate, handle, children }: { turn: { current: Turn }; height: number; reach: number; autoRotate: boolean; handle: { current: (() => string) | null }; children: React.ReactNode }) {
  const group = useRef<Group>(null), fit = useRef<{ d: number; h: number; now: [number, number] } | null>(null), { camera, size, gl, scene, invalidate } = useThree();
  useEffect(() => {
    const cam = camera as PerspectiveCamera, tan = Math.tan((cam.fov * Math.PI) / 360), aspect = size.width / size.height;
    const d = Math.max((height * 1.115) / 2 / tan, (Math.max(0.4, reach) + 0.03) / tan / aspect + 0.12);
    fit.current = { d, h: height, now: fit.current?.now ?? [d, height] }; invalidate();
  }, [camera, size, height, reach, invalidate]);
  useEffect(() => { handle.current = () => { gl.render(scene, camera); return gl.domElement.toDataURL("image/png"); }; }, [gl, scene, camera, handle]);
  useFrame((_, dt) => {
    const t = turn.current, step = Math.min(dt, 0.05); let moving = false;
    if (t.to !== null) { t.angle += (t.to - t.angle) * (1 - Math.exp(-step * 7)); if (Math.abs(t.to - t.angle) < 0.002) { t.angle = t.to; t.to = null; } moving = true; }
    else if (Math.abs(t.speed) > 0.01) { t.angle += t.speed * step; t.speed *= Math.exp(-step * 3.5); moving = true; }
    else if (autoRotate) { t.angle += step * 0.35; moving = true; }
    const f = fit.current;
    if (f) {
      const k = 1 - Math.exp(-step * 6), n = f.now; n[0] += (f.d - n[0]) * k; n[1] += (f.h - n[1]) * k;
      if (Math.abs(f.d - n[0]) + Math.abs(f.h - n[1]) > 0.002) moving = true;
      camera.position.set(0, n[1] * 0.6, n[0]); camera.lookAt(0, n[1] * 0.494, 0);
    }
    if (group.current) group.current.rotation.y = t.angle;
    if (moving) invalidate();
  });
  return <group ref={group}>{children}</group>;
}

/** False while scrolled out of view, so nothing draws for nobody. */
export function useOnscreen<E extends Element>() {
  const ref = useRef<E>(null), [on, setOn] = useState(true);
  useEffect(() => { const o = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: "80px" }); if (ref.current) o.observe(ref.current); return () => o.disconnect(); }, []);
  return [ref, on] as const;
}

export default function DressFormScene({ shape, body = DEFAULT_BODY[shape], items, className, autoRotate = false, initialView = "front", controls = true, ref }: DressFormProps) {
  const [box, on] = useOnscreen<HTMLDivElement>(), still = useReducedMotion(), outfit = useOutfit(shape, body, items);
  const turn = useRef<Turn>({ angle: ANGLE[initialView], to: null, speed: 0 }), wake = useRef<() => void>(() => {}), shot = useRef<(() => string) | null>(null), drag = useRef<{ x: number; t: number } | null>(null);
  const go = (angle: number) => { const t = turn.current; t.speed = 0; t.to = t.angle + Math.atan2(Math.sin(angle - t.angle), Math.cos(angle - t.angle)); if (still) { t.angle = t.to; t.to = null; } wake.current(); };
  useImperativeHandle(ref, () => ({ setView: (v) => go(ANGLE[v]), snapshot: () => shot.current?.() ?? "" }));
  const down = (e: PointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, t: e.timeStamp }; turn.current.to = null; turn.current.speed = 0; };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return; const dx = (e.clientX - drag.current.x) * 0.0095, dt = Math.max(8, e.timeStamp - drag.current.t) / 1000;
    turn.current.angle += dx; turn.current.speed = still ? 0 : Math.max(-6, Math.min(6, dx / dt)) * 0.6; drag.current = { x: e.clientX, t: e.timeStamp }; wake.current();
  };
  const up = () => { drag.current = null; wake.current(); };
  const wearing = items.length ? `wearing ${items.map((i) => i.name).join(", ")}` : "with nothing on yet";
  return (
    <div ref={box} className={className} style={{ touchAction: controls ? "pan-y" : undefined, cursor: controls ? "grab" : undefined }}
      role={controls ? "group" : "img"} aria-label={`Figure ${wearing}.${controls ? " Drag, or use the left and right arrow keys, to turn it." : ""}`} tabIndex={controls ? 0 : undefined}
      onPointerDown={controls ? down : undefined} onPointerMove={controls ? move : undefined} onPointerUp={controls ? up : undefined} onPointerCancel={controls ? up : undefined}
      onKeyDown={controls ? (e) => { const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (d) { e.preventDefault(); go((turn.current.to ?? turn.current.angle) + d * 0.4); } } : undefined}>
      <Canvas frameloop={on ? "demand" : "never"} dpr={[1, 1.75]} shadows={{ type: PCFShadowMap }} camera={{ fov: 24, near: 0.5, far: 20 }} gl={{ antialias: true, alpha: true, toneMapping: NoToneMapping }}
        onCreated={(s) => { wake.current = () => s.invalidate(); }}>
        <Studio />
        <directionalLight position={[-1.8, 4.6, 2.9]} intensity={2} color="#fff3e8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.025} shadow-radius={5}>
          <orthographicCamera attach="shadow-camera" args={[-1.1, 1.1, 1.3, -1.3, 0.5, 9]} />
        </directionalLight>
        <directionalLight position={[3, 2, -2.5]} intensity={0.7} color="#e8ecff" />
        <Rig turn={turn} height={outfit.height + outfit.lift} reach={outfit.reach} autoRotate={autoRotate && !still} handle={shot}><Figure3D outfit={outfit} /></Rig>
        <FloorShade />
      </Canvas>
    </div>
  );
}

/** Soft contact shadow under the base. */
export function FloorShade({ radius = 0.5, opacity = 0.42 }: { radius?: number; opacity?: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.0118} renderOrder={1}>
      <planeGeometry args={[radius * 2, radius * 2]} />
      <shaderMaterial transparent depthWrite={false} uniforms={{ o: { value: opacity } }} vertexShader="varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }" fragmentShader="varying vec2 v; uniform float o; void main(){ float d = clamp(1.-length(v),0.,1.); gl_FragColor = vec4(0.14,0.06,0.1, d*d*o); }" />
    </mesh>
  );
}
