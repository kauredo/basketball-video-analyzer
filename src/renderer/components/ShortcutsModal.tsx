import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTimes, faKeyboard } from "@fortawesome/free-solid-svg-icons";
import styles from "../styles/ShortcutsModal.module.css";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { Keycap } from "./Keycap";
import { isMacPlatform, keycapLabel, SHORTCUT_ROWS } from "../utils/keycaps";

const mac = isMacPlatform(navigator.platform);

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { t } = useTranslation();
  const trapRef = useFocusTrap(isOpen);
  const [keyBindings, setKeyBindings] = useState({ markInKey: "z", markOutKey: "m" });

  useEffect(() => {
    if (isOpen) {
      window.electronAPI.getKeyBindings().then(bindings => {
        setKeyBindings(bindings);
      }).catch(() => {
        // Keep defaults
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const boundKey = (key: string) =>
    key === "markIn"
      ? keyBindings.markInKey.toUpperCase()
      : key === "markOut"
        ? keyBindings.markOutKey.toUpperCase()
        : key;

  return (
    <div
      ref={trapRef}
      className={styles.overlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
    >
      <div className={styles.modal} onClick={e => e.stopPropagation()}>
        <div className={styles.header}>
          <h3 id="shortcuts-title">
            <FontAwesomeIcon icon={faKeyboard} /> {t("app.shortcuts.title")}
          </h3>
          <button type="button" className={styles.closeButton} onClick={onClose} aria-label={t("app.buttons.close")}>
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <div className={styles.content}>
          <table className={styles.shortcutsTable}>
            <tbody>
              {SHORTCUT_ROWS.map(row => (
                <tr key={row.labelKey}>
                  <td className={styles.keyCell}>
                    {row.keys.map((k, i) => (
                      <React.Fragment key={i}>
                        {i > 0 && " "}
                        <Keycap label={keycapLabel(k.mods, boundKey(k.key), mac)} />
                      </React.Fragment>
                    ))}
                  </td>
                  <td className={styles.descCell}>{t(row.labelKey)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
