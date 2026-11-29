import React, { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faVideo, faFilm } from "@fortawesome/free-solid-svg-icons";
import styles from "../styles/ProjectSelector.module.css";
import { YouTubeImport } from "./YouTubeImport";
import { OpenSharedProjectModal } from "./OpenSharedProjectModal";
import { ShareReviewModal } from "./ShareReviewModal";
import type { OpenSharedResult, ShareReview } from "../../shared/shareReview";
import { openSharedError } from "../utils/shareMessages";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useToastContext } from "../contexts/ToastContext";
import { useConfirm } from "../contexts/ConfirmContext";
import { withCause } from "../utils/errors";
import { removePref } from "../utils/storage";
import { projectPrefKeys } from "../utils/projectPlayback";

export interface Project {
  id: number;
  name: string;
  video_path: string;
  video_name: string;
  description?: string;
  uid: string;
  created_at: string;
  last_opened: string;
}

interface ProjectSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onRenameProject: (id: number, name: string) => void;
  onSelectProject: (project: Project) => void;
  /** Relinks the project's missing video, then opens it. */
  onLocateProject: (project: Project) => void;
  onCreateNew: () => void;
  onLoadVideoByPath?: (filePath: string) => void;
}

const Icon: React.FC<{ paths: string[]; size?: number; strokeWidth?: number }> = ({ paths, size = 16, strokeWidth = 1.6 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={strokeWidth} aria-hidden="true">
    {paths.map(d => <path key={d} d={d} />)}
  </svg>
);

export const ProjectSelector: React.FC<ProjectSelectorProps> = ({
  isOpen,
  onClose,
  onSelectProject,
  onLocateProject,
  onRenameProject,
  onCreateNew,
  onLoadVideoByPath,
}) => {
  const { t, i18n } = useTranslation();
  const trapRef = useFocusTrap(isOpen);
  const { showError, showSuccess, showInfo } = useToastContext();
  // The copy-or-use-in-place question, for a new project or for a review's new videos.
  const [sharedChoice, setSharedChoice] = useState<{
    choice: { videoBytes: number; canCopy: boolean };
    finish: (copyVideos: boolean) => Promise<OpenSharedResult>;
    failure: string;
  } | null>(null);
  const [sharedReview, setSharedReview] = useState<{ name: string; review: ShareReview } | null>(null);
  const { confirm } = useConfirm();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [missingPaths, setMissingPaths] = useState<Record<string, boolean>>({});

  const [renaming, setRenaming] = useState<{ id: number; name: string } | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);

  const renameTrigger = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!renaming && !isRenaming) {
      if (isOpen) renameTrigger.current?.focus();
      renameTrigger.current = null;
    }
  }, [renaming, isRenaming, isOpen]);

  const submitRename = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!renaming || !renaming.name.trim() || isRenaming) return;
    const { id } = renaming;
    const name = renaming.name.trim();
    try {
      setIsRenaming(true);
      if (!(await window.electronAPI.renameProject(id, name))) {
        showError(t("app.projects.renameError"));
        return;
      }
      setProjects((list) => list.map((project) => project.id === id ? { ...project, name } : project));
      onRenameProject(id, name);
      setRenaming(null);
    } catch (error) {
      showError(withCause(t("app.projects.renameError"), error));
    } finally {
      setIsRenaming(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadProjects();
    } else {
      setRenaming(null);
    }
  }, [isOpen]);

  // The list replaces its rows when the projects arrive, which can drop the
  // focus the trap gave on open. Put it back on the first Open button.
  useEffect(() => {
    const dialog = trapRef.current;
    if (!isOpen || isLoading || !dialog || dialog.contains(document.activeElement)) return;
    (dialog.querySelector<HTMLElement>("[data-autofocus]") ??
      dialog.querySelector<HTMLElement>("button:not([disabled])"))?.focus();
  }, [isOpen, isLoading, projects]);

  // Escape inside the dialog is handled on it; this covers focus that fell to
  // the page behind, without reacting to Escape in a dialog stacked on top.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && event.target === document.body && !renaming) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, renaming, onClose]);

  const loadProjects = async () => {
    try {
      setIsLoading(true);
      const projectsData = await window.electronAPI.getProjects();
      // Sort by last_opened (most recent first)
      const sortedProjects = projectsData.sort(
        (a, b) =>
          new Date(b.last_opened).getTime() - new Date(a.last_opened).getTime(),
      );
      setProjects(sortedProjects);

      const paths = sortedProjects.map((p: Project) => p.video_path);
      if (paths.length > 0) {
        const existence = await window.electronAPI.checkPathsExist(paths);
        const missing: Record<string, boolean> = {};
        for (const p of paths) {
          if (!existence[p]) missing[p] = true;
        }
        setMissingPaths(missing);
      } else {
        setMissingPaths({});
      }
    } catch (error) {
      console.error("Error loading projects:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Date only, as the board draws it: the time would push "Created" onto a second line.
  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "numeric" });

  const handleDeleteProject = async (
    project: Project,
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();

    if (
      await confirm({
        message: t("app.projects.confirmDelete", { name: project.name }),
        danger: true,
        confirmLabel: t("app.projects.deleteProject"),
      })
    ) {
      try {
        const videos = await window.electronAPI.getProjectVideos(project.id);
        await window.electronAPI.deleteProject(project.id);
        projectPrefKeys(project.id, videos.map(video => video.id)).forEach(removePref);
        loadProjects();
      } catch (error) {
        console.error("Error deleting project:", error);
        showError(withCause(t("app.projects.deleteError"), error));
      }
    }
  };

  const handleOpenShared = async () => {
    try {
      const result = await window.electronAPI.openSharedProject();
      if (result?.status === "review") {
        setSharedReview(result);
      } else if (result?.status === "applied") {
        showInfo(t("app.review.alreadyApplied", { name: result.name }), 8000);
      } else if (result?.status === "choose") {
        setSharedChoice({ choice: result, finish: window.electronAPI.finishSharedProject, failure: "app.openShared.failed" });
      } else if (result?.status === "imported") {
        showSuccess(t("app.projects.importSessionSuccess"));
        onSelectProject(result.project);
      }
    } catch (error) {
      console.error("Error opening shared project:", error);
      showError(openSharedError(t, error));
    }
  };

  if (!isOpen) return null;

  return (
    <div
      ref={trapRef}
      className={styles.modal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-selector-title"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        if (renaming) {
          if (!isRenaming) setRenaming(null);
        } else {
          onClose();
        }
      }}
    >
      <div className={styles.modalContent}>
        <div className={styles.modalHeader}>
          <h2 id="project-selector-title">{t("app.projects.selectProjectTitle")}</h2>
          <button
            type="button"
            className={styles.modalClose}
            onClick={onClose}
            aria-label={t("app.buttons.close")}
          >
            <Icon paths={["M6 6l12 12M18 6L6 18"]} size={14} strokeWidth={2} />
          </button>
        </div>

        <div className={styles.modalBody}>
          <section className={styles.recentPane} aria-labelledby="recent-projects-heading">
            {isLoading ? (
              <div className={styles.loading}>
                <FontAwesomeIcon icon={faFilm} spin />
                <p>{t("app.projects.loading")}</p>
              </div>
            ) : projects.length > 0 ? (
              <>
                <div className={styles.sectionHeader}>
                  <h3 id="recent-projects-heading">{t("app.projects.recentProjects")}</h3>
                  <span className={styles.projectCount}>{projects.length}</span>
                </div>

                <div className={styles.projectsList}>
                  {projects.map((project, index) => {
                    const isMissing = !!missingPaths[project.video_path];
                    const nameId = `project-name-${project.id}`;
                    return (
                    <React.Fragment key={project.id}>
                    <div
                      className={`${styles.projectRow} ${index === 0 ? styles.current : ""}`}
                      onClick={() => onSelectProject(project)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                          e.preventDefault();
                          onSelectProject(project);
                        }
                      }}
                    >
                      <div className={styles.projectInfo}>
                        <div className={styles.projectNameRow}>
                          <h4 id={nameId} className={styles.projectName}>{project.name}</h4>
                          <button
                            type="button"
                            className={styles.renameBtn}
                            onClick={(event) => {
                              event.stopPropagation();
                              renameTrigger.current = event.currentTarget;
                              setRenaming({ id: project.id, name: project.name });
                            }}
                            disabled={isRenaming}
                            title={t("app.projects.renameProject")}
                            aria-label={t("app.projects.renameProject")}
                            aria-expanded={renaming?.id === project.id}
                          >
                            <Icon paths={["M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"]} size={14} />
                          </button>
                          {index === 0 && (
                            <span className={styles.tag}>{t("app.projects.lastProjectTag")}</span>
                          )}
                        </div>
                        {project.description && (
                          <p className={styles.projectDescription}>
                            {project.description}
                          </p>
                        )}
                        <div className={styles.videoLine}>
                          <span className={styles.projectVideo}>{project.video_name}</span>
                          {isMissing && (
                            <>
                              <span className={styles.tag} title={t("app.projects.videoMissingTitle")}>
                                <Icon paths={["M12 4l9 16H3z", "M12 10v4M12 17v.5"]} size={11} strokeWidth={2} />
                                {t("app.projects.videoMissingBadge")}
                              </span>
                              <button
                                type="button"
                                className={styles.locateBtn}
                                aria-describedby={nameId}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onLocateProject(project);
                                }}
                              >
                                {t("app.projects.locateVideoAction")}
                              </button>
                            </>
                          )}
                        </div>
                        <div className={styles.projectMeta}>
                          <span>
                            {t("app.projects.lastOpened")}: <span className={styles.mono}>{formatDate(project.last_opened)}</span>
                          </span>
                          <span>
                            {t("app.projects.created")}: <span className={styles.mono}>{formatDate(project.created_at)}</span>
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={styles.openBtn}
                        aria-describedby={nameId}
                        data-autofocus={index === 0 ? "" : undefined}
                        onClick={(event) => {
                          event.stopPropagation();
                          onSelectProject(project);
                        }}
                      >
                        {t("app.projects.open")}
                      </button>
                      <button
                        type="button"
                        className={styles.deleteBtn}
                        onClick={(e) => handleDeleteProject(project, e)}
                        title={t("app.projects.deleteProject")}
                        aria-label={t("app.projects.deleteProject")}
                      >
                        <Icon paths={["M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"]} size={15} />
                      </button>
                    </div>
                    {renaming?.id === project.id && (
                      <form className={styles.renameForm} onSubmit={submitRename}>
                        <label htmlFor="rename-project">{t("app.projects.chooserNameLabel")}</label>
                        <input
                          id="rename-project"
                          value={renaming.name}
                          maxLength={200}
                          autoFocus
                          onFocus={(event) => event.currentTarget.select()}
                          onChange={(event) => setRenaming({ id: project.id, name: event.target.value })}
                          disabled={isRenaming}
                        />
                        <button type="submit" className={styles.saveBtn} disabled={isRenaming || !renaming.name.trim()}>
                          {t("app.buttons.save")}
                        </button>
                        <button type="button" disabled={isRenaming} onClick={() => setRenaming(null)}>
                          {t("app.buttons.cancel")}
                        </button>
                      </form>
                    )}
                    </React.Fragment>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className={styles.emptyState}>
                <FontAwesomeIcon icon={faVideo} />
                <h3 id="recent-projects-heading">{t("app.projects.noProjectsYet")}</h3>
                <p>{t("app.projects.noProjectsDescription")}</p>
              </div>
            )}
          </section>

          <div className={styles.newPane}>
            <div className={styles.createRow}>
              <button type="button" className={styles.createNewBtn} onClick={onCreateNew}>
                <Icon paths={["M12 5v14M5 12h14"]} />
                <span>
                  <span className={styles.actionLabel}>{t("app.projects.createNew")}</span>
                  <span className={styles.actionNote}>{t("app.projects.createNewDescription")}</span>
                </span>
              </button>
            </div>
            <button type="button" className={styles.actionRow} onClick={handleOpenShared}>
              <Icon paths={["M3 6.5h6l2 2h10v10H3z"]} />
              <span>
                <span className={styles.actionLabel}>{t("app.openShared.title")}</span>
                <span className={styles.actionNote}>{t("app.openShared.description")}</span>
              </span>
            </button>
            {onLoadVideoByPath && (
              <YouTubeImport onVideoDownloaded={onLoadVideoByPath} />
            )}
          </div>

          {sharedChoice && (
            <OpenSharedProjectModal
              {...sharedChoice}
              onImported={onSelectProject}
              onClose={() => setSharedChoice(null)}
            />
          )}
          {sharedReview && (
            <ShareReviewModal
              name={sharedReview.name}
              review={sharedReview.review}
              onMerged={onSelectProject}
              onChoose={(choice, selections) => {
                setSharedReview(null);
                setSharedChoice({
                  choice,
                  finish: copyVideos => window.electronAPI.applySharedReview(selections, copyVideos),
                  failure: "app.review.failed",
                });
              }}
              onClose={() => setSharedReview(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
};
