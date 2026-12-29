import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFilm } from "@fortawesome/free-solid-svg-icons";
import styles from "../styles/ContextualHint.module.css";
import { useToastContext } from "../contexts/ToastContext";
import { errorCode, explainError } from "../utils/errors";
import { PlayheadProgress } from "./PlayheadProgress";

const CAUSES: Record<string, string> = {
  ERROR_FILE_NOT_FOUND: "app.clips.creator.errorFileNotFound",
  ERROR_INSUFFICIENT_SPACE: "app.clips.creator.errorInsufficientSpace",
  ERROR_NO_WRITE_ACCESS: "app.clips.creator.errorNoWriteAccess",
  ERROR_RECEIVED_VIDEO_CHANGED: "app.video.receivedVideoChanged",
};

interface MissingClipFilesProps {
  projectId: number;
  /** How many of the project's clips have no video file. */
  count: number;
  onClipsChanged: () => void;
}

/** Clips from an old session file have their times but no video; this band cuts them. */
export const MissingClipFiles: React.FC<MissingClipFilesProps> = ({ projectId, count, onClipsChanged }) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToastContext();
  const [progress, setProgress] = useState<{ current: number; total: number; percent: number } | null>(null);
  const current = useRef(0);

  useEffect(() => {
    window.electronAPI.onClipFilesProgress(data => {
      if (data.projectId !== projectId) return;
      setProgress(data.progress);
      const next = data.progress?.current ?? 0;
      // The clip before this one just got its file, or the run ended.
      if (next !== current.current && next !== 1) onClipsChanged();
      current.current = next;
    });
    return () => window.electronAPI.removeAllListeners("clip-files-progress");
  }, [projectId, onClipsChanged]);

  const cutFiles = async () => {
    setProgress({ current: 1, total: count, percent: 0 });
    try {
      const { cut, failed, error } = await window.electronAPI.cutClipFiles(projectId);
      if (cut > 0) showSuccess(t("app.clips.cutFiles.done", { count: cut }));
      if (failed > 0) {
        const cause = error && CAUSES[error];
        showError([t("app.clips.cutFiles.failed", { count: failed }), cause && t(cause)].filter(Boolean).join(" "));
      }
    } catch (error) {
      // Coming back to a project that is still being cut: its progress shows up here.
      if (errorCode(error) === "ERROR_CLIP_FILES_RUNNING") return;
      console.error("Error cutting clip files:", error);
      showError(explainError(t("app.clips.cutFiles.failed", { count }), error));
      setProgress(null);
    }
  };

  if (!progress && count === 0) return null;
  const label = progress
    ? t("app.clips.cutFiles.progress", { current: progress.current, total: progress.total })
    : t("app.clips.cutFiles.missing", { count });

  return (
    <div>
      <div className={styles.hint}>
        <FontAwesomeIcon icon={faFilm} className={styles.icon} />
        <p className={styles.message} role="status">{label}</p>
        <button
          type="button"
          className={styles.action}
          onClick={progress ? () => window.electronAPI.cancelClipFiles(projectId) : cutFiles}
        >
          {progress ? t("app.buttons.cancel") : t("app.clips.cutFiles.action")}
        </button>
      </div>
      {progress && <PlayheadProgress value={(progress.current - 1 + progress.percent / 100) / progress.total} label={label} />}
    </div>
  );
};
