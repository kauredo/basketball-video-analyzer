import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLightbulb, faTimes } from "@fortawesome/free-solid-svg-icons";
import styles from "../styles/ContextualHint.module.css";

interface ContextualHintProps {
  hintId: string;
  message: string;
  /** A text button before the dismiss button, e.g. the donation nudge's "Buy a coffee". */
  action?: { label: string; onClick: () => void };
  /** Runs after the hint is dismissed and remembered. */
  onDismiss?: () => void;
}

export const ContextualHint: React.FC<ContextualHintProps> = ({
  hintId,
  message,
  action,
  onDismiss,
}) => {
  const { t } = useTranslation();
  const storageKey = `hint-dismissed-${hintId}`;
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === "true";
    } catch {
      return false;
    }
  });

  if (dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(storageKey, "true");
    } catch {
      // Silently fail
    }
    onDismiss?.();
  };

  return (
    <div className={styles.hint} role="status">
      <FontAwesomeIcon icon={faLightbulb} className={styles.icon} />
      <p className={styles.message}>{message}</p>
      {action && (
        <button type="button" className={styles.action} onClick={action.onClick}>
          {action.label}
        </button>
      )}
      <button
        type="button"
        className={styles.dismiss}
        onClick={handleDismiss}
        aria-label={t("app.hints.dismiss")}
      >
        <FontAwesomeIcon icon={faTimes} />
      </button>
    </div>
  );
};
