import React, { useState, useEffect, useRef, useCallback, useMemo, useId } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useDismissableMenu } from "../hooks/useDismissableMenu";
import { usePresence } from "../hooks/usePresence";
import { useInlineEdit, autoGrow } from "../hooks/useInlineEdit";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faFilm,
  faFolder,
  faFileExport,
  faPlay,
  faTrash,
  faVideo,
  faTable,
  faVideo as faVideoFile,
  faFloppyDisk,
  faFileCode,
  faFileZipper,
  faShareNodes,
} from "@fortawesome/free-solid-svg-icons";
import styles from "../styles/ClipLibrary.module.css";
import { useToastContext } from "../contexts/ToastContext";
import { useConfirm } from "../contexts/ConfirmContext";
import { ContextualHint } from "./ContextualHint";
import { MissingClipFiles } from "./MissingClipFiles";
import { PresentMode } from "./PresentMode";
import { ShareProjectModal } from "./ShareProjectModal";
import { ClipTable } from "./ClipTable";
import { ClipFilterBar } from "./ClipFilterBar";
import { loadPref, savePref, STORAGE_KEYS } from "../utils/storage";
import { DONATION_NUDGE_THRESHOLD, DONATION_URL } from "../utils/constants";
import { nextMenuIndex } from "../utils/menuKeys";
import { formatVideoSrc } from "../utils/paths";
import { Player, ClipStatus } from "../../types/global";
import { ClipCategoryTags } from "./CategoryTag";
import { StatusControl } from "./StatusControl";
import { PlayheadProgress } from "./PlayheadProgress";
import { Keycap } from "./Keycap";
import Chevron from "./Chevron";
import { formatDuration } from "../utils/format";
import { withCause } from "../utils/errors";
import { firstSortOrder, sortClips, type SortField } from "../utils/clipList";
import {
  ClipFilters,
  NO_FILTERS,
  categoryFamily as buildCategoryFamily,
  clipInCategory as clipInCategoryWith,
  filterClips,
  findCategory,
  parseIds,
  pruneStaleFilters,
  summarize,
} from "../utils/clipFilters";

export interface Category {
  id: number;
  name: string;
  color: string;
  description?: string;
  parent_id?: number;
  children?: Category[];
}

export interface Clip {
  id: number;
  video_path: string;
  output_path: string;
  thumbnail_path?: string;
  start_time: number;
  end_time: number;
  duration: number;
  title: string;
  categories: string; // JSON array of category IDs
  players?: string; // JSON array of player IDs
  quarter?: string | null;
  notes?: string;
  status?: ClipStatus | null;
  drawings_key?: string | null;
  overlay_path?: string | null;
  uid: string;
  created_at: string;
  updated_at: string;
}

interface ClipLibraryProps {
  onRefresh: number; // Trigger refresh when this changes
  currentProject: any | null;
  /** Clips were edited or deleted here, so App's copy (Timeline, Stats) is stale. */
  onClipsChanged: () => void;
  /** The clip last opened, here or in the bottom list. */
  selectedClipId: number | null;
  onJumpToSource: (clip: Clip) => void;
  /** Clips are about to play over the window, so the game video should stop. */
  onPresent: () => void;
  /** Ask the side panel for at least this many pixels. */
  onRequestWidth?: (minimum: number) => void;
}

/** Allow room for both clip actions and the table's fixed-width fields. */
const TABLE_MIN_PANEL_WIDTH = 822;

export const ClipLibrary: React.FC<ClipLibraryProps> = React.memo(({
  onRefresh,
  currentProject,
  onClipsChanged,
  selectedClipId,
  onJumpToSource,
  onPresent,
  onRequestWidth,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError, showWarning } = useToastContext();
  const { confirm } = useConfirm();

  // Track total clips exported; nudge toward supporting the project after the
  // user has clearly gotten value from it, until they dismiss it. Never blocks anything.
  const nudgeDue = (total: number) =>
    total >= DONATION_NUDGE_THRESHOLD && !loadPref(STORAGE_KEYS.DONATION_NUDGE_SHOWN, false);
  const recordExportedClips = (count: number) => {
    const total = loadPref(STORAGE_KEYS.EXPORTED_CLIPS_TOTAL, 0) + count;
    savePref(STORAGE_KEYS.EXPORTED_CLIPS_TOTAL, total);
    if (nudgeDue(total)) setShowDonationNudge(true);
  };
  const dismissDonationNudge = () => {
    savePref(STORAGE_KEYS.DONATION_NUDGE_SHOWN, true);
    setShowDonationNudge(false);
  };
  const [clips, setClips] = useState<Clip[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [filters, setFilters] = useState<ClipFilters>(NO_FILTERS);
  const [sortBy, setSortBy] = useState<"date" | "duration" | "title">(() => loadPref(STORAGE_KEYS.CLIP_SORT_BY, "date") as "date" | "duration" | "title");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(() => loadPref(STORAGE_KEYS.CLIP_SORT_ORDER, "desc") as "asc" | "desc");
  const [isExporting, setIsExporting] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [presented, setPresented] = useState<Clip[] | null>(null);
  const [showShare, setShowShare] = useState(false);
  const [showDonationNudge, setShowDonationNudge] = useState(() =>
    nudgeDue(loadPref(STORAGE_KEYS.EXPORTED_CLIPS_TOTAL, 0)),
  );
  const [markKeys, setMarkKeys] = useState({ markInKey: "z", markOutKey: "m" });
  const [viewMode, setViewMode] = useState<"grid" | "table">(
    () => loadPref(STORAGE_KEYS.CLIP_VIEW_MODE, "grid") as "grid" | "table"
  );
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const exportButtonRef = useRef<HTMLButtonElement>(null);
  const exportMenu = usePresence(exportMenuOpen, 120);

  const changeViewMode = (mode: "grid" | "table") => {
    setViewMode(mode);
    savePref(STORAGE_KEYS.CLIP_VIEW_MODE, mode);
    if (mode === "table") onRequestWidth?.(TABLE_MIN_PANEL_WIDTH);
  };

  // Shared with the transport popovers, so Escape closes all of them alike.
  useDismissableMenu(
    exportMenuOpen,
    useCallback(() => setExportMenuOpen(false), []),
    [exportMenuRef],
  );

  useEffect(() => {
    if (!exportMenuOpen) return;
    const frame = requestAnimationFrame(() => {
      exportMenuRef.current
        ?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')
        ?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [exportMenuOpen]);

  // Up and down move, Home and End jump; Escape closes (useDismissableMenu)
  // and hands focus back to Export Clips.
  const onExportMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      exportButtonRef.current?.focus();
      return;
    }
    const items = Array.from(
      exportMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [],
    );
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = nextMenuIndex(e.key, index, items.length);
    if (next === null) return;
    e.preventDefault();
    items[next]?.focus();
  };

  useEffect(() => {
    loadData();
  }, [onRefresh, currentProject]);

  // The empty state names the mark keys, which can be rebound in Settings.
  const noClips = clips.length === 0;
  useEffect(() => {
    if (!noClips) return;
    window.electronAPI.getKeyBindings().then(setMarkKeys).catch(() => {
      // Keep the defaults
    });
  }, [noClips]);

  // A category, player or status id from the last project matches nothing here.
  useEffect(() => {
    setFilters(NO_FILTERS);
  }, [currentProject?.id]);

  // Edits reload too, so a slow older load must not overwrite a newer one.
  const loadRequest = useRef(0);

  const loadData = async () => {
    const request = ++loadRequest.current;
    try {
      if (!currentProject) return;

      const [clipsData, categoriesData, playersData] = await Promise.all([
        window.electronAPI.getClips(currentProject.id),
        window.electronAPI.getCategoriesHierarchical(currentProject.id),
        window.electronAPI.getPlayers(currentProject.id),
      ]);
      if (request !== loadRequest.current) return;

      setClips(clipsData);
      setCategories(categoriesData);
      setPlayers(playersData);
      // A category or player deleted elsewhere would leave an invisible filter.
      setFilters(current => pruneStaleFilters(current, categoriesData, playersData));
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  // A parent category owns its subcategories' clips too (see clipFilters.ts).
  const categoryFamily = useMemo(() => buildCategoryFamily(categories), [categories]);

  const clipInCategory = useCallback(
    (clip: Clip, categoryId: number) => clipInCategoryWith(clip, categoryId, categoryFamily),
    [categoryFamily],
  );

  const filteredClips = useMemo(
    () => filterClips(clips, filters, categoryFamily),
    [clips, filters, categoryFamily],
  );

  const sortedClips = useMemo(
    () => sortClips(filteredClips, sortBy, sortOrder),
    [filteredClips, sortBy, sortOrder],
  );

  const showTable = viewMode === "table" && sortedClips.length > 0;
  const withoutFile = clips.filter(clip => !clip.output_path).length;
  const summary = summarize(filteredClips, clips.length);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      const newOrder = sortOrder === "asc" ? "desc" : "asc";
      setSortOrder(newOrder);
      savePref(STORAGE_KEYS.CLIP_SORT_ORDER, newOrder);
    } else {
      const firstOrder = firstSortOrder(field);
      setSortBy(field);
      setSortOrder(firstOrder);
      savePref(STORAGE_KEYS.CLIP_SORT_BY, field);
      savePref(STORAGE_KEYS.CLIP_SORT_ORDER, firstOrder);
    }
  };

  const formatTime = (time: number): string => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const present = (toPlay: Clip[]) => {
    onPresent();
    setPresented(toPlay);
  };

  const handleDeleteClip = async (clipId: number) => {
    if (!(await confirm({ message: t("app.clips.confirmDeleteClip"), danger: true, confirmLabel: t("app.clips.deleteClip") }))) {
      return;
    }

    try {
      await window.electronAPI.deleteClip(clipId);
      onClipsChanged();
    } catch (error) {
      console.error("Error deleting clip:", error);
      showError(withCause(t("app.clips.errorDeletingClip"), error));
    }
  };

  // Patched locally so the edit shows at once, then onClipsChanged so App
  // reloads the copy Timeline and Stats read. That also reloads this list
  // through onRefresh. The catch resyncs, so a rejected write never leaves a
  // value on screen that the database does not hold.
  const handleUpdateClip = async (id: number, updates: Partial<Clip>) => {
    try {
      await window.electronAPI.updateClip(id, updates);
      setClips(prev => prev.map(c => (c.id === id ? { ...c, ...updates } : c)));
      onClipsChanged();
    } catch (error) {
      console.error("Error updating clip:", error);
      showError(withCause(t("app.clips.table.saveError"), error));
      await loadData();
    }
  };

  // Card title and notes editing. One field edits at a time, so one hint id.
  const edit = useInlineEdit(handleUpdateClip);
  const editHintId = useId();

  const handleUpdateEach = async (
    entries: Array<{ id: number; updates: Partial<Clip> }>
  ) => {
    // allSettled, not all: one clip that fails to write must not abort the
    // other nineteen, and the count reported has to be the count that landed.
    const results = await Promise.allSettled(
      entries.map(entry => window.electronAPI.updateClip(entry.id, entry.updates))
    );
    const failed = results.filter(r => r.status === "rejected").length;
    const applied = new Map(
      entries
        .filter((_, i) => results[i].status === "fulfilled")
        .map(entry => [entry.id, entry.updates])
    );
    setClips(prev =>
      prev.map(c => (applied.has(c.id) ? { ...c, ...applied.get(c.id) } : c))
    );
    if (applied.size > 0) onClipsChanged();

    if (failed > 0) {
      showWarning(
        t("app.clips.table.bulkPartialFailure", {
          done: entries.length - failed,
          total: entries.length,
          failed,
        })
      );
    } else {
      showSuccess(t("app.clips.table.bulkUpdateSuccess", { count: entries.length }));
    }
  };

  const handleDeleteMany = async (ids: number[]) => {
    if (
      !(await confirm({
        message: t("app.clips.table.confirmBulkDelete", { count: ids.length }),
        danger: true,
        confirmLabel: t("app.clips.table.bulkDelete"),
      }))
    ) {
      return;
    }

    const results = await Promise.allSettled(
      ids.map(id => window.electronAPI.deleteClip(id))
    );
    const failed = results.filter(r => r.status === "rejected").length;
    if (failed > 0) {
      showWarning(
        t("app.clips.table.bulkPartialFailure", {
          done: ids.length - failed,
          total: ids.length,
          failed,
        })
      );
    } else {
      showSuccess(t("app.clips.table.bulkDeleteSuccess", { count: ids.length }));
    }
    onClipsChanged();
  };

  const handleExportCategory = async () => {
    const { categoryId } = filters;
    if (categoryId === null || filteredClips.length === 0) {
      showWarning(t("app.clips.selectCategoryToExport"));
      return;
    }

    try {
      setIsExporting(true);

      // Get clips for the selected category
      const clipsToExport = filteredClips.filter(clip => clipInCategory(clip, categoryId));

      if (clipsToExport.length === 0) {
        showWarning(t("app.clips.noClipsInCategoryToExport"));
        return;
      }

      console.log("Attempting to export clips:", {
        categoryId,
        clipsToExport: clipsToExport.map(c => ({
          id: c.id,
          title: c.title,
          path: c.output_path,
        })),
      });

      const result = await window.electronAPI.exportClipsByCategory({
        categoryIds: [categoryId],
        // The main process groups by exact id; every clip here already belongs to
        // the selected category (subcategory clips included), so say so.
        clips: clipsToExport.map(clip => ({
          id: clip.id,
          title: clip.title,
          output_path: clip.output_path,
          categories: JSON.stringify([categoryId]),
        })),
      });

      if (!result || typeof result.count !== "number") {
        throw new Error("Invalid export result received");
      }

      if (result.count === 0) {
        console.error("Export returned 0 clips. Export result:", result);
        showWarning(t("app.clips.exportNoneWarning"));
      } else {
        showSuccess(t("app.clips.exportSuccess", { count: result.count, dir: result.exportDir }));
        recordExportedClips(result.count);
      }
    } catch (error) {
      console.error("Error exporting clips:", error);
      showError(t("app.clips.exportErrorGeneric", { error: error instanceof Error ? error.message : "Unknown error" }));
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportAll = async () => {
    if (filteredClips.length === 0) {
      showWarning(t("app.clips.noClipsToExport"));
      return;
    }

    try {
      setIsExporting(true);

      // Get all unique category IDs and their clips
      const categoryClips = new Map<number, Clip[]>();

      filteredClips.forEach(clip => {
        parseIds(clip.categories).forEach(catId => {
          const existing = categoryClips.get(catId) || [];
          categoryClips.set(catId, [...existing, clip]);
        });
      });

      const categoryIds = Array.from(categoryClips.keys());

      if (categoryIds.length === 0) {
        showWarning(t("app.clips.noCategoriesInClips"));
        return;
      }

      console.log("Attempting to export all clips:", {
        categories: categoryIds,
        clipsInfo: Array.from(categoryClips.entries()).map(
          ([catId, clips]) => ({
            categoryId: catId,
            clips: clips.map(c => ({
              id: c.id,
              title: c.title,
              path: c.output_path,
            })),
          })
        ),
      });

      const result = await window.electronAPI.exportClipsByCategory({
        categoryIds,
        clips: filteredClips.map(clip => ({
          id: clip.id,
          title: clip.title,
          output_path: clip.output_path,
          categories: clip.categories,
        })),
      });

      if (!result || typeof result.count !== "number") {
        throw new Error("Invalid export result received");
      }

      if (result.count === 0) {
        console.error("Export returned 0 clips. Export result:", result);
        showWarning(t("app.clips.exportNoneWarning"));
      } else {
        showSuccess(t("app.clips.exportSuccess", { count: result.count, dir: result.exportDir }));
        recordExportedClips(result.count);
      }
    } catch (error) {
      console.error("Error exporting clips:", error);
      showError(t("app.clips.exportErrorGeneric", { error: error instanceof Error ? error.message : "Unknown error" }));
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportData = async () => {
    if (!currentProject) return;

    try {
      setIsExporting(true);
      const result = await window.electronAPI.exportClipsData(currentProject.id);
      if (result) {
        showSuccess(t("app.clips.exportDataSuccess", { count: result.count, path: result.filePath }));
      }
    } catch (error) {
      console.error("Error exporting clips data:", error);
      showError(withCause(t("app.clips.exportDataError"), error));
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportXml = async () => {
    if (!currentProject) return;

    try {
      setIsExporting(true);
      const result = await window.electronAPI.exportClipsXml(currentProject.id);
      if (result) {
        showSuccess(t("app.clips.exportDataSuccess", { count: result.count, path: result.filePath }));
      }
    } catch (error) {
      console.error("Error exporting Sportscode XML:", error);
      showError(withCause(t("app.clips.exportDataError"), error));
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportZip = async () => {
    if (!currentProject || filteredClips.length === 0) return;

    try {
      setIsExporting(true);
      const result = await window.electronAPI.exportClipsZip({
        projectId: currentProject.id,
        clipIds: filteredClips.map(clip => clip.id),
        untagged: t("app.clips.exportZipUntagged"),
      });
      if (result) {
        showSuccess(t("app.clips.exportZipSuccess", { count: result.count, path: result.filePath }));
        if (result.skipped > 0) {
          showWarning(t("app.clips.exportZipSkipped", { count: result.skipped }));
        }
        recordExportedClips(result.count);
      }
    } catch (error) {
      console.error("Error exporting clips zip:", error);
      showError(withCause(t("app.clips.exportDataError"), error));
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveSession = async () => {
    if (!currentProject) return;

    try {
      setIsExporting(true);
      const result = await window.electronAPI.saveSession(currentProject.id);
      if (result) {
        showSuccess(t("app.clips.saveSessionSuccess"));
      }
    } catch (error) {
      console.error("Error saving session:", error);
      showError(withCause(t("app.clips.saveSessionError"), error));
    } finally {
      setIsExporting(false);
    }
  };

  const openClipFolder = async () => {
    try {
      await window.electronAPI.openClipFolder();
    } catch (error) {
      console.error("Error opening clip folder:", error);
    }
  };

  // Subcategories live under their parent, so look in both levels.
  const getCategoryName = (categoryId: number): string =>
    findCategory(categories, categoryId)?.name ?? t("app.clips.unknown");

  return (
    <div className={styles.clipLibrary}>
      {/* Fixed Header */}
      <div className={styles.clipLibraryHeader}>
        <div className={styles.headerTop}>
        <h3>{t("app.clips.library")}</h3>
        {currentProject && (
          <span className={styles.summary}>
            {t("app.clips.filter.summary", {
              shown: summary.shown,
              total: summary.total,
              duration: formatDuration(summary.seconds),
            })}
          </span>
        )}
          <div className={styles.exportDropdown} ref={exportMenuRef}>
            <button
              ref={exportButtonRef}
              type="button"
              onClick={() => setExportMenuOpen(prev => !prev)}
              disabled={isExporting || clips.length === 0}
              className={styles.exportBtn}
              aria-expanded={exportMenuOpen}
              aria-haspopup="true"
            >
              {isExporting ? (
                t("app.clips.exportingClips")
              ) : (
                <>
                  {t("app.clips.export")}
                  <Chevron className={styles.exportChevron} />
                </>
              )}
            </button>
            {exportMenu.mounted && (
              <div
                className={styles.exportMenu}
                role="menu"
                data-closing={exportMenu.closing || undefined}
                onKeyDown={onExportMenuKeyDown}
              >
                <button
                  type="button"
                  role="menuitem"
                  className={styles.exportMenuItem}
                  disabled={filteredClips.length === 0}
                  onClick={() => {
                    setExportMenuOpen(false);
                    filters.categoryId !== null ? handleExportCategory() : handleExportAll();
                  }}
                >
                  <FontAwesomeIcon icon={faVideoFile} />
                  {t("app.clips.exportVideoFiles")}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={styles.exportMenuItem}
                  disabled={filteredClips.length === 0}
                  onClick={() => {
                    setExportMenuOpen(false);
                    handleExportZip();
                  }}
                >
                  <FontAwesomeIcon icon={faFileZipper} />
                  {t("app.clips.exportZip")}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={styles.exportMenuItem}
                  onClick={() => {
                    setExportMenuOpen(false);
                    handleExportData();
                  }}
                >
                  <FontAwesomeIcon icon={faTable} />
                  {t("app.clips.exportCsvJson")}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={styles.exportMenuItem}
                  onClick={() => {
                    setExportMenuOpen(false);
                    handleSaveSession();
                  }}
                >
                  <FontAwesomeIcon icon={faFloppyDisk} />
                  {t("app.clips.saveSession")}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={styles.exportMenuItem}
                  onClick={() => {
                    setExportMenuOpen(false);
                    handleExportXml();
                  }}
                >
                  <FontAwesomeIcon icon={faFileCode} />
                  {t("app.clips.exportSportscode")}
                </button>
              </div>
            )}
          </div>
        </div>
        <div className={styles.libraryActions}>
          <button
            type="button"
            onClick={() => present(sortedClips)}
            disabled={sortedClips.length === 0}
            className={`${styles.textBtn} ${styles.textBtnStrong}`}
          >
            <FontAwesomeIcon icon={faPlay} /> {t("app.present.present")}
          </button>
          <button
            type="button"
            onClick={openClipFolder}
            className={styles.textBtn}
          >
            <FontAwesomeIcon icon={faFolder} /> {t("app.clips.openFolder")}
          </button>
          <button
            type="button"
            onClick={() => setShowShare(true)}
            disabled={!currentProject}
            className={styles.textBtn}
          >
            <FontAwesomeIcon icon={faShareNodes} /> {t("app.share.button")}
          </button>
        </div>
        {isExporting && (
          <div className={styles.exportProgress}>
            <PlayheadProgress value={null} label={t("app.clips.exportingClips")} />
          </div>
        )}
      </div>

      {/* Scrollable Content */}
      <div className={`${styles.clipLibraryContent} ${showTable ? styles.tableView : ""}`}>
        {!currentProject ? (
          <div className={styles.emptyState}>
            <div>
              <h4>
                <FontAwesomeIcon icon={faVideo} /> {t("app.clips.noProjectLoaded")}
              </h4>
              <p>{t("app.clips.selectVideoToStart")}</p>
            </div>
          </div>
        ) : (
          <>
            <ClipFilterBar
              clips={clips}
              categories={categories}
              players={players}
              filters={filters}
              onFiltersChange={setFilters}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onToggleSort={toggleSort}
            />

            <div className={styles.viewRow}>
              <div className={styles.viewToggle} role="group" aria-label={t("app.clips.library")}>
                <button
                  type="button"
                  onClick={() => changeViewMode("grid")}
                  aria-pressed={viewMode === "grid"}
                  className={`${styles.viewToggleBtn} ${
                    viewMode === "grid" ? styles.viewToggleActive : ""
                  }`}
                >
                  {t("app.clips.table.viewGrid")}
                </button>
                <button
                  type="button"
                  onClick={() => changeViewMode("table")}
                  aria-pressed={viewMode === "table"}
                  className={`${styles.viewToggleBtn} ${
                    viewMode === "table" ? styles.viewToggleActive : ""
                  }`}
                >
                  {t("app.clips.table.viewTable")}
                </button>
              </div>
            </div>

            <MissingClipFiles
              key={currentProject.id}
              projectId={currentProject.id}
              count={withoutFile}
              onClipsChanged={onClipsChanged}
            />

            {/* One hint at a time: the donation nudge takes the band while it shows */}
            {showDonationNudge && (
              <ContextualHint
                hintId="donation-nudge"
                message={t("app.donation.nudge", { count: DONATION_NUDGE_THRESHOLD })}
                action={{
                  label: t("app.donation.nudgeAction"),
                  onClick: () => window.electronAPI.openExternal(DONATION_URL),
                }}
                onDismiss={dismissDonationNudge}
              />
            )}

            {/* First clip hint */}
            {!showDonationNudge && clips.length === 1 && (
              <ContextualHint
                hintId="first-clip"
                message={t("app.hints.firstClip")}
              />
            )}

            {/* Nudge toward exporting once a few clips exist */}
            {!showDonationNudge && clips.length >= 3 && withoutFile === 0 && (
              <ContextualHint
                hintId="first-export"
                message={t("app.hints.firstExport")}
              />
            )}

            {/* Clips, as cards or as the editable table */}
            {showTable ? (
              <ClipTable
                clips={sortedClips}
                categories={categories}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onToggleSort={toggleSort}
                onPlay={clip => present([clip])}
                currentClipId={selectedClipId}
                onJumpToSource={onJumpToSource}
                onUpdate={handleUpdateClip}
                onUpdateEach={handleUpdateEach}
                onDeleteMany={handleDeleteMany}
              />
            ) : (
            <div className={styles.clipsGrid}>
              {sortedClips.length === 0 ? (
                <div className={styles.emptyState}>
                  {filters.categoryId === null ? (
                    <div>
                      <h4>{t("app.clips.noClipsYet")}</h4>
                      <p>
                        <Trans
                          i18nKey="app.clips.startCuttingClips"
                          values={{
                            markIn: markKeys.markInKey.toUpperCase(),
                            markOut: markKeys.markOutKey.toUpperCase(),
                          }}
                          components={{ key: <Keycap /> }}
                        />
                      </p>
                    </div>
                  ) : (
                    <div>
                      <h4>
                        {t("app.clips.noClipsInCategory")}{" "}
                        {getCategoryName(filters.categoryId)}
                      </h4>
                      <p>{t("app.clips.createClipsInCategory")}</p>
                    </div>
                  )}
                </div>
              ) : (
                sortedClips.map(clip => {
                  return (
                    <div
                      key={clip.id}
                      className={`${styles.clipCard} ${selectedClipId === clip.id ? styles.selected : ""}`}
                      aria-current={selectedClipId === clip.id ? "true" : undefined}
                    >
                      {/* Clip Thumbnail */}
                      <div className={styles.clipThumbnail}>
                        {clip.thumbnail_path ? (
                          <img
                            src={formatVideoSrc(clip.thumbnail_path)}
                            alt={clip.title}
                            className={styles.thumbnailImage}
                          />
                        ) : (
                          <div className={styles.thumbnailPlaceholder}>
                            <span className={styles.playIcon}>▶️</span>
                          </div>
                        )}
                        <div className={styles.clipDuration}>
                          {formatTime(clip.duration)}
                        </div>
                      </div>

                      {/* Clip Info */}
                      <div className={styles.clipInfo}>
                        {edit.isEditing(clip.id, "title") ? (
                          <div className={styles.inlineEditor}>
                            <textarea
                              ref={edit.editorRef}
                              rows={1}
                              className={`${styles.inlineInput} ${styles.inlineTitleInput}`}
                              value={edit.draft}
                              onChange={event => {
                                edit.setDraft(event.target.value);
                                autoGrow(event.target);
                              }}
                              onBlur={() => edit.commit(clip)}
                              onKeyDown={event => edit.onKeyDown(event, clip)}
                              aria-label={t("app.clips.table.editTitle")}
                              aria-describedby={editHintId}
                            />
                            <div id={editHintId} className={styles.editHint}>
                              {t("app.clips.table.editHint")}
                            </div>
                          </div>
                        ) : (
                          <h4 className={styles.clipTitle}>
                            <button
                              type="button"
                              className={styles.clipTitleButton}
                              title={clip.title}
                              onClick={() => edit.start(clip, "title")}
                              {...edit.openerProps(clip.id, "title")}
                              aria-label={`${t("app.clips.table.editTitle")}: ${clip.title}`}
                            >
                              {clip.title}
                            </button>
                          </h4>
                        )}

                        {/* Categories */}
                        <div className={styles.clipCategories}>
                          <ClipCategoryTags clip={clip} categories={categories} empty={null} />
                        </div>

                        {/* Notes */}
                        {edit.isEditing(clip.id, "notes") ? (
                          <div className={styles.inlineEditor}>
                            <textarea
                              ref={edit.editorRef}
                              rows={2}
                              className={`${styles.inlineInput} ${styles.inlineNotesInput}`}
                              value={edit.draft}
                              placeholder={t("app.clips.table.notesPlaceholder")}
                              onChange={event => {
                                edit.setDraft(event.target.value);
                                autoGrow(event.target);
                              }}
                              onBlur={() => edit.commit(clip)}
                              onKeyDown={event => edit.onKeyDown(event, clip)}
                              aria-label={t("app.clips.table.editNotes")}
                              aria-describedby={editHintId}
                            />
                            <div id={editHintId} className={styles.editHint}>
                              {t("app.clips.table.editHintNotes")}
                            </div>
                          </div>
                        ) : clip.notes ? (
                          <button
                            type="button"
                            className={`${styles.clipNotes} ${styles.clipNotesButton}`}
                            title={clip.notes}
                            onClick={() => edit.start(clip, "notes")}
                            {...edit.openerProps(clip.id, "notes")}
                            aria-label={t("app.clips.table.editNotes")}
                          >
                            {clip.notes}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={styles.addNoteButton}
                            onClick={() => edit.start(clip, "notes")}
                            {...edit.openerProps(clip.id, "notes")}
                          >
                            {t("app.clips.table.notesPlaceholder")}
                          </button>
                        )}

                        {/* Metadata */}
                        <div className={styles.clipMetadata}>
                          {clip.quarter && <span className={styles.metaText}>{clip.quarter}</span>}
                          <span className={styles.metaText}>{formatTime(clip.start_time)}</span>
                          <StatusControl
                            status={clip.status ?? null}
                            label={t("app.clips.table.columnStatus")}
                            onChange={s => void handleUpdateClip(clip.id, { status: s })}
                          />
                          <span className={styles.clipActions}>
                            <button
                              type="button"
                              onClick={() => onJumpToSource(clip)}
                              className={styles.actionBtn}
                              title={t("app.projects.jumpToSource")}
                              aria-label={t("app.projects.jumpToSource")}
                            >
                              <FontAwesomeIcon icon={faFilm} />
                            </button>
                            <button
                              type="button"
                              onClick={() => present([clip])}
                              disabled={!clip.output_path}
                              className={styles.actionBtn}
                              title={t("app.clips.playClip")}
                              aria-label={t("app.clips.playClip")}
                            >
                              <FontAwesomeIcon icon={faPlay} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteClip(clip.id)}
                              className={`${styles.actionBtn} ${styles.deleteBtn}`}
                              title={t("app.clips.deleteClipTooltip")}
                              aria-label={t("app.clips.deleteClipTooltip")}
                            >
                              <FontAwesomeIcon icon={faTrash} />
                            </button>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            )}

            {/* Export Instructions */}
            {filteredClips.length > 0 && (
              <div className={styles.exportInfo}>
                <h4>
                  <FontAwesomeIcon icon={faFileExport} /> {t("app.clips.exportSectionTitle")}
                </h4>
                <p>
                  {filters.categoryId !== null
                    ? t("app.clips.exportCategoryClips", { category: getCategoryName(filters.categoryId) })
                    : t("app.clips.exportOrganizedClips")}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {presented && (
        <PresentMode
          clips={presented}
          categories={categories}
          onClose={() => setPresented(null)}
          onVideoError={() => {
            // One clip has nothing to move on to, and the toast shows under the overlay.
            if (presented.length > 1) return;
            setPresented(null);
            showError(t("app.clips.errorPlayingClip"));
          }}
        />
      )}

      {currentProject && (
        <ShareProjectModal
          isOpen={showShare}
          project={currentProject}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
});
