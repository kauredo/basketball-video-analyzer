import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlay, faTimes } from "@fortawesome/free-solid-svg-icons";
import type { ProjectVideo } from "../../main/projectVideos";
import type { ScoreboardLayout } from "../../shared/scoreboardLayout";
import { type DraftClip, type Phase, type Timeline, draftClips, periodLabel } from "../../shared/scoreboardTimeline";
import { formatDuration } from "../utils/format";
import { formatVideoSrc } from "../utils/paths";
import { alreadyCut, draftTitle } from "../utils/scoreboardDrafts";
import styles from "../styles/ScoreboardReader.module.css";

export const PHASE_KEY: Record<Phase, string> = {
  transition: "transition", "half court": "halfCourt", "late clock": "lateClock", "second chance": "secondChance",
};

interface ScoreboardReviewProps {
  layout: ScoreboardLayout;
  timeline: Timeline;
  recordings: ProjectVideo[];
  clips: Array<{ video_path: string; start_time: number; end_time: number }>;
  unread: ProjectVideo[];
  busy: boolean;
  cutting: { done: number; total: number } | null;
  onReadUnread: () => void;
  onChangeBoxes: () => void;
  onCut: (drafts: DraftClip[]) => void;
}

/** Step 4: the game as the bug told it, and a draft clip for each basket to keep or leave out. */
export const ScoreboardReview: React.FC<ScoreboardReviewProps> = ({
  layout, timeline, recordings, clips, unread, busy, cutting, onReadUnread, onChangeBoxes, onCut,
}) => {
  const { t } = useTranslation();
  const [includeFreeThrows, setIncludeFreeThrows] = useState(false);
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  const [watching, setWatching] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [plays, setPlays] = useState(0);
  const teamName = (team: "home" | "away") => layout.teams[team];
  const when = (period: number | null, clock: number | null) =>
    [period !== null ? periodLabel(period, layout.periods) : null, clock !== null ? formatDuration(clock) : null]
      .filter(Boolean).join(" ");

  const drafts = useMemo(() => {
    const byPath = new Map<string, typeof clips>();
    for (const clip of clips) byPath.set(clip.video_path, [...(byPath.get(clip.video_path) ?? []), clip]);
    return draftClips(timeline.plays, { includeFreeThrows })
      .filter(d => {
        const path = recordings[d.video]?.video_path;
        return path && !alreadyCut(d, byPath.get(path) ?? []);
      })
      .map(d => ({ ...d, key: `${d.video}:${d.play.t}:${d.play.team}` }));
  }, [timeline, includeFreeThrows, recordings, clips]);
  const chosen = drafts.filter(d => !unchecked.has(d.key));
  const watched = drafts.find(d => d.key === watching);
  const watch = (key: string | null) => {
    setWatching(key);
    setPreviewFailed(false);
    setPlays(n => n + 1);
  };
  // A draft that drops out of the list (free throws turned off) shouldn't start playing when it comes back.
  useEffect(() => {
    if (watching && !watched) setWatching(null);
  }, [watching, watched]);
  const { possessions, final } = timeline;

  return (
    <>
      <div className={styles.scoreline}>
        <span>{teamName("home")}</span>
        <strong>{final.home}</strong>
        <span className={styles.dash} aria-hidden="true">–</span>
        <strong>{final.away}</strong>
        <span>{teamName("away")}</span>
      </div>
      <table className={styles.periodTable}>
        <thead>
          <tr>
            <th scope="col"><span className={styles.visuallyHidden}>{t("app.scoreboard.review.team")}</span></th>
            {timeline.periods.map(p => <th key={p.period} scope="col">{periodLabel(p.period, layout.periods)}</th>)}
          </tr>
        </thead>
        <tbody>
          {(["home", "away"] as const).map(team => (
            <tr key={team}>
              <th scope="row">{teamName(team)}</th>
              {timeline.periods.map((p, i) => <td key={p.period}>{p[team] - (i ? timeline.periods[i - 1][team] : 0)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {(possessions || timeline.runs.length > 0) && (
        <ul className={styles.facts}>
          {possessions && (["home", "away"] as const).map(team => (
            <li key={team}>
              {t("app.scoreboard.review.perPossession", {
                team: teamName(team),
                value: (final[team] / Math.max(1, possessions[team])).toFixed(2),
                n: possessions[team],
              })}
            </li>
          ))}
          {timeline.runs.map(run => (
            <li key={`${run.from.video}:${run.from.t}`}>
              {t("app.scoreboard.review.run", {
                team: teamName(run.team),
                points: run.points,
                from: run.from.period !== null ? periodLabel(run.from.period, layout.periods) : "",
                clock: run.from.clock !== null ? formatDuration(run.from.clock) : "",
              })}
            </li>
          ))}
        </ul>
      )}
      {unread.length > 0 && (
        <p className={styles.hint}>
          {t("app.scoreboard.review.unread", { n: unread.length })}{" "}
          <button type="button" className={styles.linkButton} onClick={onReadUnread} disabled={busy}>
            {t("app.scoreboard.review.readThem")}
          </button>
        </p>
      )}
      <div className={styles.draftHead}>
        <h4>{t("app.scoreboard.review.drafts", { n: drafts.length })}</h4>
        <label className={styles.checkbox}>
          <input type="checkbox" checked={includeFreeThrows} onChange={e => setIncludeFreeThrows(e.target.checked)} disabled={busy} />
          {t("app.scoreboard.review.includeFreeThrows")}
        </label>
      </div>
      {watched && (
        <div className={styles.preview}>
          {previewFailed ? (
            <p className={styles.hint}>{t("app.scoreboard.review.previewFailed")}</p>
          ) : (
            <video
              key={`${watched.key}:${plays}`}
              src={`${formatVideoSrc(recordings[watched.video].video_path)}#t=${watched.start},${watched.end}`}
              autoPlay
              controls
              onError={() => setPreviewFailed(true)}
            />
          )}
          <div className={styles.previewBar}>
            <span>{draftTitle(watched.play, layout.periods, layout.teams)}</span>
            <button type="button" className={styles.closeButton} onClick={() => watch(null)} aria-label={t("app.scoreboard.review.closePreview")}>
              <FontAwesomeIcon icon={faTimes} />
            </button>
          </div>
        </div>
      )}
      <div className={styles.draftList}>
        <table>
          <thead>
            <tr>
              <th scope="col">
                <input
                  type="checkbox"
                  aria-label={t("app.scoreboard.review.selectAll")}
                  checked={chosen.length === drafts.length && drafts.length > 0}
                  onChange={e => setUnchecked(e.target.checked ? new Set() : new Set(drafts.map(d => d.key)))}
                  disabled={busy}
                />
              </th>
              <th scope="col">{t("app.scoreboard.review.when")}</th>
              <th scope="col">{t("app.scoreboard.review.team")}</th>
              <th scope="col">{t("app.scoreboard.review.value")}</th>
              <th scope="col">{t("app.scoreboard.review.phase")}</th>
              <th scope="col"><span className={styles.visuallyHidden}>{t("app.scoreboard.review.watch")}</span></th>
            </tr>
          </thead>
          <tbody>
            {drafts.map(d => (
              <tr key={d.key} className={d.key === watching ? styles.watching : undefined}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={draftTitle(d.play, layout.periods, layout.teams)}
                    checked={!unchecked.has(d.key)}
                    disabled={busy}
                    onChange={e => {
                      const next = new Set(unchecked);
                      if (e.target.checked) next.delete(d.key);
                      else next.add(d.key);
                      setUnchecked(next);
                    }}
                  />
                </td>
                <td className={styles.mono}>{when(d.play.period, d.play.clock)}</td>
                <td>{teamName(d.play.team)}</td>
                <td className={styles.mono}>{d.play.kind}</td>
                <td>{d.play.phase ? t(`app.scoreboard.categories.${PHASE_KEY[d.play.phase]}`) : ""}</td>
                <td>
                  <button
                    type="button"
                    className={styles.watchButton}
                    onClick={() => watch(d.key)}
                    aria-label={t("app.scoreboard.review.watchDraft", { title: draftTitle(d.play, layout.periods, layout.teams) })}
                    aria-pressed={d.key === watching}
                  >
                    <FontAwesomeIcon icon={faPlay} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {cutting && (
        <p className={styles.progressLabel}>{t("app.scoreboard.review.cutting", { done: cutting.done, total: cutting.total })}</p>
      )}
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onChangeBoxes} disabled={busy}>
          {t("app.scoreboard.review.changeBoxes")}
        </button>
        <button type="button" className={styles.primaryButton} onClick={() => onCut(chosen)} disabled={busy || chosen.length === 0}>
          {t("app.scoreboard.review.cut", { n: chosen.length })}
        </button>
      </div>
    </>
  );
};
