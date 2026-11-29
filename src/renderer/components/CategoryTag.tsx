import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import styles from "../styles/CategoryTag.module.css";

interface CategoryTagProps {
  /** The category's own colour: data, shown only in the square. */
  color: string;
  name: string;
  parentName?: string | null;
  onRemove?: () => void;
  removeLabel?: string;
}

/** A category as an 8px square plus "Parent › Name" in the UI's text colour. */
export const CategoryTag: React.FC<CategoryTagProps> = ({
  color,
  name,
  parentName,
  onRemove,
  removeLabel,
}) => (
  <span className={styles.tag} title={parentName ? `${parentName} › ${name}` : name}>
    <span className={styles.swatch} style={{ background: color }} aria-hidden="true" />
    {parentName && (
      <>
        <span className={styles.parent}>{parentName}</span>
        <span className={styles.sep} aria-hidden="true">
          ›
        </span>
        <span className={styles.srOnly}>, </span>
      </>
    )}
    <span className={styles.name}>{name}</span>
    {onRemove && (
      <button type="button" className={styles.remove} onClick={onRemove} aria-label={removeLabel}>
        <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
      </button>
    )}
  </span>
);
