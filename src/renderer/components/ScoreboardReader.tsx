import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import type { ProjectVideo } from "../../main/projectVideos";
import { CATEGORY_SWATCHES } from "../../shared/categoryPalette";
import type { FieldKey, Template } from "../../shared/scoreboardGlyphs";
import type { ScoreboardData, ScoreboardLayout } from "../../shared/scoreboardLayout";
import { type DraftClip, quarterValue } from "../../shared/scoreboardTimeline";
import type { Category } from "../../types/global";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useToastContext } from "../contexts/ToastContext";
import { errorCode, explainError } from "../utils/errors";
import { type DraftTag, categoryKey, categoryPlan, draftTags, draftTitle, gameFrom } from "../utils/scoreboardDrafts";
import { type BoxesSettings, ScoreboardBoxes } from "./ScoreboardBoxes";
import { PHASE_KEY, ScoreboardReview } from "./ScoreboardReview";
import { ScoreboardTeach } from "./ScoreboardTeach";
import styles from "../styles/ScoreboardReader.module.css";

interface ScoreboardReaderProps {
  projectId: number;
  recordings: ProjectVideo[];
  activeRecording: ProjectVideo | undefined;
  currentTime: number;
  clips: Array<{ video_path: string; start_time: number; end_time: number }>;
  categories: Category[];
  onClipsCut: () => void;
  onClose: () => void;
}

type Step = "loading" | "boxes" | "teach" | "read" | "review";
const STEP_NUMBER: Record<Step, number> = { loading: 1, boxes: 1, teach: 2, read: 3, review: 4 };

/** Read the scoreboard: draw the boxes, teach the digits, read the videos, review and cut. */
export const ScoreboardReader: React.FC<ScoreboardReaderProps> = ({
  projectId, recordings, activeRecording, currentTime, clips, categories, onClipsCut, onClose,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToastContext();
  const trapRef = useFocusTrap(true);
  const [step, setStep] = useState<Step>("loading");
  const [data, setData] = useState<ScoreboardData>({ layout: null, readings: {} });
  const [settings, setSettings] = useState<BoxesSettings>({ boxes: {}, teams: { home: "", away: "" }, periods: "quarters", firstPeriod: 1 });
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState<{ index: number; total: number; percent: number } | null>(null);
  const [cutting, setCutting] = useState<{ done: number; total: number } | null>(null);
  const cancelled = useRef(false);
  const busy = reading !== null || cutting !== null;

  const timeline = useMemo(() => gameFrom(recordings.map(r => r.id), data), [recordings, data]);
  const layout = data.layout;
  const unread = recordings.filter(r => !data.readings[r.id]);

  const load = useCallback(async () => {
    const next = await window.electronAPI.getScoreboard(projectId);
    setData(next);
    return next;
  }, [projectId]);

  useEffect(() => {
    load().then(next => {
      if (next.layout) {
        const { boxes, teams, periods, firstPeriod } = next.layout;
        setSettings({ boxes, teams, periods, firstPeriod });
        setStep(gameFrom(recordings.map(r => r.id), next) ? "review" : "read");
      } else {
        setSettings(s => ({ ...s, teams: { home: t("app.scoreboard.homeDefault"), away: t("app.scoreboard.awayDefault") } }));
        setStep("boxes");
      }
    }).catch(err => setError(explainError(t("app.scoreboard.errors.load"), err)));
    // Only when the modal opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const readVideos = async (ids: number[]) => {
    setStep("read");
    setError(null);
    cancelled.current = false;
    const stop = window.electronAPI.onScoreboardProgress(({ percent }) => setReading(r => (r ? { ...r, percent } : r)));
    try {
      for (const [index, id] of ids.entries()) {
        if (cancelled.current) break;
        setReading({ index, total: ids.length, percent: 0 });
        const result = await window.electronAPI.readScoreboard(projectId, id);
        if (result.status === "cancelled") break;
      }
      const next = await load();
      setStep(gameFrom(recordings.map(r => r.id), next) ? "review" : "read");
    } catch (err) {
      setError(errorCode(err) === "ERROR_SCOREBOARD_BUSY"
        ? t("app.scoreboard.errors.busy")
        : explainError(t("app.scoreboard.errors.read"), err));
    } finally {
      stop();
      setReading(null);
    }
  };

  const saveAndRead = async (templates: Partial<Record<FieldKey, Template[]>>) => {
    setError(null);
    const next: ScoreboardLayout = { version: 1, ...settings, templates };
    try {
      await window.electronAPI.saveScoreboardLayout(projectId, next);
    } catch (err) {
      setError(explainError(t("app.scoreboard.errors.save"), err));
      return;
    }
    await readVideos(recordings.map(r => r.id));
  };

  const cancelRead = () => {
    cancelled.current = true;
    void window.electronAPI.cancelScoreboardRead();
  };

  const tagName = (tag: DraftTag, current: ScoreboardLayout): string => {
    if (tag === "3PT") return t("app.scoreboard.categories.three");
    if (tag === "FT") return t("app.scoreboard.categories.freeThrows");
    if ("team" in tag) return t("app.scoreboard.categories.teamBasket", { team: current.teams[tag.team] });
    return t(`app.scoreboard.categories.${PHASE_KEY[tag.phase]}`);
  };

  const cutDrafts = async (chosen: DraftClip[]) => {
    if (!layout || chosen.length === 0) return;
    setError(null);
    setCutting({ done: 0, total: chosen.length });
    try {
      const names = chosen.flatMap(d => draftTags(d.play).map(tag => tagName(tag, layout)));
      const plan = categoryPlan(names, categories, CATEGORY_SWATCHES.map(s => s.hex));
      const ids = new Map(plan.existing);
      for (const { name, color } of plan.create) {
        const created = await window.electronAPI.createCategory({
          name, color, description: t("app.scoreboard.categoryDescription"), project_id: projectId,
        } as Omit<Category, "id" | "created_at">);
        ids.set(categoryKey(name), created.id!);
      }
      for (const [i, d] of chosen.entries()) {
        const p = d.play;
        await window.electronAPI.cutVideoClip({
          inputPath: recordings[d.video].video_path,
          startTime: d.start,
          endTime: d.end,
          title: draftTitle(p, layout.periods, layout.teams),
          categories: draftTags(p).map(tag => ids.get(categoryKey(tagName(tag, layout)))!),
          quarter: quarterValue(p.period, layout.periods),
          notes: p.shotLeft !== null && p.kind !== "FT" ? t("app.scoreboard.note", { seconds: p.shotLeft }) : undefined,
          projectId,
        });
        setCutting({ done: i + 1, total: chosen.length });
      }
      showSuccess(t("app.scoreboard.cutDone", { n: chosen.length }));
      onClipsCut();
      onClose();
    } catch (err) {
      showError(explainError(t("app.scoreboard.errors.cut"), err));
      onClipsCut();
    } finally {
      setCutting(null);
    }
  };

  const close = () => {
    if (!busy) onClose();
  };

  return createPortal(
    <div className={styles.overlay} onMouseDown={event => event.target === event.currentTarget && close()}>
      <div
        ref={trapRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="scoreboard-title"
        onKeyDown={event => event.key === "Escape" && close()}
      >
        <div className={styles.header}>
          <h3 id="scoreboard-title">
            {t("app.scoreboard.title")}
            <span className={styles.badge}>{t("app.scoreboard.experimental")}</span>
          </h3>
          <span className={styles.stepCount}>{t("app.scoreboard.step", { n: STEP_NUMBER[step], total: 4 })}</span>
          <button type="button" className={styles.closeButton} onClick={close} disabled={busy} aria-label={t("app.buttons.close")}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>

        <div className={styles.content}>
          {step === "loading" && <p className={styles.intro}>{t("app.scoreboard.loading")}</p>}

          {step === "boxes" && (
            <ScoreboardBoxes
              projectId={projectId}
              projectVideoId={activeRecording?.id}
              startTime={currentTime}
              settings={settings}
              onChange={setSettings}
              onError={setError}
              onCancel={close}
              onNext={() => setStep("teach")}
            />
          )}

          {step === "teach" && (
            <ScoreboardTeach
              projectId={projectId}
              boxes={settings.boxes}
              onError={setError}
              onBack={() => setStep("boxes")}
              onRead={templates => void saveAndRead(templates)}
            />
          )}

          {step === "read" && (
            <>
              <p className={styles.intro}>{t("app.scoreboard.read.intro")}</p>
              {reading ? (
                <div>
                  <div className={styles.bar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={reading.percent}>
                    <span style={{ width: `${reading.percent}%` }} />
                  </div>
                  <p className={styles.progressLabel}>
                    {t("app.scoreboard.read.progress", { n: reading.index + 1, total: reading.total, percent: reading.percent })}
                  </p>
                </div>
              ) : (
                <p className={styles.hint}>{t("app.scoreboard.read.notStarted")}</p>
              )}
              {error && <p className={styles.error} role="alert">{error}</p>}
              <div className={styles.actions}>
                {reading ? (
                  <button type="button" className={styles.cancelButton} onClick={cancelRead}>{t("app.buttons.cancel")}</button>
                ) : (
                  <>
                    <button type="button" className={styles.cancelButton} onClick={() => setStep("boxes")}>
                      {t("app.scoreboard.review.changeBoxes")}
                    </button>
                    <button type="button" className={styles.primaryButton} onClick={() => void readVideos(recordings.map(r => r.id))}>
                      {t("app.scoreboard.read.start")}
                    </button>
                  </>
                )}
              </div>
            </>
          )}

          {step === "review" && layout && timeline && (
            <ScoreboardReview
              layout={layout}
              timeline={timeline}
              recordings={recordings}
              clips={clips}
              unread={unread}
              busy={busy}
              cutting={cutting}
              onReadUnread={() => void readVideos(unread.map(r => r.id))}
              onChangeBoxes={() => setStep("boxes")}
              onCut={chosen => void cutDrafts(chosen)}
            />
          )}

          {error && step !== "read" && <p className={styles.error} role="alert">{error}</p>}
        </div>
      </div>
    </div>,
    document.body,
  );
};
