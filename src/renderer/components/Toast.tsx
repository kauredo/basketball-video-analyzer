import React, { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCheckCircle,
  faExclamationCircle,
  faInfoCircle,
  faTimes,
} from "@fortawesome/free-solid-svg-icons";
import styles from "../styles/Toast.module.css";

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

interface ToastProps {
  message: string;
  type: ToastType;
  duration?: number;
  action?: ToastAction;
  onClose: () => void;
}

/** Success, warning and info leave after this; errors stay until closed. */
const AUTO_DISMISS_MS = 4000;
const EXIT_MS = 200;

export const Toast: React.FC<ToastProps> = ({
  message,
  type,
  duration,
  action,
  onClose,
}) => {
  const { t } = useTranslation();
  const [closing, setClosing] = useState(false);
  // The container passes a new onClose every render; the timers keep the latest.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const beginClose = useCallback(() => {
    setClosing(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => onCloseRef.current(), reduce ? 0 : EXIT_MS);
  }, []);

  useEffect(() => {
    const ms = duration ?? (type === "error" ? null : AUTO_DISMISS_MS);
    if (ms === null) return;
    const timer = setTimeout(beginClose, ms);
    return () => clearTimeout(timer);
  }, [duration, type, beginClose]);

  const getIcon = () => {
    switch (type) {
      case "success":
        return faCheckCircle;
      case "error":
        return faExclamationCircle;
      case "warning":
        return faExclamationCircle;
      case "info":
      default:
        return faInfoCircle;
    }
  };

  return (
    <div
      className={`${styles.toast} ${styles[type]}`}
      role={type === "error" ? "alert" : "status"}
      data-closing={closing || undefined}
    >
      <div className={styles.toastContent}>
        <FontAwesomeIcon icon={getIcon()} className={styles.toastIcon} />
        <span className={styles.toastMessage}>{message}</span>
        {action && (
          <button
            type="button"
            className={styles.toastAction}
            onClick={() => {
              action.onClick();
              beginClose();
            }}
          >
            {action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={beginClose}
        className={styles.toastClose}
        aria-label={t("app.buttons.close")}
      >
        <FontAwesomeIcon icon={faTimes} />
      </button>
    </div>
  );
};

interface ToastContainerProps {
  toasts: Array<{
    id: string;
    message: string;
    type: ToastType;
    duration?: number;
    action?: ToastAction;
  }>;
  onRemoveToast: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onRemoveToast,
}) => {
  return (
    <div className={styles.toastContainer}>
      {toasts.map(toast => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
          action={toast.action}
          onClose={() => onRemoveToast(toast.id)}
        />
      ))}
    </div>
  );
};
