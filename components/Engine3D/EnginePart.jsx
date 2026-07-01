"use client";

import { useEffect, useMemo, useRef } from "react";
import { Html, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as THREE from "three";
import styles from "./EngineScene.module.css";

const HOVER_EMISSIVE = new THREE.Color("#42d9ff");
const SELECTED_EMISSIVE = new THREE.Color("#9defff");

export default function EnginePart({
  part,
  floatOffset,
  hoveredName,
  selectedName,
  setHoveredName,
  setSelectedName
}) {
  const groupRef = useRef(null);
  const gltf = useGLTF(part.file);
  const isHovered = hoveredName === part.name;
  const isSelected = selectedName === part.name;

  const normalizedModel = useMemo(() => {
    const model = clone(gltf.scene);

    model.traverse((child) => {
      if (!child.isMesh) return;

      child.castShadow = true;
      child.receiveShadow = true;
      child.frustumCulled = true;

      const materials = Array.isArray(child.material) ? child.material : [child.material];
      const clonedMaterials = materials.map((material) => {
        const cloned = material.clone();
        cloned.userData.engineOriginal = {
          color: cloned.color?.clone(),
          emissive: cloned.emissive?.clone(),
          emissiveIntensity: cloned.emissiveIntensity ?? 0
        };
        return cloned;
      });

      child.material = Array.isArray(child.material) ? clonedMaterials : clonedMaterials[0];
    });

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDimension = Math.max(size.x, size.y, size.z);
    const fitSize = part.fitSize ?? 1.45;
    const scale = getScale(part.scale);
    const autoScale = maxDimension > 0 ? fitSize / maxDimension : 1;

    model.position.sub(center);
    model.scale.set(autoScale * scale[0], autoScale * scale[1], autoScale * scale[2]);

    return model;
  }, [gltf.scene, part.fitSize, part.scale]);

  useEffect(() => {
    normalizedModel.traverse((child) => {
      if (!child.isMesh || !child.material) return;

      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((material) => {
        const original = material.userData.engineOriginal;
        if (!original) return;

        if (material.color && original.color) {
          material.color.copy(original.color);
        }
        if (material.emissive && original.emissive) {
          material.emissive.copy(original.emissive);
          material.emissiveIntensity = original.emissiveIntensity;
        }

        if (isHovered || isSelected) {
          if (material.color) {
            material.color.lerp(new THREE.Color("#ffffff"), isSelected ? 0.24 : 0.16);
          }
          if (material.emissive) {
            material.emissive.copy(isSelected ? SELECTED_EMISSIVE : HOVER_EMISSIVE);
            material.emissiveIntensity = isSelected ? 0.58 : 0.42;
          }
        }

        material.needsUpdate = true;
      });
    });
  }, [isHovered, isSelected, normalizedModel]);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const baseY = part.position[1];
    groupRef.current.position.y = baseY + Math.sin(clock.elapsedTime * 0.72 + floatOffset) * 0.045;
    groupRef.current.rotation.y =
      part.rotation[1] + Math.sin(clock.elapsedTime * 0.38 + floatOffset) * 0.018;
  });

  return (
    <group
      ref={groupRef}
      position={part.position}
      rotation={part.rotation}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHoveredName(part.name);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={(event) => {
        event.stopPropagation();
        setHoveredName((name) => (name === part.name ? null : name));
        document.body.style.cursor = "auto";
      }}
      onClick={(event) => {
        event.stopPropagation();
        setSelectedName((name) => (name === part.name ? null : part.name));
      }}
    >
      <primitive object={normalizedModel} />
      {isHovered ? (
        <Html center distanceFactor={8} position={[0, (part.fitSize ?? 1.45) * 0.58, 0]}>
          <div className={styles.tooltip}>{part.name}</div>
        </Html>
      ) : null}
    </group>
  );
}

function getScale(scale) {
  if (Array.isArray(scale)) return scale;
  return [scale ?? 1, scale ?? 1, scale ?? 1];
}
