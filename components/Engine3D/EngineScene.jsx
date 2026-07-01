"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  Preload,
  useGLTF
} from "@react-three/drei";
import * as THREE from "three";
import EnginePart from "./EnginePart";
import EngineLabels from "./EngineLabels";
import HologramBackground from "./HologramBackground";
import LoadingScreen from "./LoadingScreen";
import styles from "./EngineScene.module.css";

const CAMERA_HOME = {
  position: new THREE.Vector3(6.8, 3.8, 8.2),
  target: new THREE.Vector3(0, -0.35, 0)
};

export const ENGINE_PARTS = [
  {
    name: "Airbox",
    file: "/models/engine/airbox.glb",
    position: [-4.2, 2.2, 0],
    rotation: [0, 0.25, 0],
    scale: 1,
    fitSize: 1.35,
    labelOffset: [0, 0.9, 0]
  },
  {
    name: "Intake Manifold",
    file: "/models/engine/intake_manifold.glb",
    position: [0, 2.5, 0],
    rotation: [0, 0, 0],
    scale: 1,
    fitSize: 1.55,
    labelOffset: [0, 0.92, 0]
  },
  {
    name: "Fuel Rail & Injectors",
    file: "/models/engine/fuel_rail_injectors.glb",
    position: [0, 1.35, 0.15],
    rotation: [0, 0, 0],
    scale: 1,
    fitSize: 1.35,
    labelOffset: [0, 0.78, 0.1]
  },
  {
    name: "Turbocharger",
    file: "/models/engine/turbo.glb",
    position: [-4.2, 0.3, 0],
    rotation: [0, 0.35, 0],
    scale: 1,
    fitSize: 1.28,
    labelOffset: [0, 0.82, 0]
  },
  {
    name: "Cylinder Head",
    file: "/models/engine/cylinder_head.glb",
    position: [0, 0.25, 0],
    rotation: [0, 0, 0],
    scale: 1,
    fitSize: 1.75,
    labelOffset: [0, 0.92, 0]
  },
  {
    name: "Head Gasket",
    file: "/models/engine/head_gasket.glb",
    position: [0, -0.75, 0],
    rotation: [0, 0, 0],
    scale: 1,
    fitSize: 1.5,
    labelOffset: [1.35, 0.42, 0]
  },
  {
    name: "Engine Block",
    file: "/models/engine/engine_block.glb",
    position: [0, -1.65, 0],
    rotation: [0, 0, 0],
    scale: 1,
    fitSize: 2.05,
    labelOffset: [0, 1.08, 0]
  },
  {
    name: "Pistons & Crankshaft",
    file: "/models/engine/pistons_crankshaft.glb",
    position: [0, -3.0, 0],
    rotation: [0, 0, 0],
    scale: 1,
    fitSize: 1.7,
    labelOffset: [0, -0.92, 0]
  },
  {
    name: "Timing Chain",
    file: "/models/engine/timing_chain.glb",
    position: [3.8, 0.2, 0],
    rotation: [0, -0.25, 0],
    scale: 1,
    fitSize: 1.55,
    labelOffset: [0, 0.9, 0]
  },
  {
    name: "Alternator",
    file: "/models/engine/alternator.glb",
    position: [4.0, -1.9, 0],
    rotation: [0, -0.35, 0],
    scale: 1,
    fitSize: 1.25,
    labelOffset: [0, 0.8, 0]
  }
];

if (typeof window !== "undefined") {
  // These GLBs are large. If runtime loading becomes slow, compress copies with
  // gltf-transform later; keep the source models untouched.
  ENGINE_PARTS.forEach((part) => useGLTF.preload(part.file));
}

export default function EngineScene() {
  const [hoveredName, setHoveredName] = useState(null);
  const [selectedName, setSelectedName] = useState(null);
  const [resetSignal, setResetSignal] = useState(0);

  const selectedPart = useMemo(
    () => ENGINE_PARTS.find((part) => part.name === selectedName),
    [selectedName]
  );

  return (
    <main className={styles.page}>
      <div className={styles.topBar}>
        <div className={styles.titleBlock}>
          <p className={styles.eyebrow}>JARVIS X5 Graduation Project</p>
          <h1 className={styles.title}>BMW B47D20B Exploded Engine</h1>
          <p className={styles.subtitle}>
            Interactive inline-4 diesel assembly view with normalized GLB components,
            orbit controls, hover inspection, and hologram lighting.
          </p>
        </div>
        <button
          className={styles.resetButton}
          type="button"
          onClick={() => {
            setSelectedName(null);
            setHoveredName(null);
            setResetSignal((value) => value + 1);
          }}
        >
          Reset Camera
        </button>
      </div>

      <Canvas
        className={styles.canvas}
        shadows
        dpr={[1, 1.75]}
        camera={{ position: CAMERA_HOME.position.toArray(), fov: 38, near: 0.1, far: 120 }}
        gl={{
          antialias: true,
          alpha: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          outputColorSpace: THREE.SRGBColorSpace
        }}
      >
        <color attach="background" args={["#02040a"]} />
        <fog attach="fog" args={["#02040a", 11, 28]} />
        <Suspense fallback={null}>
          <SceneContent
            hoveredName={hoveredName}
            selectedName={selectedName}
            resetSignal={resetSignal}
            setHoveredName={setHoveredName}
            setSelectedName={setSelectedName}
          />
          <Preload all />
        </Suspense>
      </Canvas>

      <LoadingScreen />
      <div className={styles.statusStrip}>
        <span className={styles.statusDot} aria-hidden="true" />
        <span>{selectedPart ? selectedPart.name : hoveredName || "Exploded assembly view"}</span>
      </div>
    </main>
  );
}

function SceneContent({
  hoveredName,
  selectedName,
  resetSignal,
  setHoveredName,
  setSelectedName
}) {
  const groupRef = useRef(null);
  const controlsRef = useRef(null);
  const { camera } = useThree();

  const resetCamera = useCallback(() => {
    camera.position.copy(CAMERA_HOME.position);
    camera.lookAt(CAMERA_HOME.target);
    if (controlsRef.current) {
      controlsRef.current.target.copy(CAMERA_HOME.target);
      controlsRef.current.update();
    }
  }, [camera]);

  useEffect(() => {
    resetCamera();
  }, [resetSignal, resetCamera]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.12) * 0.035;
  });

  return (
    <>
      <ambientLight intensity={0.62} />
      <hemisphereLight args={["#9eeaff", "#03101d", 1.25]} />
      <directionalLight
        castShadow
        intensity={2.7}
        position={[5.5, 7.5, 4.5]}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <pointLight intensity={4.2} color="#24c9ff" position={[-5.5, 2.8, 3.5]} distance={16} />
      <pointLight intensity={2.2} color="#ffffff" position={[3.5, 4.2, -4.2]} distance={14} />
      <Environment resolution={256}>
        <Lightformer intensity={3.5} color="#8feeff" position={[-5, 3, 4]} scale={[4, 3, 1]} />
        <Lightformer intensity={2.2} color="#ffffff" position={[5, 4, -3]} scale={[5, 2, 1]} />
      </Environment>

      <HologramBackground />

      <group ref={groupRef}>
        {ENGINE_PARTS.map((part, index) => (
          <EnginePart
            key={part.file}
            part={part}
            floatOffset={index * 0.61}
            hoveredName={hoveredName}
            selectedName={selectedName}
            setHoveredName={setHoveredName}
            setSelectedName={setSelectedName}
          />
        ))}
        <EngineLabels
          parts={ENGINE_PARTS}
          hoveredName={hoveredName}
          selectedName={selectedName}
          setHoveredName={setHoveredName}
          setSelectedName={setSelectedName}
        />
      </group>

      <ContactShadows
        position={[0, -4.15, 0]}
        opacity={0.28}
        scale={12}
        blur={2.8}
        far={8}
        color="#0b8fc6"
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.065}
        target={CAMERA_HOME.target.toArray()}
        minDistance={4.8}
        maxDistance={15}
        maxPolarAngle={Math.PI * 0.78}
      />
    </>
  );
}
