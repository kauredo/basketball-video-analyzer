import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faXmark } from "@fortawesome/free-solid-svg-icons";
import styles from "../styles/YouTubeImport.module.css";
import { errorCode } from "../utils/errors";

interface YouTubeImportProps {
  onVideoDownloaded: (filePath: string) => void;
}

export const YouTubeImport: React.FC<YouTubeImportProps> = ({
  onVideoDownloaded,
}) => {
  const { t } = useTranslation();
  const [url, setUrl] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.electronAPI.onYoutubeDownloadProgress(data => {
      setProgress(data.percent);
    });

    return () => {
      window.electronAPI.removeAllListeners("youtube-download-progress");
    };
  }, []);

  const handleDownload = async () => {
    if (!url.trim()) return;

    setError(null);
    setIsDownloading(true);
    setProgress(0);

    try {
      const result = await window.electronAPI.downloadYoutubeVideo(url.trim());
      if (result.success) {
        setUrl("");
        onVideoDownloaded(result.filePath);
      }
    } catch (err) {
      const code = errorCode(err);
      if (code === "DOWNLOAD_CANCELLED") {
        // The user asked for this; nothing to report.
      } else if (code === "INVALID_YOUTUBE_URL") {
        setError(t("app.projects.youtubeInvalidUrl"));
      } else {
        setError(t("app.projects.youtubeDownloadError"));
      }
    } finally {
      setIsDownloading(false);
      setProgress(0);
    }
  };

  const headingId = "youtube-import-heading";
  const disclaimerId = "youtube-import-disclaimer";

  return (
    <div className={styles.youtubeSection}>
      <svg className={styles.icon} viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
        <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
      </svg>
      <div className={styles.body}>
        <h4 id={headingId}>{t("app.projects.youtubeImport")}</h4>
        <p id={disclaimerId} className={styles.disclaimer}>{t("app.projects.youtubeDisclaimer")}</p>
        <div className={styles.inputRow}>
          <input
            type="url"
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={e => {
              e.stopPropagation();
              if (e.key === "Enter") handleDownload();
            }}
            placeholder={t("app.projects.youtubeUrlPlaceholder")}
            className={styles.urlInput}
            disabled={isDownloading}
            aria-labelledby={headingId}
            aria-describedby={disclaimerId}
          />
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading || !url.trim()}
            className={styles.downloadBtn}
          >
            {isDownloading && <FontAwesomeIcon icon={faSpinner} spin />}
            {isDownloading ? t("app.projects.youtubeDownloading") : t("app.projects.youtubeDownload")}
          </button>
        </div>
        {isDownloading && (
          <div
            className={styles.progressSection}
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className={styles.progressBar}>
              <div className={styles.progressFill} style={{ width: `${progress}%` }} />
            </div>
            <span className={styles.progressText}>{Math.round(progress)}%</span>
            <button
              type="button"
              onClick={() => window.electronAPI.cancelYoutubeDownload()}
              className={styles.cancelBtn}
            >
              <FontAwesomeIcon icon={faXmark} />
              {t("app.buttons.cancel")}
            </button>
          </div>
        )}
        {error && <p className={styles.errorText} role="alert">{error}</p>}
      </div>
    </div>
  );
};
