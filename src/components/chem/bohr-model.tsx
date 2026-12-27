"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sphere, Torus, Text } from "@react-three/drei";
import * as THREE from "three";

interface BohrModelProps {
  shells: number[];
  protons: number;
  neutrons: number;
  nucleusColor?: string;
  electronColor?: string;
  autoRotate?: boolean;
  className?: string;
  showLabels?: boolean;
}

// Distribute N points on/in a sphere using a Fibonacci spiral with radius scaling
function nucleonPositions(count: number, radius: number) {
  const pts: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / Math.max(1, count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    // pack into a ball: scale radius by cube root for volume fill
    const fill = Math.cbrt((i + 1) / count);
    pts.push(
      new THREE.Vector3(
        Math.cos(theta) * r * fill * radius,
        y * fill * radius,
        Math.sin(theta) * r * fill * radius
      )
    );
  }
  return pts;
}

function Nucleus({
  protons,
  neutrons,
  color,
}: {
  protons: number;
  neutrons: number;
  color: string;
}) {
  const group = useRef<THREE.Group>(null);
  const total = protons + neutrons;
  const radius = Math.max(0.35, Math.cbrt(total) * 0.22);
  const positions = useMemo(() => nucleonPositions(total, radius), [total, radius]);

  // interleave protons and neutrons
  const items = useMemo(() => {
    const arr: { pos: THREE.Vector3; proton: boolean }[] = [];
    let p = protons;
    let n = neutrons;
    for (let i = 0; i < total; i++) {
      const proton = p > 0 && (n === 0 || (i % 2 === 0) || n < p);
      arr.push({ pos: positions[i], proton });
      if (proton) p--;
      else n--;
    }
    return arr;
  }, [positions, protons, neutrons, total]);

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.4;
  });

  const nucleonSize = Math.max(0.07, radius / Math.cbrt(total) * 0.9);

  return (
    <group ref={group}>
      {/* glow */}
      <mesh scale={radius * 1.7}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshBasicMaterial color={color} transparent opacity={0.12} />
      </mesh>
      {items.map((it, i) => (
        <mesh key={i} position={it.pos}>
          <sphereGeometry args={[nucleonSize, 16, 16]} />
          <meshStandardMaterial
            color={it.proton ? "#ff5a3c" : "#cfd3da"}
            emissive={it.proton ? "#7a1a08" : "#3a3d44"}
            emissiveIntensity={it.proton ? 0.5 : 0.2}
            roughness={0.45}
            metalness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

function ElectronShell({
  radius,
  count,
  speed,
  tilt,
  color,
  label,
  isValence,
  showLabel,
}: {
  radius: number;
  count: number;
  speed: number;
  tilt: [number, number, number];
  color: string;
  label?: string;
  isValence?: boolean;
  showLabel?: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * speed;
  });

  return (
    <group rotation={tilt}>
      {/* orbit ring — valence shell glows brighter */}
      <Torus args={[radius, isValence ? 0.018 : 0.012, 12, 80]}>
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isValence ? 0.55 : 0.35}
        />
      </Torus>
      <group ref={group}>
        {Array.from({ length: count }).map((_, i) => {
          const angle = (i / count) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(angle) * radius, 0, Math.sin(angle) * radius]}>
              <sphereGeometry args={[isValence ? 0.11 : 0.09, 16, 16]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={isValence ? 1.5 : 1.1}
                roughness={0.2}
              />
            </mesh>
          );
        })}
      </group>
      {/* Shell label (K/L/M/N...) — counter-rotates so it stays readable */}
      {showLabel && label && (
        <Text
          position={[0, radius + 0.22, 0]}
          fontSize={0.18}
          color={isValence ? "#ffd166" : "#94a3b8"}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.008}
          outlineColor="#0b1020"
        >
          {`${label} · ${count}e⁻`}
        </Text>
      )}
    </group>
  );
}

function Scene({
  shells,
  protons,
  neutrons,
  nucleusColor,
  electronColor,
  autoRotate,
  showLabels,
}: Required<Omit<BohrModelProps, "className">>) {
  const baseRadius = Math.max(0.35, Math.cbrt(protons + neutrons) * 0.22);
  const shellGap = 0.62;
  const tilts: [number, number, number][] = [
    [0, 0, 0],
    [0.5, 0.3, 0],
    [-0.4, -0.2, 0],
    [0.7, -0.5, 0],
    [-0.6, 0.4, 0],
    [0.3, 0.6, 0],
    [-0.8, 0.1, 0],
  ];
  const SHELL_NAMES = ["K", "L", "M", "N", "O", "P", "Q"];
  return (
    <>
      <ambientLight intensity={0.6} />
      <pointLight position={[4, 4, 4]} intensity={1.2} color="#ffffff" />
      <pointLight position={[-4, -2, -3]} intensity={0.6} color={nucleusColor} />
      <Nucleus protons={protons} neutrons={neutrons} color={nucleusColor} />
      {shells.map((cnt, i) => {
        const radius = baseRadius + (i + 1) * shellGap;
        const speed = 0.9 - i * 0.12;
        const isValence = i === shells.length - 1;
        const color = isValence ? "#ffd166" : electronColor;
        return (
          <ElectronShell
            key={i}
            radius={radius}
            count={cnt}
            speed={speed > 0.25 ? speed : 0.25}
            tilt={tilts[i % tilts.length]}
            color={color}
            label={SHELL_NAMES[i]}
            isValence={isValence}
            showLabel={showLabels}
          />
        );
      })}
      <OrbitControls
        enablePan={false}
        enableZoom={true}
        autoRotate={autoRotate}
        autoRotateSpeed={1.2}
        minDistance={2}
        maxDistance={12}
      />
    </>
  );
}

export default function BohrModel({
  shells,
  protons,
  neutrons,
  nucleusColor = "#22d3b5",
  electronColor = "#5eead4",
  autoRotate = true,
  className,
  showLabels = true,
}: BohrModelProps) {
  return (
    <div className={className} style={{ width: "100%", height: "100%" }}>
      <Canvas camera={{ position: [0, 1.5, 6], fov: 45 }} dpr={[1, 2]}>
        <Scene
          shells={shells}
          protons={protons}
          neutrons={neutrons}
          nucleusColor={nucleusColor}
          electronColor={electronColor}
          autoRotate={autoRotate}
          showLabels={showLabels}
        />
      </Canvas>
    </div>
  );
}
