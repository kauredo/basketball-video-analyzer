import { useTranslation } from "react-i18next";
import { ClipStatus } from "../../types/global";
import { CLIP_STATUSES, STATUS_GLYPH, statusLabelKey } from "../utils/constants";
import SelectField from "./SelectField";
import styles from "../styles/StatusControl.module.css";

interface StatusControlProps {
  status: ClipStatus | null;
  onChange: (s: ClipStatus | null) => void;
  label: string;
}

/** Glyph, word and chevron over a native select, so keyboard and screen readers work as usual. */
export function StatusControl({ status, onChange, label }: StatusControlProps) {
  const { t } = useTranslation();
  return (
    <SelectField
      wrapClassName={`${styles.statusControl} ${status === "cut" ? styles.discard : ""}`}
      chevronClassName={styles.chevron}
      before={
        status && (
          <span className={styles.glyph} aria-hidden="true">
            {STATUS_GLYPH[status]}
          </span>
        )
      }
      className={styles.select}
      value={status ?? ""}
      aria-label={label}
      onChange={(event) => onChange((event.target.value as ClipStatus) || null)}
    >
      <option value="">{t("app.clips.table.statusNone")}</option>
      {CLIP_STATUSES.map((s) => (
        <option key={s} value={s}>
          {t(statusLabelKey(s))}
        </option>
      ))}
    </SelectField>
  );
}

export default StatusControl;
