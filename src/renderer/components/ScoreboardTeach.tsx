import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type Box, type FieldKey, type Glyph, type GrayImage, type Template,
  conflictingDigit, labelGlyphs, mergeTemplates, nextFrameToTeach, segmentField, unknownGlyphs,
} from "../../shared/scoreboardGlyphs";
import { type FieldBoxes, drawnFields, fieldBoxes, unionRegion } from "../../shared/scoreboardLayout";
import { explainError } from "../utils/errors";
import styles from "../styles/ScoreboardReader.module.css";

type Templates = Partial<Record<FieldKey, Template[]>>;

interface ScoreboardTeachProps {
  projectId: number;
  boxes: FieldBoxes;
  onError: (message: string | null) => void;
  onBack: () => void;
  onRead: (templates: Templates) => void;
}

interface TeachCrop { image: GrayImage; glyphs: Partial<Record<FieldKey, Glyph[]>>; boxes: Partial<Record<FieldKey, Box>> }

const CROP_COUNT = 40;

/**
 * Step 2: the coach types what a few frames show. The frame with the most
 * glyphs no learned digit matches is asked next, until every sampled frame
 * reads.
 */
export const ScoreboardTeach: React.FC<ScoreboardTeachProps> = ({ projectId, boxes, onError, onBack, onRead }) => {
  const { t } = useTranslation();
  const fields = drawnFields(boxes);
  const [crops, setCrops] = useState<TeachCrop[] | null>(null);
  const [skipped, setSkipped] = useState<Set<number>>(new Set());
  const [taught, setTaught] = useState(0);
  const [templates, setTemplates] = useState<Templates>({});
  const [typed, setTyped] = useState<Partial<Record<FieldKey, string>>>({});
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let live = true;
    onError(null);
    window.electronAPI.getScoreboardCrops(projectId, boxes, CROP_COUNT).then(fetched => {
      if (!live) return;
      if (fetched.length === 0) {
        onError(t("app.scoreboard.errors.crops"));
        return;
      }
      setCrops(fetched.map(crop => {
        const image = { width: crop.width, height: crop.height, data: crop.data };
        const region = unionRegion(boxes, crop.frameWidth, crop.frameHeight)!;
        const inside = fieldBoxes(boxes, region, crop.frameWidth, crop.frameHeight);
        const glyphs: TeachCrop["glyphs"] = {};
        for (const key of drawnFields(boxes)) glyphs[key] = segmentField(image, inside[key]!);
        return { image, glyphs, boxes: inside };
      }));
    }).catch(err => live && onError(explainError(t("app.scoreboard.errors.crops"), err)));
    return () => {
      live = false;
    };
  }, [projectId, boxes, onError, t]);

  // Glyphs in each crop that no learned digit matches yet.
  const unknown = useMemo(
    () => (crops ?? []).map(c => fields.reduce((n, key) => n + unknownGlyphs(c.glyphs[key] ?? [], templates[key] ?? []), 0)),
    // `fields` follows `boxes`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [crops, boxes, templates],
  );
  const current = useMemo(() => (crops ? nextFrameToTeach(unknown, skipped) : null), [crops, unknown, skipped]);
  const readable = unknown.filter(n => n === 0).length;

  // Empty inputs each frame: a guess from half-learned digits is easy to
  // accept without looking, and a wrong answer teaches a wrong digit.
  useEffect(() => {
    setTyped({});
    setFieldErrors({});
  }, [current]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || current === null || !crops) return;
    const { image, boxes: inside } = crops[current];
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pixels = ctx.createImageData(image.width, image.height);
    for (let i = 0; i < image.data.length; i++) {
      pixels.data[i * 4] = pixels.data[i * 4 + 1] = pixels.data[i * 4 + 2] = image.data[i];
      pixels.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    ctx.strokeStyle = getComputedStyle(canvas).getPropertyValue("--color-accent").trim();
    ctx.lineWidth = 1;
    for (const box of Object.values(inside)) if (box) ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);
  }, [current, crops]);

  const submitFrame = () => {
    if (current === null || !crops) return;
    const c = crops[current];
    const errors: Partial<Record<FieldKey, string>> = {};
    const learned: Templates = {};
    for (const key of fields) {
      const glyphs = c.glyphs[key] ?? [];
      const result = labelGlyphs(glyphs, typed[key] ?? "");
      const conflict = result && conflictingDigit(templates[key] ?? [], result);
      if (!result) errors[key] = t("app.scoreboard.teach.mismatch", { n: glyphs.filter(g => !g.separator).length });
      else if (conflict) errors[key] = t("app.scoreboard.teach.conflict", conflict);
      else learned[key] = result;
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    setTemplates(prev => {
      const next = { ...prev };
      for (const key of fields) next[key] = mergeTemplates(prev[key] ?? [], learned[key] ?? []);
      return next;
    });
    setTaught(n => n + 1);
  };

  const skipFrame = () => {
    if (current !== null) setSkipped(prev => new Set([...prev, current]));
  };

  const fieldLabel = (key: FieldKey) => t(`app.scoreboard.fields.${key}`);

  return (
    <>
      <p className={styles.intro}>{t("app.scoreboard.teach.intro")}</p>
      {!crops && <p className={styles.progressLabel}>{t("app.scoreboard.teach.sampling")}</p>}
      {crops && current !== null && (
        <>
          <canvas ref={canvasRef} className={styles.crop} aria-label={t("app.scoreboard.teach.cropLabel")} />
          <div className={styles.typeRow}>
            {fields.map(key => (
              <label key={key} className={styles.typeField}>
                {fieldLabel(key)}
                <input
                  value={typed[key] ?? ""}
                  inputMode="numeric"
                  aria-invalid={fieldErrors[key] !== undefined}
                  onChange={e => setTyped({ ...typed, [key]: e.target.value })}
                  onKeyDown={e => e.key === "Enter" && submitFrame()}
                />
                {fieldErrors[key] !== undefined && (
                  <span className={styles.error}>{fieldErrors[key]}</span>
                )}
              </label>
            ))}
          </div>
        </>
      )}
      {crops && current === null && <p className={styles.done}>{t("app.scoreboard.teach.allLearned")}</p>}
      {crops && (
        <div>
          <div className={styles.bar} role="progressbar" aria-valuemin={0} aria-valuemax={crops.length} aria-valuenow={readable}>
            <span style={{ width: `${(readable / crops.length) * 100}%` }} />
          </div>
          <p className={styles.progressLabel}>{t("app.scoreboard.teach.progress", { learned: readable, total: crops.length })}</p>
        </div>
      )}
      <div className={styles.actions}>
        <button type="button" className={`${styles.cancelButton} ${styles.leading}`} onClick={onBack}>{t("app.scoreboard.back")}</button>
        {current !== null && (
          <>
            <button type="button" className={styles.cancelButton} onClick={skipFrame}>{t("app.scoreboard.teach.skip")}</button>
            {taught > 0 && (
              <button type="button" className={styles.cancelButton} onClick={() => onRead(templates)}>{t("app.scoreboard.teach.readNow")}</button>
            )}
            <button type="button" className={styles.primaryButton} onClick={submitFrame}>{t("app.scoreboard.teach.nextFrame")}</button>
          </>
        )}
        {current === null && (
          <button type="button" className={styles.primaryButton} onClick={() => onRead(templates)} disabled={taught === 0}>
            {t("app.scoreboard.teach.readNow")}
          </button>
        )}
      </div>
    </>
  );
};
