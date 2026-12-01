import React from "react";
import { useTranslation } from "react-i18next";
import type { ProjectVideo } from "../../main/projectVideos";
import SelectField from "./SelectField";
import styles from "../styles/GameBand.module.css";

interface GameBandProps {
  recordings: ProjectVideo[];
  activeId: number | undefined;
  disabled: boolean;
  onSwitch: (recording: ProjectVideo) => void;
  onAdd: () => void;
  onReadScoreboard: () => void;
}

/** The band over the film: which game recording is open, and Add game. */
export const GameBand: React.FC<GameBandProps> = ({ recordings, activeId, disabled, onSwitch, onAdd, onReadScoreboard }) => {
  const { t } = useTranslation();
  return (
    <div className={styles.gameBand}>
      <label htmlFor="project-game">{t("app.projects.gameRecording")}</label>
      <SelectField
        wrapClassName={styles.gameSelect}
        chevronClassName={styles.gameChevron}
        id="project-game"
        disabled={disabled}
        value={activeId ?? ""}
        onChange={(event) => {
          const recording = recordings.find(video => video.id === Number(event.target.value));
          if (recording) onSwitch(recording);
        }}
      >
        {recordings.map(video => <option key={video.id} value={video.id}>{video.video_name}</option>)}
      </SelectField>
      <button type="button" className={styles.scoreboardBtn} onClick={onReadScoreboard} disabled={disabled}>
        {t("app.scoreboard.open")}
        <span className={styles.experimental}>{t("app.scoreboard.experimental")}</span>
      </button>
      <button type="button" className={styles.addGameBtn} onClick={onAdd} disabled={disabled}>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        {t("app.projects.addGame")}
      </button>
    </div>
  );
};
