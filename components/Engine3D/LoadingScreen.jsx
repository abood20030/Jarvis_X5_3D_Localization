"use client";

import { useProgress } from "@react-three/drei";
import styles from "./EngineScene.module.css";

export default function LoadingScreen() {
  const { active, progress, loaded, total } = useProgress();
  const safeProgress = Math.min(100, Math.max(0, progress || 0));
  const hidden = !active && safeProgress >= 100;

  return (
    <div
      className={`${styles.loadingOverlay} ${hidden ? styles.loadingOverlayHidden : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className={styles.loadingPanel}>
        <p className={styles.loadingTitle}>Loading BMW B47D20B GLB assembly</p>
        <div className={styles.loadingMeta}>
          <span>{Math.round(safeProgress)}%</span>
          <span>
            {loaded}/{total || 10} parts
          </span>
        </div>
        <div className={styles.progressTrack}>
          <div className={styles.progressFill} style={{ width: `${safeProgress}%` }} />
        </div>
      </div>
    </div>
  );
}
