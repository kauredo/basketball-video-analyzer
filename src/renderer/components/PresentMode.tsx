import React, { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import styles from "../styles/PresentMode.module.css";
import { Clip } from "../../types/global";
import { formatVideoSrc } from "../utils/paths";
import { findCategory, parseIds, type CategoryNode } from "../utils/clipFilters";
import { IDLE_MS, progressSegments, segmentGapPx } from "../utils/presentProgress";
import { chipInk } from "../utils/chipInk";
import { useFocusTrap } from "../hooks/useFocusTrap";

/** Each half of the fade through black between clips. */
const FADE_MS = 160;

interface PresentModeProps {
  clips: Clip[];
  categories: CategoryNode[];
  onClose: () => void;
  /** The clip's file couldn't be played. */
  onVideoError?: () => void;
}

export const PresentMode: React.FC<PresentModeProps> = ({
  clips,
  categories,
  onClose,
  onVideoError,
}) => {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  // Hidden controls stay in the tab order, so Tab must not leave the overlay.
  const trapRef = useFocusTrap(true);
  const idleTimer = useRef<number>();
  const [currentIndex, setCurrentIndex] = useState(0);
  // What is on screen. It catches up with currentIndex at black.
  const [displayIndex, setDisplayIndex] = useState(0);
  const [fading, setFading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [clipFraction, setClipFraction] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);

  const currentClip = clips[displayIndex];
  // Play on a clip card opens just that clip, which has nothing to step through.
  const single = clips.length === 1;

  useEffect(() => {
    if (currentIndex === displayIndex) {
      // Next then Previous inside one fade lands back here with the stage still black.
      setFading(false);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplayIndex(currentIndex);
      return;
    }
    setFading(true);
    const timer = window.setTimeout(() => {
      setDisplayIndex(currentIndex);
      setFading(false);
    }, FADE_MS);
    return () => window.clearTimeout(timer);
  }, [currentIndex, displayIndex]);

  // Subcategories live under their parent, so look in both levels.
  const getClipCategories = useCallback(
    (clip: Clip): CategoryNode[] =>
      parseIds(clip.categories)
        .map(id => findCategory(categories, id))
        .filter((cat): cat is CategoryNode => cat !== undefined),
    [categories],
  );

  const goToNext = useCallback(() => {
    setCurrentIndex(prev => (prev < clips.length - 1 ? prev + 1 : prev));
  }, [clips.length]);

  const goToPrev = useCallback(() => {
    setCurrentIndex(prev => (prev > 0 ? prev - 1 : prev));
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
    } else {
      video.pause();
    }
  }, []);

  const wake = useCallback(() => {
    setControlsVisible(true);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setControlsVisible(false), IDLE_MS);
  }, []);

  useEffect(() => {
    wake();
    window.addEventListener("keydown", wake, true);
    return () => {
      window.removeEventListener("keydown", wake, true);
      window.clearTimeout(idleTimer.current);
    };
  }, [wake]);

  // Each clip shows its caption for a moment, auto-advance included.
  useEffect(() => {
    wake();
  }, [displayIndex, wake]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setClipFraction(0);
    video.load();
    video.play().catch(() => {
      // Autoplay can be interrupted; ignore
    });
  }, [displayIndex]);

  const handleEnded = useCallback(() => {
    // During a fade the clip on screen is not the current one; advancing
    // from it would skip the clip the fade is heading to.
    if (!autoAdvance || currentIndex !== displayIndex) return;
    if (currentIndex < clips.length - 1) {
      goToNext();
    } else {
      setIsPlaying(false);
    }
  }, [autoAdvance, currentIndex, displayIndex, clips.length, goToNext]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // The game video listens on document: Space would play it underneath, and
      // M would open the clip form. Tab goes on to the focus trap.
      if (e.key !== "Tab") e.stopPropagation();
      switch (e.key) {
        case "Escape":
          onClose();
          break;
        case " ":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowRight":
          e.preventDefault();
          goToNext();
          break;
        case "ArrowLeft":
          e.preventDefault();
          goToPrev();
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [onClose, togglePlay, goToNext, goToPrev]);

  if (!currentClip) {
    return null;
  }

  const counter = t("app.present.clipCounter", {
    current: displayIndex + 1,
    total: clips.length,
  });
  // Split around the number so it can print in paper while the words stay muted.
  const [counterBefore, counterAfter = ""] = t("app.present.clipCounter", {
    current: "{n}",
    total: clips.length,
  }).split("{n}");
  const exitLabel = t(single ? "app.buttons.close" : "app.present.exit");
  const playLabel = isPlaying ? t("app.buttons.pause") : t("app.buttons.play");

  // The clip library sets container-type: inline-size, which makes it the
  // containing block for fixed descendants. Portal to body so inset: 0
  // resolves against the viewport instead of the side panel.
  return createPortal(
    <div
      ref={trapRef}
      className={styles.presentMode}
      role="dialog"
      aria-modal="true"
      aria-labelledby="present-clip-title"
      data-idle={controlsVisible ? undefined : ""}
      onPointerMove={wake}
      // A mouse click leaves focus where it was: a clicked button would turn
      // focus-visible on the next arrow key and pin the controls on screen.
      onMouseDown={e => {
        if ((e.target as Element).closest("button")) e.preventDefault();
      }}
    >
      <button
        type="button"
        className={`${styles.iconBtn} ${styles.exitBtn}`}
        onClick={onClose}
        aria-label={exitLabel}
        title={exitLabel}
      >
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      {/* Opening focus lands here, not on Exit: a focused Exit turns
          focus-visible on the first arrow key and would never hide. */}
      <div className={styles.stage} tabIndex={-1} data-autofocus data-fading={fading || undefined}>
        <div className={styles.frame}>
          <video
            ref={videoRef}
            className={styles.video}
            src={formatVideoSrc(currentClip.output_path)}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={handleEnded}
            onError={onVideoError}
            onTimeUpdate={e => {
              const video = e.currentTarget;
              setClipFraction(video.currentTime / video.duration);
            }}
            autoPlay
          />
        </div>

        <div
          className={styles.progress}
          style={{ gap: segmentGapPx(clips.length) }}
          role="progressbar"
          aria-label={counter}
          aria-valuemin={1}
          aria-valuemax={clips.length}
          aria-valuenow={displayIndex + 1}
        >
          {progressSegments(clips.length, displayIndex, clipFraction).map((segment, i) => (
            <span key={i} className={`${styles.segment} ${styles[segment.state]}`}>
              {segment.state === "current" && (
                <span className={styles.segmentFill} style={{ width: `${segment.fill * 100}%` }} />
              )}
            </span>
          ))}
        </div>

        <div className={styles.caption}>
          <div className={styles.captionLine}>
            {!single && (
              <p className={styles.counter}>
                {counterBefore}
                <span className={styles.counterNumber}>{displayIndex + 1}</span>
                {counterAfter}
              </p>
            )}
            {getClipCategories(currentClip).map(category => (
              <span
                key={category.id}
                className={styles.categoryChip}
                style={{ backgroundColor: category.color, color: chipInk(category.color) }}
              >
                {category.name}
              </span>
            ))}
          </div>
          <h2 id="present-clip-title" className={styles.clipTitle}>{currentClip.title}</h2>

          <div className={styles.controlStack}>
            <div className={styles.controls}>
              {!single && (
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={goToPrev}
                  disabled={currentIndex === 0}
                  title={t("app.present.previous")}
                  aria-label={t("app.present.previous")}
                >
                  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                    <path d="M6 5v14" stroke="currentColor" strokeWidth="2" />
                    <path d="M19 5.5v13L9 12z" fill="currentColor" />
                  </svg>
                </button>
              )}
              <button
                type="button"
                className={styles.iconBtn}
                onClick={togglePlay}
                title={playLabel}
                aria-label={playLabel}
              >
                {isPlaying ? (
                  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" className={styles.pauseIcon}>
                    <rect x="6" y="4" width="4" height="16" />
                    <rect x="14" y="4" width="4" height="16" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                    <path d="M7 4.5v15L19 12z" fill="currentColor" />
                  </svg>
                )}
              </button>
              {!single && (
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={goToNext}
                  disabled={currentIndex === clips.length - 1}
                  title={t("app.present.next")}
                  aria-label={t("app.present.next")}
                >
                  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                    <path d="M18 5v14" stroke="currentColor" strokeWidth="2" />
                    <path d="M5 5.5v13L15 12z" fill="currentColor" />
                  </svg>
                </button>
              )}
            </div>
            {!single && (
              <button
                type="button"
                role="switch"
                aria-checked={autoAdvance}
                className={styles.switch}
                onClick={() => setAutoAdvance(prev => !prev)}
              >
                {t("app.present.autoAdvance")}
                <span aria-hidden="true" className={styles.switchTrack}>
                  <span className={styles.switchKnob} />
                </span>
                <span aria-hidden="true" className={styles.switchState}>
                  {t(autoAdvance ? "app.present.on" : "app.present.off")}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
