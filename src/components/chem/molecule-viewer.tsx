"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Cylinder, Text } from "@react-three/drei";
import * as THREE from "three";
import type { Molecule } from "@/lib/chem/molecules";
import { getElement } from "@/lib/chem/elements";

function Bond({
  a,
  b,
  order,
}: {
  a: [number, number, number];
  b: [number, number, number];
  order: number;
}) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const dir = new THREE.Vector3().subVectors(vb, va);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize()
  );

  const offsets =
    order === 1 ? [0] : order === 2 ? [0.13, -0.13] : [0.2, 0, -0.2];
  // perpendicular for multi-bonds
  const perp = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion).normalize();

  return (
    <group position={mid} quaternion={quaternion}>
      {offsets.map((off, i) => (
        <Cylinder
          key={i}
          args={[0.045, 0.045, len, 12]}
          position={order === 1 ? [0, 0, 0] : perp.clone().multiplyScalar(off).toArray()}
        >
          <meshStandardMaterial color="#9aa3b2" roughness={0.5} metalness={0.2} />
        </Cylinder>
      ))}
    </group>
  );
}

function AtomBall({
  pos,
  color,
  radius,
  label,
}: {
  pos: [number, number, number];
  color: string;
  radius: number;
  label: string;
}) {
  return (
    <group position={pos}>
      <mesh>
        <sphereGeometry args={[radius, 32, 32]} />
        <meshStandardMaterial
          color={color}
          roughness={0.35}
          metalness={0.25}
          emissive={color}
          emissiveIntensity={0.12}
        />
      </mesh>
      <Text
        position={[0, 0, radius + 0.01]}
        fontSize={radius * 0.7}
        color="#0b1020"
        anchorX="center"
        anchorY="middle"
      >
        {label}
      </Text>
    </group>
  );
}

function MoleculeScene({ molecule }: { molecule: Molecule }) {
  const group = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.35;
  });

  const atomData = useMemo(
    () =>
      molecule.atoms.map((a) => {
        const el = getElement(a.element);
        return {
          pos: a.pos as [number, number, number],
          color: el?.color ?? "#cccccc",
          radius: a.element === 1 ? 0.28 : 0.42,
          label: el?.symbol ?? "?",
        };
      }),
    [molecule]
  );

  // center the molecule
  const center = useMemo(() => {
    const c = new THREE.Vector3();
    atomData.forEach((a) => c.add(new THREE.Vector3(...a.pos)));
    c.divideScalar(atomData.length || 1);
    return c;
  }, [atomData]);

  return (
    <>
      <ambientLight intensity={0.65} />
      <pointLight position={[5, 5, 5]} intensity={1.1} />
      <pointLight position={[-5, -3, -4]} intensity={0.5} color="#7dd3fc" />
      <group ref={group} position={center.clone().negate().toArray()}>
        {molecule.bonds.map((bond, i) => (
          <Bond
            key={i}
            a={molecule.atoms[bond.a].pos}
            b={molecule.atoms[bond.b].pos}
            order={bond.order}
          />
        ))}
        {atomData.map((a, i) => (
          <AtomBall key={i} pos={a.pos} color={a.color} radius={a.radius} label={a.label} />
        ))}
      </group>
      <OrbitControls
        enablePan={false}
        autoRotate={false}
        minDistance={2}
        maxDistance={12}
      />
    </>
  );
}

export default function MoleculeViewer({ molecule }: { molecule: Molecule }) {
  return (
    <div style={{ width: "100%", height: "100%" }}>
      <Canvas camera={{ position: [0, 1, 5], fov: 45 }} dpr={[1, 2]}>
        <MoleculeScene molecule={molecule} />
      </Canvas>
    </div>
  );
}
