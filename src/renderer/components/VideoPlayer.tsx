import React, {
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
  forwardRef,
  useImperativeHandle,
} from "react";
import { Trans, useTranslation } from "react-i18next";
import { useDismissableMenu } from "../hooks/useDismissableMenu";
import { usePresence } from "../hooks/usePresence";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlay,
  faPause,
  faVolumeHigh,
  faVolumeXmark,
  faFilm,
  faFolderOpen,
  faSearch,
  faClock,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import styles from "../styles/VideoPlayer.module.css";
import { Keycap } from "./Keycap";
import { Mark } from "./Mark";
import { NetKnots } from "./NetKnots";
import Chevron from "./Chevron";
import { isMacPlatform, keycapLabel, TRANSPORT_KEYS } from "../utils/keycaps";
import { liveDuration, markedRegion, markPhase } from "../utils/marking";
import { AnnotationReplayLayer } from "./AnnotationReplayLayer";
import { AnnotationTimingPopover } from "./AnnotationTimingControl";
import { formatVideoSrc } from "../utils/paths";
import { TelestrationLayer } from "./TelestrationLayer";
import {
  TelestrationShape,
  shapesToPngDataUrl,
  REPLAY_SECONDS_OPTIONS,
  DEFAULT_REPLAY_SECONDS,
} from "../utils/telestration";
import { useToastContext } from "../contexts/ToastContext";
import { loadPref, savePref, STORAGE_KEYS } from "../utils/storage";
import {
  Annotation,
  AnnotationTiming,
  Clip,
  ClipDrawingImage,
  ClipDrawings,
} from "../../types/global";
import { errorCode, withCause } from "../utils/errors";
import { savedDrawingsKey, selectSavedDrawings } from "../../shared/clipDrawings";
import { projectPlaybackKey, resumePosition } from "../utils/projectPlayback";
import { useClipDrawingSync } from "../hooks/useClipDrawingSync";

const mac = isMacPlatform(navigator.platform);
const transportKey = (name: keyof typeof TRANSPORT_KEYS) =>
  keycapLabel(TRANSPORT_KEYS[name].mods, TRANSPORT_KEYS[name].key, mac);

interface Skip {
  key: keyof typeof TRANSPORT_KEYS;
  text: string;
  title: string;
  run: () => void;
}

interface VideoPlayerProps {
  videoPath: string | null;
  projectId?: number;
  recordingId?: number;
  startAt?: number | null;
  firstRecording?: boolean;
  onTimeUpdate: (currentTime: number) => void;
  onDurationChange: (duration: number) => void;
  markInTime: number | null;
  markOutTime: number | null;
  onMarkIn: () => void;
  onMarkOut: () => void;
  onClearMarks: () => void;
  onQuickTag?: (keyNumber: number) => void;
  /** The project's clips, kept in step with the saved drawings. */
  clips: Clip[];
  onClipsUpdated: () => void;
  /** Picks the file again when a received video changed in its shared folder. */
  onLocate?: () => void;
  /** Makes a playable copy of a video the player refused. */
  onConvert?: () => void;
  /** Bumped after Locate video: a new URL, so Chromium does not reuse the refused response for the same path. */
  reloadToken?: number;
  /** The empty well's Select Project button. */
  onOpenProjects?: () => void;
}

interface VideoPlayerRef {
  seekTo: (time: number) => void;
  pause: () => void;
  getOverlay: () => string | null;
  getClipDrawings: (start: number, end: number) => ClipDrawings;
}

export const VideoPlayer = forwardRef<VideoPlayerRef, VideoPlayerProps>(
  (
    {
      videoPath,
      projectId,
      recordingId,
      startAt,
      firstRecording,
      onTimeUpdate,
      onDurationChange,
      markInTime,
      markOutTime,
      onMarkIn,
      onMarkOut,
      onClearMarks,
      onQuickTag,
      clips,
      onClipsUpdated,
      onLocate,
      onConvert,
      reloadToken = 0,
      onOpenProjects,
    },
    ref
  ) => {
    const { t } = useTranslation();
    const { showSuccess, showError, showWarning } = useToastContext();
    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const timeSearchInputRef = useRef<HTMLInputElement>(null);
    const [drawMode, setDrawMode] = useState(false);
    const [shapes, setShapes] = useState<TelestrationShape[]>([]);
    const [savingStill, setSavingStill] = useState(false);
    const [savedAnnotations, setSavedAnnotations] = useState<Annotation[]>([]);
    // What savedAnnotations (project and video) and the video's metadata were
    // loaded for. Both lag the props after a switch, and two projects can
    // share one video.
    const [annotationsFor, setAnnotationsFor] = useState<string | null>(null);
    const [metadataVideo, setMetadataVideo] = useState<string | null>(null);
    // Mirror shapes into a ref so getOverlay() always reads the latest drawing
    // regardless of how the imperative handle is memoized.
    const shapesRef = useRef(shapes);
    shapesRef.current = shapes;
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(() => loadPref(STORAGE_KEYS.VIDEO_VOLUME, 1));
    const [playbackRate, setPlaybackRate] = useState(() => loadPref(STORAGE_KEYS.VIDEO_RATE, 1));
    const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showVolumeMenu, setShowVolumeMenu] = useState(false);
  const [showReplayMenu, setShowReplayMenu] = useState(false);
  const volumeMenu = usePresence(showVolumeMenu, 120);
  const speedMenu = usePresence(showSpeedMenu, 120);
  const replayMenu = usePresence(showReplayMenu, 120);

  const speedControlRef = useRef<HTMLDivElement>(null);
  const volumeControlRef = useRef<HTMLDivElement>(null);
  const replayControlRef = useRef<HTMLDivElement>(null);
  const [editingTimingId, setEditingTimingId] = useState<number | null>(null);
  const timingTriggerRef = useRef<HTMLButtonElement>(null);
  const closeTimingPopover = useCallback(() => setEditingTimingId(null), []);

  // Refs rather than class-name lookups: a CSS-module hash is a styling
  // identifier and nothing ties its shape to this behaviour.
  useDismissableMenu(
    showSpeedMenu || showVolumeMenu || showReplayMenu,
    useCallback(() => {
      setShowSpeedMenu(false);
      setShowVolumeMenu(false);
      setShowReplayMenu(false);
    }, []),
    [speedControlRef, volumeControlRef, replayControlRef],
  );
    const [keyBindings, setKeyBindings] = useState({
      markInKey: "z",
      markOutKey: "m",
    });
    const [videoError, setVideoError] = useState<string | null>(null);
    // The error is a received video that changed in its shared folder: offer Locate video.
    const [receivedChanged, setReceivedChanged] = useState(false);
    const [replayEnabled, setReplayEnabled] = useState(() =>
      loadPref(STORAGE_KEYS.ANNOTATION_REPLAY, true)
    );
    const [replaySeconds, setReplaySeconds] = useState(() => {
      const stored = loadPref(
        STORAGE_KEYS.ANNOTATION_REPLAY_SECONDS,
        DEFAULT_REPLAY_SECONDS
      );
      return REPLAY_SECONDS_OPTIONS.includes(stored)
        ? stored
        : DEFAULT_REPLAY_SECONDS;
    });

    // A saved drawing as a native-resolution PNG, for burning into a clip.
    const renderClipDrawing = useCallback(
      (a: Annotation): ClipDrawingImage | null => {
        const video = videoRef.current;
        if (!video) return null;
        let shapes: TelestrationShape[];
        try {
          shapes = JSON.parse(a.data);
        } catch {
          return null;
        }
        const image = shapesToPngDataUrl(shapes, video.videoWidth, video.videoHeight);
        return image
          ? {
              image,
              timestamp: a.timestamp,
              seconds: a.display_seconds ?? replaySeconds,
              pause: a.pause_playback === true,
            }
          : null;
      },
      [replaySeconds]
    );

    const replayLabel = replayEnabled
      ? `${replaySeconds}s`
      : t("app.telestration.replayOff");

    const holdTimerRef = useRef<number | null>(null);
    const cursorTimerRef = useRef<number | null>(null);
    useEffect(() => () => {
      if (cursorTimerRef.current !== null) clearTimeout(cursorTimerRef.current);
    }, []);
    const releaseHold = useCallback(() => {
      if (holdTimerRef.current !== null) {
        clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    }, []);

    // Watch every frame rather than timeupdate, which fires only about four
    // times a second and would stop the video well past the drawing.
    useEffect(() => {
      const video = videoRef.current;
      if (!video || !isPlaying || !replayEnabled || drawMode) return;
      const pausing = savedAnnotations.filter(a => a.pause_playback);
      if (pausing.length === 0) return;

      let prev = video.currentTime;
      let frame = 0;
      const tick = () => {
        const now = video.currentTime;
        const from = prev;
        prev = now;
        // A seek moves currentTime at once but its event arrives later, so a
        // skip can look like playback crossing a drawing. video.seeking is set
        // synchronously, and real playback never covers a second in a frame.
        const crossed = !video.seeking && now > from && now - from < 1;
        const hits = crossed
          ? pausing.filter(a => a.timestamp > from && a.timestamp <= now)
          : [];
        if (hits.length > 0) {
          video.pause();
          const seconds = Math.max(
            ...hits.map(a => a.display_seconds ?? replaySeconds)
          );
          holdTimerRef.current = window.setTimeout(() => {
            holdTimerRef.current = null;
            video.play().catch(() => {});
          }, seconds * 1000);
          return;
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(frame);
    }, [isPlaying, replayEnabled, drawMode, savedAnnotations, replaySeconds]);

    // Playing, seeking, drawing or turning replay off during a hold means the
    // coach has taken over, so the automatic resume is dropped.
    useEffect(() => {
      const video = videoRef.current;
      if (!video) return;
      video.addEventListener("play", releaseHold);
      video.addEventListener("seeking", releaseHold);
      return () => {
        video.removeEventListener("play", releaseHold);
        video.removeEventListener("seeking", releaseHold);
        releaseHold();
      };
    }, [videoPath, videoError, drawMode, replayEnabled, releaseHold]);

    // null turns replay off and keeps the last duration for when it comes back.
    const selectReplay = (seconds: number | null) => {
      setReplayEnabled(seconds !== null);
      savePref(STORAGE_KEYS.ANNOTATION_REPLAY, seconds !== null);
      if (seconds !== null) {
        setReplaySeconds(seconds);
        drawingsEdited.current = true;
        savePref(STORAGE_KEYS.ANNOTATION_REPLAY_SECONDS, seconds);
      }
      setShowReplayMenu(false);
    };
    const [timeSearchValue, setTimeSearchValue] = useState("");
    const [timeSearchError, setTimeSearchError] = useState<string | null>(null);

    // Expose methods to parent component
    useImperativeHandle(ref, () => ({
      seekTo: (time: number) => {
        if (videoRef.current) {
          videoRef.current.currentTime = time;
          setCurrentTime(time);
        }
      },
      // A hold on a drawing has already paused the video and would resume it.
      pause: () => {
        releaseHold();
        videoRef.current?.pause();
      },
      // Current drawing as a native-resolution transparent PNG data URL, or
      // null if nothing is drawn. Used to burn annotations into exported clips.
      getOverlay: (): string | null => {
        const video = videoRef.current;
        if (!video) return null;
        return shapesToPngDataUrl(
          shapesRef.current,
          video.videoWidth,
          video.videoHeight
        );
      },
      // Saved drawings that show up inside a clip's range. These follow the
      // saved drawings whether or not replay is on, since turning replay off
      // would otherwise strip them from every clip.
      getClipDrawings: (start: number, end: number): ClipDrawings => {
        const shown = selectSavedDrawings(savedAnnotations, start, end, replaySeconds);
        const drawings = shown.map(renderClipDrawing);
        return {
          drawings: drawings.filter((d): d is ClipDrawingImage => d !== null),
          // A drawing that didn't render isn't in the file, so it can't be in
          // the key either; the sync will retry it.
          drawingsKey: savedDrawingsKey(
            shown.filter((_, i) => drawings[i] !== null),
            replaySeconds
          ),
        };
      },
    }));

    useEffect(() => {
      const loadKeyBindings = async () => {
        try {
          const bindings = await window.electronAPI.getKeyBindings();
          setKeyBindings(bindings);
        } catch (error) {
          console.error("Failed to load key bindings:", error);
        }
      };

      const handleKeyBindingsChanged = (newBindings: {
        markInKey: string;
        markOutKey: string;
      }) => {
        setKeyBindings(newBindings);
      };

      loadKeyBindings();
      window.electronAPI.onKeyBindingsChanged(handleKeyBindingsChanged);

      return () => {
        window.electronAPI.removeAllListeners("keyBindingsChanged");
      };
    }, []);

    const pauseVideo = () => {
      if (videoRef.current && isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    };

    const clearAndPlay = useCallback(() => {
      setShapes([]);
      setDrawMode(false);
      // play() rejects when a pause interrupts it, which is not an error here.
      videoRef.current?.play().catch(() => {});
    }, []);

    const closeDrawMode = useCallback(() => setDrawMode(false), []);

    const toggleDrawMode = () => {
      setDrawMode(prev => {
        const next = !prev;
        if (next) pauseVideo();
        return next;
      });
    };

    const handleSaveStill = useCallback(async () => {
      const video = videoRef.current;
      if (!video || !videoPath) return;
      const overlay = shapesToPngDataUrl(
        shapes,
        video.videoWidth,
        video.videoHeight
      );
      if (!overlay) return;
      setSavingStill(true);
      try {
        const result = await window.electronAPI.exportAnnotatedFrame({
          inputPath: videoPath,
          time: video.currentTime,
          overlayImage: overlay,
        });
        if (result?.filePath) {
          showSuccess(t("app.telestration.savedStill"));
        }
      } catch (error) {
        console.error("Error saving annotated still:", error);
        showError(errorCode(error) === "ERROR_RECEIVED_VIDEO_CHANGED"
          ? t("app.video.receivedVideoChanged")
          : withCause(t("app.telestration.saveStillError"), error));
      } finally {
        setSavingStill(false);
      }
    }, [shapes, videoPath, showSuccess, showError, t]);

    const loadAnnotations = useCallback(async () => {
      if (!projectId || !videoPath) {
        setSavedAnnotations([]);
        setAnnotationsFor(null);
        return;
      }
      try {
        setSavedAnnotations(
          await window.electronAPI.getAnnotations(projectId, videoPath)
        );
        setAnnotationsFor(`${projectId}|${videoPath}`);
      } catch (error) {
        console.error("Failed to load annotations:", error);
      }
    }, [projectId, videoPath]);

    useEffect(() => {
      loadAnnotations();
    }, [loadAnnotations]);

    // Clips also catch up with their drawings when a project opens or a file is
    // cut. That isn't news to the coach, so only their own edits are announced.
    const drawingsEdited = useRef(false);
    useEffect(() => {
      drawingsEdited.current = false;
    }, [projectId, videoPath]);

    const handleClipSyncFinished = useCallback(
      (updated: number, failed: number) => {
        if (updated > 0) {
          if (drawingsEdited.current) {
            showSuccess(t("app.telestration.clipsUpdated", { count: updated }));
            drawingsEdited.current = false;
          }
          onClipsUpdated();
        }
        if (failed > 0) showWarning(t("app.telestration.clipsUpdateFailed", { count: failed }));
      },
      [showSuccess, showWarning, t, onClipsUpdated]
    );

    const projectClips = useMemo(
      () => clips.filter(clip => clip.project_id === projectId),
      [clips, projectId]
    );

    useClipDrawingSync({
      videoPath,
      clips: projectClips,
      annotations: savedAnnotations,
      ready:
        annotationsFor === `${projectId}|${videoPath}` && metadataVideo === videoPath,
      defaultSeconds: replaySeconds,
      renderDrawing: renderClipDrawing,
      onFinished: handleClipSyncFinished,
    });

    const handleSaveAnnotation = useCallback(async (
      timing: AnnotationTiming
    ) => {
      if (!projectId || !videoPath || shapes.length === 0) return;
      try {
        await window.electronAPI.createAnnotation({
          project_id: projectId,
          video_path: videoPath,
          timestamp: videoRef.current?.currentTime ?? 0,
          data: JSON.stringify(shapes),
          ...timing,
        });
        drawingsEdited.current = true;
        await loadAnnotations();
        showSuccess(t("app.telestration.savedAnnotation"));
      } catch (error) {
        console.error("Failed to save annotation:", error);
        showError(withCause(t("app.telestration.saveAnnotationError"), error));
      }
    }, [projectId, videoPath, shapes, loadAnnotations, showSuccess, showError, t]);

    const openAnnotation = (annotation: Annotation) => {
      try {
        const parsed = JSON.parse(annotation.data);
        if (!Array.isArray(parsed)) return;
        if (videoRef.current) {
          videoRef.current.pause();
          videoRef.current.currentTime = annotation.timestamp;
          setCurrentTime(annotation.timestamp);
          onTimeUpdate(annotation.timestamp);
          setIsPlaying(false);
        }
        setShapes(parsed as TelestrationShape[]);
        setDrawMode(true);
      } catch (error) {
        console.error("Failed to open annotation:", error);
      }
    };

    const updateAnnotationTiming = async (
      id: number,
      changes: AnnotationTiming
    ) => {
      try {
        await window.electronAPI.updateAnnotationTiming(id, changes);
        drawingsEdited.current = true;
        await loadAnnotations();
      } catch (error) {
        console.error("Failed to update annotation:", error);
        showError(withCause(t("app.telestration.saveAnnotationError"), error));
      }
    };

    const deleteAnnotationById = async (id: number) => {
      try {
        await window.electronAPI.deleteAnnotation(id);
        drawingsEdited.current = true;
        await loadAnnotations();
        showSuccess(t("app.telestration.deletedAnnotation"));
      } catch (error) {
        console.error("Failed to delete annotation:", error);
        showError(withCause(t("app.telestration.deleteAnnotationError"), error));
      }
    };

    useEffect(() => {
      const handleKeyPress = (e: KeyboardEvent) => {
        // Ignore keyboard shortcuts when user is typing in an input field
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLButtonElement ||
          (e.target as HTMLElement)?.isContentEditable
        ) {
          return;
        }

        const key = e.key.toLowerCase();

        if (key === keyBindings.markInKey) {
          e.preventDefault();
          onMarkIn();
        } else if (key === keyBindings.markOutKey) {
          e.preventDefault();
          pauseVideo();
          onMarkOut();
        } else if (key === " ") {
          e.preventDefault();
          togglePlay();
        } else if (key === "escape") {
          e.preventDefault();
          onClearMarks();
        } else if (key === "arrowright") {
          e.preventDefault();
          if (e.ctrlKey || e.metaKey) {
            // Ctrl/Cmd + Right Arrow = 1 minute forward
            skipTime(60);
          } else if (e.altKey) {
            // Alt + Right Arrow = 30 seconds forward
            skipTime(30);
          } else if (e.shiftKey) {
            stepFrame(1);
          } else {
            skipTime(5);
          }
        } else if (key === "arrowleft") {
          e.preventDefault();
          if (e.ctrlKey || e.metaKey) {
            // Ctrl/Cmd + Left Arrow = 1 minute backward
            skipTime(-60);
          } else if (e.altKey) {
            // Alt + Left Arrow = 30 seconds backward
            skipTime(-30);
          } else if (e.shiftKey) {
            stepFrame(-1);
          } else {
            skipTime(-5);
          }
        } else if (
          key >= "1" &&
          key <= "9" &&
          !e.metaKey &&
          !e.ctrlKey &&
          !e.altKey &&
          onQuickTag
        ) {
          // Unmodified digits only. Cmd/Ctrl+1 and +2 toggle the panels, and
          // without this guard they quick-tagged the clip on the way past.
          e.preventDefault();
          onQuickTag(parseInt(key, 10));
        }
      };

      document.addEventListener("keydown", handleKeyPress);
      return () => document.removeEventListener("keydown", handleKeyPress);
    }, [onMarkIn, onMarkOut, onClearMarks, onQuickTag, isPlaying, keyBindings]);

    // Calculate frame duration (assuming 30fps)
    const frameDuration = 1 / 30;

    const stepFrame = (direction: number) => {
      const video = videoRef.current;
      if (video) {
        // Pause the video if it's playing
        if (!video.paused) {
          video.pause();
          setIsPlaying(false);
        }

        const dur = Number.isFinite(video.duration) ? video.duration : duration;
        // Move one frame forward or backward
        const newTime = Math.max(
          0,
          Math.min(dur, video.currentTime + direction * frameDuration)
        );
        video.currentTime = newTime;
        setCurrentTime(newTime);
        onTimeUpdate(newTime);
      }
    };

    const playbackKey = projectId === undefined ? null : projectPlaybackKey(projectId, recordingId);
    const lastSavedSecond = useRef<number | null>(null);

    const savePlayback = (force = false) => {
      const video = videoRef.current;
      if (!playbackKey || !video || video.readyState < 1) return;
      const time = video.ended ? 0 : video.currentTime;
      const second = Math.floor(time);
      if (force || second !== lastSavedSecond.current) {
        savePref(playbackKey, time);
        lastSavedSecond.current = second;
      }
    };

    const handleTimeUpdate = () => {
      if (videoRef.current) {
        const time = videoRef.current.currentTime;
        setCurrentTime(time);
        onTimeUpdate(time);
        savePlayback();
      }
    };

    const handleLoadedMetadata = () => {
      if (videoRef.current) {
        // Video Chromium can't decode fires no error when the audio plays.
        if (videoRef.current.videoWidth === 0) {
          setVideoError(t("app.video.errorVideoFormat"));
          setReceivedChanged(false);
          return;
        }
        videoRef.current.volume = volume;
        videoRef.current.playbackRate = playbackRate;
        const dur = videoRef.current.duration;
        if (playbackKey) {
          const legacy = firstRecording && projectId !== undefined
            ? loadPref(projectPlaybackKey(projectId), 0)
            : 0;
          const start = resumePosition(startAt ?? loadPref(playbackKey, legacy), dur);
          if (start > 0) videoRef.current.currentTime = start;
          setCurrentTime(start);
          onTimeUpdate(start);
        }
        setDuration(dur);
        setMetadataVideo(videoPath);
        onDurationChange(dur);
        setVideoError(null);
      }
    };

    const handleVideoError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
      const video = e.currentTarget;
      const error = video.error;

      console.error("Video error:", error);
      console.error("Video path:", videoPath);
      console.error(
        "Formatted src:",
        videoPath ? formatVideoSrc(videoPath) : null
      );

      let errorMessage = t("app.video.loadingError");
      if (error) {
        switch (error.code) {
          case 1:
            errorMessage = t("app.video.errorVideoAborted");
            break;
          case 2:
            errorMessage = t("app.video.errorVideoNetwork");
            break;
          case 3:
            errorMessage = t("app.video.errorVideoDecoding");
            break;
          case 4:
            errorMessage = t("app.video.errorVideoFormat");
            break;
        }
      }
      setVideoError(errorMessage);
      setReceivedChanged(false);
      if (videoPath) {
        window.electronAPI.receivedVideoChanged(videoPath).then(changed => {
          if (!changed) return;
          setVideoError(t("app.video.receivedVideoChanged"));
          setReceivedChanged(true);
        });
      }
    };

    const togglePlay = () => {
      releaseHold();
      if (videoRef.current) {
        if (isPlaying) {
          videoRef.current.pause();
        } else {
          videoRef.current.play();
        }
        setIsPlaying(!isPlaying);
      }
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newTime = parseFloat(e.target.value);
      if (videoRef.current) {
        videoRef.current.currentTime = newTime;
        setCurrentTime(newTime);
        onTimeUpdate(newTime);
      }
    };

    const skipTime = (seconds: number) => {
      const video = videoRef.current;
      if (video) {
        const dur = Number.isFinite(video.duration) ? video.duration : duration;
        const newTime = Math.max(0, Math.min(dur, video.currentTime + seconds));
        video.currentTime = newTime;
        setCurrentTime(newTime);
        onTimeUpdate(newTime);
      }
    };

    const editingAnnotation = savedAnnotations.find(
      a => a.id === editingTimingId
    );

    const formatTime = (time: number): string => {
      const hours = Math.floor(time / 3600);
      const minutes = Math.floor((time % 3600) / 60);
      const seconds = Math.floor(time % 60);

      if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds
          .toString()
          .padStart(2, "0")}`;
      }
      return `${minutes}:${seconds.toString().padStart(2, "0")}`;
    };

    const parseTime = (timeString: string): number | null => {
      if (!timeString.trim()) return null;

      // Remove extra spaces and normalize
      const cleaned = timeString.trim();

      // Match patterns: HH:MM:SS, MM:SS, or just SS
      const timeRegex = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{1,2})$|^(\d{1,4})$/;
      const match = cleaned.match(timeRegex);

      if (!match) return null;

      let hours = 0,
        minutes = 0,
        seconds = 0;

      if (match[4]) {
        // Just seconds (e.g., "90" = 1:30)
        seconds = parseInt(match[4], 10);
      } else {
        // HH:MM:SS or MM:SS format
        if (match[1] !== undefined) {
          // HH:MM:SS format
          hours = parseInt(match[1], 10);
          minutes = parseInt(match[2], 10);
          seconds = parseInt(match[3], 10);
        } else {
          // MM:SS format
          minutes = parseInt(match[2], 10);
          seconds = parseInt(match[3], 10);
        }
      }

      // Validate ranges
      if (seconds >= 60 || minutes >= 60 || hours >= 24) {
        return null;
      }

      return hours * 3600 + minutes * 60 + seconds;
    };

    const handleTimeSearch = () => {
      setTimeSearchError(null);

      if (!timeSearchValue.trim()) {
        setTimeSearchError(t("app.video.timeSearch.enterTime"));
        return;
      }

      const targetTime = parseTime(timeSearchValue);

      if (targetTime === null) {
        setTimeSearchError(t("app.video.timeSearch.invalidFormat"));
        return;
      }

      if (targetTime > duration) {
        setTimeSearchError(t("app.video.timeSearch.timeExceedsVideo"));
        return;
      }

      if (videoRef.current) {
        videoRef.current.currentTime = targetTime;
        setCurrentTime(targetTime);
        onTimeUpdate(targetTime);
        setTimeSearchValue(""); // Clear after successful jump
        setTimeSearchError(null);
      }
    };

    const handleTimeSearchKeyPress = (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleTimeSearch();
      }
    };

    const jumpToMark = (time: number) => {
      if (videoRef.current) {
        videoRef.current.currentTime = time;
        setCurrentTime(time);
        onTimeUpdate(time);
      }
    };

    const phase = markPhase(markInTime, markOutTime);
    const region = markedRegion(markInTime, markOutTime, currentTime);
    const pct = (time: number) => (duration > 0 ? (time / duration) * 100 : 0);

    const SKIPS_BACK: Skip[] = [
      { key: "back1m", text: "−1m", title: "app.video.skip1minBack", run: () => skipTime(-60) },
      { key: "back30s", text: "−30s", title: "app.video.skip30sBack", run: () => skipTime(-30) },
      { key: "back5s", text: "−5s", title: "app.video.skip5sBack", run: () => skipTime(-5) },
      { key: "backFrame", text: "−1f", title: "app.video.previousFrame", run: () => stepFrame(-1) },
    ];
    const SKIPS_FORWARD: Skip[] = [
      { key: "fwdFrame", text: "+1f", title: "app.video.nextFrame", run: () => stepFrame(1) },
      { key: "fwd5s", text: "+5s", title: "app.video.skip5sForward", run: () => skipTime(5) },
      { key: "fwd30s", text: "+30s", title: "app.video.skip30sForward", run: () => skipTime(30) },
      { key: "fwd1m", text: "+1m", title: "app.video.skip1minForward", run: () => skipTime(60) },
    ];

    if (!videoPath) {
      return (
        <div className={styles.emptyWell}>
          <div className={styles.emptyMark}>
            <Mark size={88} />
            <NetKnots className={styles.netKnots} />
          </div>
          <div className={styles.emptyText}>
            <h3>{t("app.video.loadVideoTitle")}</h3>
            <p>{t("app.video.loadVideoDescription")}</p>
            {onOpenProjects && (
              <button type="button" className={styles.openProjectsButton} onClick={onOpenProjects}>
                {t("app.projects.selectProject")}
              </button>
            )}
            <div className={styles.placeholderTips}>
              <h4>{t("app.video.keyboardShortcuts")}:</h4>
              <ul>
                <li>
                  <span className={styles.tipKeys}><Keycap label="Space" /></span>
                  {t("app.video.playPause")}
                </li>
                <li>
                  <span className={styles.tipKeys}><Keycap label={keyBindings.markInKey.toUpperCase()} /></span>
                  {t("app.video.markInPoint")}
                </li>
                <li>
                  <span className={styles.tipKeys}><Keycap label={keyBindings.markOutKey.toUpperCase()} /></span>
                  {t("app.video.markOutPoint")}
                </li>
                <li>
                  <span className={styles.tipKeys}><Keycap label="Esc" /></span>
                  {t("app.buttons.clearMarks")}
                </li>
                <li>
                  <span className={styles.tipKeys}><Keycap label="←" /> <Keycap label="→" /></span>
                  {t("app.shortcuts.seek5s")}
                </li>
                <li>
                  <span className={styles.tipKeys}><Keycap label={keycapLabel(["shift"], "←", mac)} /> <Keycap label={keycapLabel(["shift"], "→", mac)} /></span>{t("app.video.previousNextFrame")}
                </li>
              </ul>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={styles.videoPlayer}>
        <div
          ref={containerRef}
          className={styles.videoContainer}
          onMouseMove={() => {
            if (videoRef.current) {
              videoRef.current.style.cursor = "default";
              if (cursorTimerRef.current !== null) clearTimeout(cursorTimerRef.current);
              cursorTimerRef.current = window.setTimeout(() => {
                cursorTimerRef.current = null;
                if (videoRef.current && !videoRef.current.paused) {
                  videoRef.current.style.cursor = "none";
                }
              }, 2000);
            }
          }}
        >
          {videoError ? (
            <div className={styles.videoPlaceholder}>
              <div className={styles.placeholderContent}>
                <h3>
                  <FontAwesomeIcon icon={faFilm} /> {videoError}
                </h3>
                <p>{t("app.video.pathLabel")} {videoPath}</p>
                {!receivedChanged && (
                  <>
                    <p>{t("app.video.checkVideoFormat")}</p>
                    {onConvert && (
                      <button type="button" className={styles.locateButton} onClick={onConvert}>
                        <FontAwesomeIcon icon={faFilm} /> {t("app.convert.button")}
                      </button>
                    )}
                  </>
                )}
                {/* A file with no video track can't be copied, only replaced. */}
                {onLocate && (
                  <button
                    type="button"
                    className={`${styles.locateButton} ${receivedChanged ? "" : styles.locateSecondary}`}
                    onClick={onLocate}
                  >
                    <FontAwesomeIcon icon={faFolderOpen} /> {t("app.projects.videoMissingLocate")}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <video
              ref={videoRef}
              src={formatVideoSrc(videoPath) + (reloadToken ? `&reload=${reloadToken}` : "")}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onError={handleVideoError}
              onPlay={() => setIsPlaying(true)}
              onPause={() => {
                setIsPlaying(false);
                savePlayback(true);
              }}
              onSeeked={() => savePlayback(true)}
              onEnded={() => savePlayback(true)}
              className={styles.videoElement}
              onClick={togglePlay}
            />
          )}
          <AnnotationReplayLayer
            videoRef={videoRef}
            containerRef={containerRef}
            annotations={savedAnnotations}
            currentTime={currentTime}
            displaySeconds={replaySeconds}
            isPlaying={isPlaying}
            enabled={replayEnabled && !drawMode && !videoError}
          />
          <TelestrationLayer
            active={drawMode && !videoError}
            videoRef={videoRef}
            containerRef={containerRef}
            shapes={shapes}
            onShapesChange={setShapes}
            onSaveStill={handleSaveStill}
            onSaveAnnotation={projectId ? handleSaveAnnotation : undefined}
            defaultReplaySeconds={replaySeconds}
            onClose={closeDrawMode}
            onClearAndPlay={clearAndPlay}
            saving={savingStill}
          />
          <div className={styles.videoControls}>
            <div className={styles.progressContainer}>
              <div className={styles.progressTrack}>
                <div
                  className={styles.playedPart}
                  style={{ width: `${pct(currentTime)}%` }}
                />
                {region && duration > 0 && (
                  <div
                    className={styles.markedRegion}
                    style={{
                      left: `${pct(region.start)}%`,
                      width: `${pct(region.end) - pct(region.start)}%`,
                    }}
                  />
                )}
                <input
                  type="range"
                  min="0"
                  max={duration || 0}
                  value={currentTime}
                  onChange={handleSeek}
                  className={styles.progressSlider}
                  aria-label={t("app.timeline.currentPosition")}
                />
                {duration > 0 && (
                  <div
                    className={styles.playhead}
                    style={{ left: `${pct(currentTime)}%` }}
                    aria-hidden="true"
                  />
                )}
                {markInTime !== null && duration > 0 && (
                  <>
                    <span
                      className={styles.inTick}
                      style={{ left: `${pct(markInTime)}%` }}
                      aria-hidden="true"
                    >
                      {t("app.video.inTick")}
                    </span>
                    <div
                      className={`${styles.markIndicator} ${styles.markIn}`}
                      style={{ left: `${pct(markInTime)}%` }}
                      onClick={() => jumpToMark(markInTime)}
                      title={`${t("app.video.markIn")}: ${formatTime(
                        markInTime
                      )}`}
                    />
                  </>
                )}
                {markOutTime !== null && duration > 0 && (
                  <div
                    className={`${styles.markIndicator} ${styles.markOut}`}
                    style={{ left: `${pct(markOutTime)}%` }}
                    onClick={() => jumpToMark(markOutTime)}
                    title={`${t("app.video.markOut")}: ${formatTime(
                      markOutTime
                    )}`}
                  />
                )}
                {duration > 0 &&
                  savedAnnotations.map(annotation => (
                    <div
                      key={annotation.id}
                      className={styles.annotationMarker}
                      style={{
                        left: `${(annotation.timestamp / duration) * 100}%`,
                      }}
                      role="button"
                      tabIndex={0}
                      onClick={() => openAnnotation(annotation)}
                      onKeyDown={e => {
                        // Keys pressed on the buttons inside the marker are theirs.
                        if (e.target !== e.currentTarget) return;
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openAnnotation(annotation);
                        }
                      }}
                      title={`${t("app.telestration.savedView")}: ${formatTime(
                        annotation.timestamp
                      )}`}
                    >
                      <span className={styles.diamond} aria-hidden="true" />
                      <button
                        type="button"
                        ref={
                          editingTimingId === annotation.id
                            ? timingTriggerRef
                            : undefined
                        }
                        className={`${styles.annotationTiming} ${
                          annotation.display_seconds != null ||
                          annotation.pause_playback === true
                            ? styles.annotationTimingSet
                            : ""
                        }`}
                        onClick={e => {
                          e.stopPropagation();
                          setEditingTimingId(prev =>
                            prev === annotation.id ? null : annotation.id
                          );
                        }}
                        title={t("app.telestration.editTiming")}
                        aria-label={t("app.telestration.editTiming")}
                        aria-expanded={editingTimingId === annotation.id}
                        aria-controls={
                          editingTimingId === annotation.id
                            ? "annotation-timing-popover"
                            : undefined
                        }
                      >
                        <FontAwesomeIcon
                          icon={annotation.pause_playback ? faPause : faClock}
                        />
                      </button>
                      <button
                        type="button"
                        className={styles.annotationDelete}
                        onClick={e => {
                          e.stopPropagation();
                          deleteAnnotationById(annotation.id);
                        }}
                        title={t("app.telestration.deleteView")}
                        aria-label={t("app.telestration.deleteView")}
                      >
                        <FontAwesomeIcon icon={faXmark} />
                      </button>
                    </div>
                  ))}
                {duration > 0 && editingAnnotation && (
                  <AnnotationTimingPopover
                    id="annotation-timing-popover"
                    heading={`${t("app.telestration.savedView")}: ${formatTime(
                      editingAnnotation.timestamp
                    )}`}
                    positionPct={(editingAnnotation.timestamp / duration) * 100}
                    value={editingAnnotation}
                    onChange={changes =>
                      updateAnnotationTiming(editingAnnotation.id, changes)
                    }
                    defaultSeconds={replaySeconds}
                    triggerRef={timingTriggerRef}
                    onClose={closeTimingPopover}
                  />
                )}
              </div>
            </div>

            <div className={styles.controlsSection}>
              <div className={styles.controlsRow}>
                <div className={styles.ctl}>
                  <button
                    type="button"
                    onClick={togglePlay}
                    className={styles.playButton}
                    aria-label={isPlaying ? t("app.buttons.pause") : t("app.buttons.play")}
                  >
                    <FontAwesomeIcon icon={isPlaying ? faPause : faPlay} />
                  </button>
                  <Keycap label={transportKey("play")} />
                </div>

                <div className={styles.skipGroup}>
                  {SKIPS_BACK.map(skip => (
                    <div key={skip.key} className={styles.ctl}>
                      <button
                        type="button"
                        onClick={skip.run}
                        className={styles.skipButton}
                        title={t(skip.title)}
                        aria-label={t(skip.title)}
                      >
                        {skip.text}
                      </button>
                      <Keycap label={transportKey(skip.key)} />
                    </div>
                  ))}
                </div>

                <div className={styles.skipGroup}>
                  {SKIPS_FORWARD.map(skip => (
                    <div key={skip.key} className={styles.ctl}>
                      <button
                        type="button"
                        onClick={skip.run}
                        className={styles.skipButton}
                        title={t(skip.title)}
                        aria-label={t(skip.title)}
                      >
                        {skip.text}
                      </button>
                      <Keycap label={transportKey(skip.key)} />
                    </div>
                  ))}
                </div>

                <div className={styles.timeDisplay}>
                  <span className={styles.timeCurrent}>{formatTime(currentTime)}</span>
                  <span className={styles.timeTotal}>&nbsp;/ {formatTime(duration)}</span>
                </div>

                <div className={styles.timeSearchContainer}>
                  <div className={styles.timeSearchInput}>
                    <input
                      ref={timeSearchInputRef}
                      type="text"
                      value={timeSearchValue}
                      onChange={e => {
                        e.stopPropagation();
                        setTimeSearchValue(e.target.value);
                      }}
                      onKeyPress={handleTimeSearchKeyPress}
                      onKeyDown={e => {
                        e.stopPropagation();
                      }}
                      placeholder={t("app.video.timeSearch.placeholder")}
                      className={`${styles.timeSearchField} ${
                        timeSearchError ? styles.timeSearchError : ""
                      }`}
                      title={t("app.video.timeSearch.tooltip")}
                      aria-label={t("app.video.timeSearch.jumpToTime")}
                    />
                    <button
                      type="button"
                      onClick={handleTimeSearch}
                      className={styles.timeSearchButton}
                      disabled={!timeSearchValue.trim()}
                      title={t("app.video.timeSearch.jumpToTime")}
                      aria-label={t("app.video.timeSearch.jumpToTime")}
                    >
                      <FontAwesomeIcon icon={faSearch} />
                    </button>
                  </div>
                  {timeSearchError && (
                    <div className={styles.timeSearchErrorMessage}>
                      {timeSearchError}
                    </div>
                  )}
                </div>

                <div className={styles.volumeControl} ref={volumeControlRef}>
                  <button
                    type="button"
                    className={styles.iconButton}
                    onClick={() => {
                      setShowSpeedMenu(false);
                      setShowReplayMenu(false);
                      setShowVolumeMenu(!showVolumeMenu);
                    }}
                    title={t("app.video.volumeLabel")}
                    aria-label={t("app.video.volumeLabel")}
                    aria-expanded={showVolumeMenu}
                  >
                    <FontAwesomeIcon
                      icon={volume === 0 ? faVolumeXmark : faVolumeHigh}
                    />
                  </button>
                  {volumeMenu.mounted && (
                    <div className={styles.volumeMenu} data-closing={volumeMenu.closing || undefined}>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.1"
                        value={volume}
                        onChange={e => {
                          const newVolume = parseFloat(e.target.value);
                          setVolume(newVolume);
                          savePref(STORAGE_KEYS.VIDEO_VOLUME, newVolume);
                          if (videoRef.current) {
                            videoRef.current.volume = newVolume;
                          }
                        }}
                        className={styles.volumeSlider}
                        aria-label={t("app.video.volumeLabel")}
                      />
                    </div>
                  )}
                </div>

                <div className={styles.speedControl} ref={speedControlRef}>
                  <button
                    type="button"
                    className={styles.speedButton}
                    onClick={() => {
                      setShowVolumeMenu(false);
                      setShowReplayMenu(false);
                      setShowSpeedMenu(!showSpeedMenu);
                    }}
                    title={t("app.video.playbackSpeed")}
                    aria-expanded={showSpeedMenu}
                  >
                    <span className={styles.speedValue}>{playbackRate}x</span>
                  </button>
                  {speedMenu.mounted && (
                    <div className={styles.speedMenu} data-closing={speedMenu.closing || undefined}>
                      {[0.5, 0.75, 1, 1.25, 1.5, 2].map(rate => (
                        <button
                          key={rate}
                          type="button"
                          className={`${styles.speedOption} ${
                            playbackRate === rate ? styles.activeSpeed : ""
                          }`}
                          onClick={() => {
                            setPlaybackRate(rate);
                            savePref(STORAGE_KEYS.VIDEO_RATE, rate);
                            if (videoRef.current) {
                              videoRef.current.playbackRate = rate;
                            }
                            setShowSpeedMenu(false);
                          }}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className={styles.speedControl} ref={replayControlRef}>
                  <button
                    type="button"
                    className={styles.replayButton}
                    onClick={() => {
                      setShowSpeedMenu(false);
                      setShowVolumeMenu(false);
                      setShowReplayMenu(!showReplayMenu);
                    }}
                    title={t("app.telestration.replayToggle")}
                    aria-label={`${t("app.telestration.onScreen")} ${replayLabel}`}
                    aria-expanded={showReplayMenu}
                  >
                    {t("app.telestration.onScreen")}
                    <span className={styles.monoValue}>{replayLabel}</span>
                    <Chevron className={styles.chevron} />
                  </button>
                  {replayMenu.mounted && (
                    <div
                      className={`${styles.speedMenu} ${styles.replayMenu}`}
                      data-closing={replayMenu.closing || undefined}
                      role="group"
                      aria-labelledby="replay-menu-heading"
                    >
                      <span
                        id="replay-menu-heading"
                        className={styles.replayMenuHeading}
                      >
                        {t("app.telestration.replayDuration")}
                      </span>
                      <button
                        type="button"
                        aria-pressed={!replayEnabled}
                        className={`${styles.speedOption} ${
                          !replayEnabled ? styles.activeSpeed : ""
                        }`}
                        onClick={() => selectReplay(null)}
                      >
                        {t("app.telestration.replayOff")}
                      </button>
                      {REPLAY_SECONDS_OPTIONS.map(seconds => {
                        const selected =
                          replayEnabled && replaySeconds === seconds;
                        return (
                          <button
                            key={seconds}
                            type="button"
                            aria-pressed={selected}
                            className={`${styles.speedOption} ${
                              selected ? styles.activeSpeed : ""
                            }`}
                            onClick={() => selectReplay(seconds)}
                          >
                            {seconds}s
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className={`${styles.drawButton} ${
                    drawMode ? styles.drawButtonActive : ""
                  }`}
                  onClick={toggleDrawMode}
                  title={t("app.telestration.draw")}
                  aria-label={t("app.telestration.draw")}
                  aria-pressed={drawMode}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 13l2.5-.5 7-7-2-2-7 7z" />
                    <path d="M2 15h6" />
                  </svg>
                  {t("app.telestration.drawShort")}
                </button>
              </div>

              <div className={styles.markControls}>
                <button
                  type="button"
                  onClick={onMarkIn}
                  className={`${styles.markBtn} ${phase === "marking" ? styles.markOther : styles.markNext}`}
                  disabled={!videoPath || !!videoError}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                    <path d="M14 4H8v16h6" />
                  </svg>
                  {t("app.video.markIn")} ({keyBindings.markInKey.toUpperCase()})
                </button>

                <div className={styles.markInfo}>
                  {phase === "idle" && (
                    <p className={styles.markHint}>
                      <Trans
                        i18nKey="app.hints.markKeys"
                        values={{
                          markIn: keyBindings.markInKey.toUpperCase(),
                          markOut: keyBindings.markOutKey.toUpperCase(),
                        }}
                        components={{ key: <Keycap /> }}
                      />
                    </p>
                  )}
                  {phase !== "idle" && (
                    <span role="status" className={styles.markReadout}>
                      <span className={styles.readoutLabel}>{t("app.video.markIn")}:</span>{" "}
                      <span className={styles.readoutValue}>{formatTime(markInTime as number)}</span>
                      {phase === "marked" && (
                        <>
                          <span className={styles.readoutLabel}>{t("app.video.markOut")}:</span>{" "}
                          <span className={styles.readoutValue}>{formatTime(markOutTime as number)}</span>
                        </>
                      )}
                      <span className={styles.readoutLabel}>{t("app.clips.creator.duration")}:</span>{" "}
                      <span className={styles.readoutValue}>
                        {formatTime(liveDuration(markInTime, markOutTime, currentTime) ?? 0)}
                      </span>
                    </span>
                  )}
                  {phase === "marking" && (
                    <p className={styles.markHint}>
                      <Trans
                        i18nKey="app.hints.markOutNext"
                        values={{ markOut: keyBindings.markOutKey.toUpperCase() }}
                        components={{ key: <Keycap /> }}
                      />
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    pauseVideo();
                    onMarkOut();
                  }}
                  className={`${styles.markBtn} ${styles.markOutBtn} ${phase === "marking" ? styles.markNext : styles.markOther}`}
                  disabled={!videoPath || !!videoError}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                    <path d="M10 4h6v16h-6" />
                  </svg>
                  {t("app.video.markOut")} ({keyBindings.markOutKey.toUpperCase()})
                </button>

                <button
                  type="button"
                  onClick={onClearMarks}
                  className={styles.clearMarksBtn}
                  disabled={markInTime === null && markOutTime === null}
                >
                  {t("app.buttons.clearMarks")} (Esc)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);
