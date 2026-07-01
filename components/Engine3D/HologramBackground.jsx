"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export default function HologramBackground() {
  const ringsRef = useRef(null);
  const scanRef = useRef(null);

  const pointsGeometry = useMemo(() => {
    const positions = [];
    for (let i = 0; i < 180; i += 1) {
      const radius = 2.5 + Math.random() * 4.7;
      const angle = Math.random() * Math.PI * 2;
      positions.push(
        Math.cos(angle) * radius,
        -3.9 + Math.random() * 7.1,
        Math.sin(angle) * radius
      );
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return geometry;
  }, []);

  useFrame(({ clock }) => {
    if (ringsRef.current) {
      ringsRef.current.rotation.z = clock.elapsedTime * 0.018;
    }
    if (scanRef.current) {
      scanRef.current.position.y = -3.7 + ((clock.elapsedTime * 0.42) % 7.4);
      scanRef.current.material.opacity = 0.2 + Math.sin(clock.elapsedTime * 2.2) * 0.06;
    }
  });

  return (
    <group>
      <group ref={ringsRef} rotation={[Math.PI / 2, 0, 0]} position={[0, -3.95, 0]}>
        {[2.2, 3.5, 4.9, 6.1].map((radius, index) => (
          <mesh key={radius}>
            <torusGeometry args={[radius, 0.008 + index * 0.002, 8, 144]} />
            <meshBasicMaterial
              color="#37cfff"
              transparent
              opacity={0.12 - index * 0.012}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      <mesh ref={scanRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[5.75, 0.012, 8, 144]} />
        <meshBasicMaterial color="#76e9ff" transparent opacity={0.24} depthWrite={false} />
      </mesh>

      <gridHelper args={[13, 34, "#36d2ff", "#113b58"]} position={[0, -4.02, 0]} />
      <points geometry={pointsGeometry}>
        <pointsMaterial color="#58ddff" size={0.025} transparent opacity={0.36} depthWrite={false} />
      </points>
    </group>
  );
}
