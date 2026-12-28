// The notes as a small solar system: one lobe per family, a thread from every
// chosen note to the middle. Drag to turn it.

import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Billboard, Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { AccordFamily, FragranceNote } from '@/domain/types';
import { layoutConstellation } from './constellationLayout';

const IVORY = '#ebe9e2';
const INK = '#1d1c19';

/** Soften a hex toward white so orbs read as frosted glass, not billiard balls. */
function frost(hex: string, amt = 0.22): string {
  const h = hex.replace('#', '');
  const mix = (i: number) => {
    const c = parseInt(h.slice(i, i + 2), 16);
    return Math.round(c + (255 - c) * amt).toString(16).padStart(2, '0');
  };
  return `#${mix(0)}${mix(2)}${mix(4)}`;
}

// ---------- ambient scent dust ----------

// ---------- where the threads meet ----------
function Core() {
  return (
    <mesh>
      <sphereGeometry args={[0.09, 24, 24]} />
      <meshBasicMaterial color={INK} />
    </mesh>
  );
}

// ---------- one note orb ----------
interface OrbProps {
  note: FragranceNote;
  position: [number, number, number];
  selected: boolean;
  dimmed: boolean;
  appearDelay: number; // seconds after mount before this orb materializes
  onToggle: (id: string) => void;
  onHoverFamily: (f: AccordFamily | null) => void;
}

function NoteOrb({ note, position, selected, dimmed, appearDelay, onToggle, onHoverFamily }: OrbProps) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const label = useRef<HTMLSpanElement>(null);
  const [hovered, setHovered] = useState(false);
  const phase = appearDelay * 97; // any spread will do, as long as neighbours differ

  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime;
    if (group.current && label.current) {
      // name only what is on the near side, or the names pile up
      const near = camera.position.length() - camera.position.distanceTo(group.current.position);
      const o = hovered || selected ? 1 : dimmed ? 0 : THREE.MathUtils.clamp((near - 1.2) / 1.4, 0, 1);
      label.current.style.opacity = o.toFixed(2);
    }
    if (group.current) {
      // gentle per-orb float
      group.current.position.set(
        position[0],
        position[1] + Math.sin(t * 0.7 + phase) * 0.04,
        position[2],
      );
    }
    if (mesh.current && mat.current) {
      // staggered materialization: each orb eases in after its delay
      const p = Math.min(1, Math.max(0, (t - appearDelay) / 0.55));
      const appear = 1 - Math.pow(1 - p, 3);
      const targetScale = (hovered ? 1.5 : selected ? 1.22 : 1) * appear;
      // scalar lerp — no per-frame Vector3 allocations (44 orbs × 60fps)
      const s = THREE.MathUtils.lerp(
        mesh.current.scale.x,
        targetScale,
        Math.min(1, dt * 9),
      );
      mesh.current.scale.setScalar(Math.max(s, 0.0001));
      const targetEmissive = hovered || selected ? 0.3 : 0.12;
      mat.current.emissiveIntensity +=
        (targetEmissive - mat.current.emissiveIntensity) * Math.min(1, dt * 9);
      const targetOpacity = dimmed && !selected && !hovered ? 0.32 : 1;
      mat.current.opacity += (targetOpacity - mat.current.opacity) * Math.min(1, dt * 9);
    }
  });

  return (
    <group ref={group} position={position}>
      <mesh
        ref={mesh}
        scale={0.0001}
        onClick={(e) => {
          e.stopPropagation();
          onToggle(note.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          onHoverFamily(note.family);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          onHoverFamily(null);
          document.body.style.cursor = '';
        }}
      >
        <sphereGeometry args={[0.34, 32, 32]} />
        <meshStandardMaterial
          ref={mat}
          color={frost(note.color)}
          emissive={note.color}
          emissiveIntensity={0.18}
          roughness={0.5}
          metalness={0.08}
          transparent
          opacity={1}
        />
      </mesh>

      {selected && (
        <Billboard>
          <mesh>
            <ringGeometry args={[0.5, 0.55, 48]} />
            <meshBasicMaterial color={INK} transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
        </Billboard>
      )}

      <Html center position={[0, 0.62, 0]} style={{ pointerEvents: 'none' }}>
        <span
          ref={label}
          style={{
            whiteSpace: 'nowrap',
            fontFamily: '"Instrument Sans", sans-serif',
            fontSize: 13,
            fontWeight: hovered || selected ? 600 : 400,
            color: INK,
            opacity: 0,
          }}
        >
          {note.name}
        </span>
      </Html>
    </group>
  );
}

// ---------- the scene ----------
function Scene({
  notes,
  selectedIds,
  onToggle,
}: {
  notes: FragranceNote[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  const placements = useMemo(() => layoutConstellation(notes), [notes]);
  const [hoveredFamily, setHoveredFamily] = useState<AccordFamily | null>(null);
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);

  return (
    <>
      <fog attach="fog" args={[IVORY, 17, 30]} />
      <ambientLight intensity={0.85} color="#fff6e8" />
      <directionalLight position={[6, 8, 5]} intensity={1.1} color="#ffe9c4" />
      <directionalLight position={[-7, -3, -5]} intensity={0.35} color="#c4d4e0" />

      <Core />

      {/* composition threads: selected notes tether to the core */}
      {placements
        .filter((p) => selected.has(p.note.id))
        .map((p) => (
          <Line
            key={`thread-${p.note.id}`}
            points={[p.position, [0, 0, 0]]}
            color={p.note.color}
            transparent
            opacity={0.45}
            lineWidth={1.2}
          />
        ))}


      {placements.map((p, i) => (
        <NoteOrb
          key={p.note.id}
          note={p.note}
          position={p.position}
          selected={selected.has(p.note.id)}
          dimmed={hoveredFamily !== null && hoveredFamily !== p.note.family}
          appearDelay={0.15 + i * 0.025}
          onToggle={onToggle}
          onHoverFamily={setHoveredFamily}
        />
      ))}

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        autoRotate={hoveredFamily === null}
        autoRotateSpeed={0.55}
        minPolarAngle={Math.PI * 0.22}
        maxPolarAngle={Math.PI * 0.78}
      />
    </>
  );
}

export default function NoteConstellation({
  notes,
  selectedIds,
  onToggle,
  height = 560,
  hint = 'Drag to turn, click a note to add it',
}: {
  notes: FragranceNote[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  height?: number;
  /** caption under the canvas; pass '' when the host provides its own */
  hint?: string;
}) {
  return (
    <div
      style={{ height }}
      className="relative w-full overflow-hidden rounded-panel bg-raised"
      aria-label="Note constellation — drag to orbit, click a note to add it"
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.2, 18.5], fov: 42 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        style={{ background: 'transparent' }}
      >
        <Scene notes={notes} selectedIds={selectedIds} onToggle={onToggle} />
      </Canvas>
      {hint && (
        <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 text-[13px] text-ink-2">
          {hint}
        </span>
      )}
    </div>
  );
}
