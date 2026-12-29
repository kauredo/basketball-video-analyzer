import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBug,
  faLightbulb,
  faComment,
  faSpinner,
  faPaperPlane,
} from "@fortawesome/free-solid-svg-icons";
import styles from "../styles/FeedbackModal.module.css";
import { useToastContext } from "../contexts/ToastContext";

const FEEDBACK_URL = "https://bva-feedback.kauredo.workers.dev/feedback";
const DESC_MAX = 2000;

type FeedbackType = "bug" | "feature" | "feedback";

interface FeedbackModalProps {
  /** The open video, whose format goes with the report. */
  videoPath: string | null;
  onClose: () => void;
}

const TYPE_ICONS = { bug: faBug, feature: faLightbulb, feedback: faComment };

const SELECTED_CLASS: Record<FeedbackType, string> = {
  bug: styles.selectedBug,
  feature: styles.selectedFeature,
  feedback: styles.selectedFeedback,
};

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ videoPath, onClose }) => {
  const { t } = useTranslation();
  const { showSuccess, showError, showWarning } = useToastContext();
  const [type, setType] = useState<FeedbackType>("bug");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [emailInvalid, setEmailInvalid] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!videoPath) return;
    let current = true;
    window.electronAPI.getVideoFormat(videoPath).then(
      format => { if (current) setVideo(format); },
      error => console.error("Could not read the video's format:", error),
    );
    return () => { current = false; };
  }, [videoPath]);

  const electron = navigator.userAgent.match(/Electron\/[\d.]+/)?.[0] || "Electron";
  const systemInfo = [navigator.platform, electron, video].filter(Boolean).join(" | ");

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) return;
    if (emailRef.current && !emailRef.current.checkValidity()) {
      setEmailInvalid(true);
      emailRef.current.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(FEEDBACK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title: title.trim(),
          description: description.trim(),
          appVersion: navigator.userAgent.match(/basketball-video-analyzer\/([\d.]+)/)?.[1] || "unknown",
          os: navigator.platform,
          // Not `process.platform`: `process` is undefined in the renderer, and
          // reading it threw before the request went out.
          platform: window.electronAPI.platform,
          ...(video && { video }),
          ...(email && { email }),
        }),
      });

      if (!res.ok) throw new Error("Failed");

      // The worker files the report even when it can't pass the address on.
      const { emailSent } = await res.json().catch(() => ({}));
      if (email && !emailSent) showWarning(t("app.feedback.emailNotSent"));
      else showSuccess(t("app.feedback.submitSuccess"));
      onClose();
    } catch {
      showError(t("app.feedback.submitError"));
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = title.trim().length > 0 && description.trim().length > 0 && !submitting;
  const descRemaining = DESC_MAX - description.length;

  return (
    <div className={styles.feedbackForm}>
      <div className={styles.formGroup}>
        <label>{t("app.feedback.type")}</label>
        <div className={styles.typeSelector}>
          {(["bug", "feature", "feedback"] as FeedbackType[]).map((t_) => (
            <button
              key={t_}
              type="button"
              className={`${styles.typeButton} ${type === t_ ? SELECTED_CLASS[t_] : ""}`}
              onClick={() => setType(t_)}
              aria-pressed={type === t_}
            >
              <FontAwesomeIcon icon={TYPE_ICONS[t_]} />
              {t(`app.feedback.types.${t_}`)}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="feedback-summary">{t("app.feedback.titleLabel")}</label>
        <input
          id="feedback-summary"
          type="text"
          className={styles.titleInput}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t(`app.feedback.titlePlaceholder_${type}`)}
          maxLength={100}
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="feedback-desc">{t("app.feedback.descriptionLabel")}</label>
        <textarea
          id="feedback-desc"
          className={styles.descriptionInput}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t(`app.feedback.descriptionPlaceholder_${type}`)}
          maxLength={DESC_MAX}
        />
        <div className={`${styles.charCount} ${descRemaining < 200 ? styles.charCountWarn : ""}`}>
          {description.length}/{DESC_MAX}
        </div>
      </div>

      {type === "bug" && (
        <div className={styles.typeHint}>{t("app.feedback.hint_bug")}</div>
      )}

      <div className={styles.formGroup}>
        <label htmlFor="feedback-email">{t("app.feedback.emailLabel")}</label>
        <input
          ref={emailRef}
          id="feedback-email"
          type="email"
          className={styles.titleInput}
          value={email}
          onChange={(e) => {
            // An email input hands over its value already trimmed.
            setEmail(e.target.value);
            setEmailInvalid(false);
          }}
          maxLength={254}
          aria-invalid={emailInvalid}
          aria-describedby="feedback-email-hint"
        />
        <div
          id="feedback-email-hint"
          className={`${styles.typeHint} ${emailInvalid ? styles.emailError : ""}`}
          role={emailInvalid ? "alert" : undefined}
        >
          {t(emailInvalid ? "app.feedback.emailInvalid" : "app.feedback.emailHint")}
        </div>
      </div>

      <div className={styles.footer}>
        <div className={styles.systemInfo}>
          {t("app.feedback.systemInfoNote")}: {systemInfo}
        </div>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={onClose}
          >
            {t("app.buttons.cancel")}
          </button>
          <button
            type="button"
            className={styles.submitBtn}
            onClick={handleSubmit}
            disabled={!canSubmit}
          >
            {submitting ? (
              <FontAwesomeIcon icon={faSpinner} spin />
            ) : (
              <FontAwesomeIcon icon={faPaperPlane} />
            )}
            {submitting ? t("app.feedback.submitting") : t("app.feedback.submit")}
          </button>
        </div>
      </div>
    </div>
  );
};
