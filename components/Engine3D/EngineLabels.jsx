"use client";

import { Html } from "@react-three/drei";
import styles from "./EngineScene.module.css";

export default function EngineLabels({
  parts,
  hoveredName,
  selectedName,
  setHoveredName,
  setSelectedName
}) {
  return (
    <>
      {parts.map((part) => {
        const position = [
          part.position[0] + (part.labelOffset?.[0] ?? 0),
          part.position[1] + (part.labelOffset?.[1] ?? 0.85),
          part.position[2] + (part.labelOffset?.[2] ?? 0)
        ];
        const active = hoveredName === part.name || selectedName === part.name;

        return (
          <Html key={part.name} center distanceFactor={9} position={position}>
            <button
              className={`${styles.labelButton} ${active ? styles.labelButtonActive : ""}`}
              type="button"
              onMouseEnter={() => setHoveredName(part.name)}
              onMouseLeave={() => setHoveredName((name) => (name === part.name ? null : name))}
              onClick={(event) => {
                event.stopPropagation();
                setSelectedName((name) => (name === part.name ? null : part.name));
              }}
            >
              {part.name}
            </button>
          </Html>
        );
      })}
    </>
  );
}
