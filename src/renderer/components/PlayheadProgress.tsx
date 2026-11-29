import React from "react";
import styles from "../styles/PlayheadProgress.module.css";

interface PlayheadProgressProps {
  /** 0-1; null or NaN when the amount done is unknown. */
  value: number | null;
  label: string;
  /** Read out in place of a percent, e.g. "32:33 of video done". */
  valueText?: string;
}

/** The brand's progress shape: a 4px bar and a playhead whose position is the progress. */
export const PlayheadProgress: React.FC<PlayheadProgressProps> = ({ value, label, valueText }) => {
  const known = value != null && Number.isFinite(value);
  const pos = known ? Math.min(1, Math.max(0, value)) : null;

  return (
    <div
      className={`${styles.progress} ${pos === null ? styles.indeterminate : ""}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pos === null ? undefined : Math.round(pos * 100)}
      aria-valuetext={valueText}
    >
      <span
        className={styles.playhead}
        style={pos === null ? undefined : { left: `${pos * 100}%` }}
      />
    </div>
  );
};

export default PlayheadProgress;
