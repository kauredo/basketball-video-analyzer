import type { ProjectVideo } from "./projectVideos";
import type { OpenSharedResult, ReviewSelections } from "../shared/shareReview";
import type { FieldBoxes, ScoreboardCrop, ScoreboardData, ScoreboardLayout, StoredSample } from "../shared/scoreboardLayout";
import { contextBridge, ipcRenderer } from "electron";

export interface ShareProgress {
  copiedBytes: number;
  totalBytes: number;
  copiedFiles: number;
  totalFiles: number;
}

export interface ElectronAPI {
  // The renderer has no `process`, so the preload passes the OS on.
  platform: string;
  // System operations
  systemCheck: () => Promise<{
    success: boolean;
    issues: string[];
    warnings: string[];
    system: {
      platform: string;
      arch: string;
      nodeVersion: string;
      ffmpegPath: string;
      clipsDirectory: string;
    } | null;
  }>;
  cancelClipCreation: (
    processId: string
  ) => Promise<{ success: boolean; reason?: string }>;

  // Video operations
  selectVideoFile: () => Promise<string | null>;
  cutVideoClip: (params: {
    inputPath: string;
    startTime: number;
    endTime: number;
    title: string;
    categories: number[];
    players?: number[];
    quarter?: string | null;
    courtX?: number | null;
    courtY?: number | null;
    notes?: string;
    projectId: number;
    overlayImage?: string;
    drawings?: Array<{
      image: string;
      timestamp: number;
      seconds: number;
      pause: boolean;
    }>;
    drawingsKey?: string;
  }) => Promise<any>;
  rerenderClipDrawings: (params: {
    clipId: number;
    drawings: Array<{
      image: string;
      timestamp: number;
      seconds: number;
      pause: boolean;
    }>;
    drawingsKey: string;
  }) => Promise<any>;
  exportAnnotatedFrame: (params: {
    inputPath: string;
    time: number;
    overlayImage: string;
  }) => Promise<{ filePath: string } | null>;
  openClipFolder: () => Promise<void>;
  playClip: (clipPath: string) => Promise<void>;
  exportClipsByCategory: (params: {
    categoryIds: number[];
    clips: Array<{
      id: number;
      title: string;
      output_path: string;
      categories: string;
    }>;
  }) => Promise<{ count: number; exportDir: string }>;

  // Project operations
  createProject: (project: {
    name: string;
    video_path: string;
    video_name: string;
    description?: string;
  }) => Promise<any>;
  getProjectsByVideoPath: (videoPath: string) => Promise<any[]>;
  getProjects: () => Promise<any[]>;
  getProjectVideos: (id: number) => Promise<ProjectVideo[]>;
  addProjectVideo: (id: number) => Promise<ProjectVideo | null>;
  getDbStatus: () => Promise<{
    ok: boolean;
    error: string | null;
    dbPath: string;
    logPath: string;
  }>;
  renameProject: (id: number, name: string) => Promise<boolean>;
  updateProjectLastOpened: (projectId: number) => Promise<boolean>;
  relinkVideoPath: (
    oldVideoPath: string,
    newVideoPath: string,
    newVideoName: string
  ) => Promise<"ok" | "duplicate" | "failed">;
  deleteProject: (id: number) => Promise<boolean>;
  checkPathsExist: (paths: string[]) => Promise<Record<string, boolean>>;
  receivedVideoChanged: (videoPath: string) => Promise<boolean>;

  // Category operations
  getCategories: (projectId: number) => Promise<any[]>;
  getCategoriesHierarchical: (projectId: number) => Promise<any[]>;
  createCategory: (category: any) => Promise<any>;
  clearProjectCategories: (projectId: number) => Promise<boolean>;
  updateCategory: (id: number, updates: any) => Promise<boolean>;
  deleteCategory: (id: number) => Promise<boolean>;
  savePreset: (presetName: string, categories: any[]) => Promise<boolean>;
  loadPreset: (presetName: string) => Promise<any[]>;
  getPresets: () => Promise<string[]>;
  deletePreset: (presetName: string) => Promise<boolean>;

  // Player operations
  getPlayers: (projectId: number) => Promise<any[]>;
  createPlayer: (player: any) => Promise<any>;
  updatePlayer: (id: number, updates: any) => Promise<boolean>;
  deletePlayer: (id: number) => Promise<boolean>;

  // Annotation operations (saved telestration drawings)
  getAnnotations: (projectId: number, videoPath: string) => Promise<any[]>;
  createAnnotation: (annotation: {
    project_id: number;
    video_path: string;
    timestamp: number;
    data: string;
    display_seconds?: number | null;
    pause_playback?: boolean;
  }) => Promise<any>;
  updateAnnotationTiming: (
    id: number,
    updates: { display_seconds?: number | null; pause_playback?: boolean }
  ) => Promise<boolean>;
  deleteAnnotation: (id: number) => Promise<boolean>;

  // Clip operations
  getClips: (projectId?: number) => Promise<any[]>;
  updateClip: (id: number, updates: any) => Promise<boolean>;
  deleteClip: (id: number) => Promise<boolean>;

  // Export clips data
  exportClipsData: (projectId: number) => Promise<{ filePath: string; count: number } | null>;
  exportClipsXml: (projectId: number) => Promise<{ filePath: string; count: number } | null>;
  exportScoutingReport: (params: {
    projectId: number;
    recordingId?: number;
    report: unknown;
    dots: Array<{ x: number; y: number; color: string; label: string }>;
    legend: Array<{ color: string; label: string }>;
  }) => Promise<{ filePath: string } | null>;
  saveShotChart: (params: { projectId: number; png: Uint8Array }) => Promise<{ filePath: string } | null>;
  exportClipsZip: (params: {
    projectId: number;
    clipIds: number[];
    untagged: string;
  }) => Promise<{ filePath: string; count: number; skipped: number } | null>;
  openExternal: (url: string) => Promise<boolean>;
  getAppVersion: () => Promise<string>;
  setAppLanguage: (code: string) => Promise<boolean>;

  // Session operations
  saveSession: (projectId: number) => Promise<{ filePath: string; success: boolean } | null>;

  // Share project
  getShareSize: (projectId: number) => Promise<{ videoBytes: number; clipBytes: number }>;
  shareProject: (params: { projectId: number; includeVideos: boolean }) =>
    Promise<{ folderName: string; clips: number; videos: number } | null>;
  cancelShare: () => Promise<boolean>;
  showSharedProject: () => Promise<void>;
  onShareProgress: (callback: (data: ShareProgress) => void) => void;

  // Playable copies of videos the player can't open
  convertProjectVideo: (videoPath: string) => Promise<string | null>;
  getVideoFormat: (videoPath: string) => Promise<string | null>;
  cutClipFiles: (projectId: number) => Promise<{ cut: number; failed: number; error: string | null }>;
  cancelClipFiles: (projectId: number) => Promise<void>;
  onClipFilesProgress: (
    callback: (data: { projectId: number; progress: { current: number; total: number; percent: number } | null }) => void
  ) => void;
  cancelConvert: () => Promise<void>;
  onConvertProgress: (callback: (data: { name: string; percent: number | null; seconds: number } | null) => void) => void;

  // Read the scoreboard
  getScoreboard: (projectId: number) => Promise<ScoreboardData>;
  saveScoreboardLayout: (projectId: number, layout: ScoreboardLayout) => Promise<boolean>;
  getScoreboardFrame: (projectId: number, projectVideoId: number, time: number) =>
    Promise<{ dataUrl: string; width: number; height: number; time: number }>;
  getScoreboardCrops: (projectId: number, boxes: FieldBoxes, count: number) => Promise<ScoreboardCrop[]>;
  readScoreboard: (projectId: number, projectVideoId: number) =>
    Promise<{ status: "done"; samples: StoredSample[] } | { status: "cancelled" }>;
  cancelScoreboardRead: () => Promise<void>;
  /** Returns a function that stops listening. */
  onScoreboardProgress: (callback: (data: { projectVideoId: number; percent: number }) => void) => () => void;

  // Open shared project
  openSharedProject: () => Promise<OpenSharedResult | null>;
  finishSharedProject: (copyVideos: boolean) => Promise<OpenSharedResult>;
  discardSharedProject: () => Promise<void>;
  cancelSharedImport: () => Promise<boolean>;
  applySharedReview: (selections: ReviewSelections, copyVideos?: boolean) => Promise<OpenSharedResult>;
  onImportProgress: (callback: (data: ShareProgress) => void) => void;

  // YouTube operations
  downloadYoutubeVideo: (url: string) => Promise<{ filePath: string; fileName: string; success: boolean }>;
  cancelYoutubeDownload: () => Promise<boolean>;
  onYoutubeDownloadProgress: (callback: (data: { percent: number; status: string }) => void) => void;

  // Event listeners
  onClipProgress: (callback: (data: any) => void) => void;
  onClipCreated: (callback: (clip: any) => void) => void;
  onClipProcessId: (callback: (data: { processId: string }) => void) => void;
  onKeyBindingsChanged: (
    callback: (bindings: { markInKey: string; markOutKey: string }) => void
  ) => void;
  removeAllListeners: (channel: string) => void;
  resetDatabase: () => Promise<boolean>;

  // Settings operations
  getKeyBindings: () => Promise<{ markInKey: string; markOutKey: string }>;
  setKeyBinding: (params: {
    key: "markInKey" | "markOutKey";
    value: string;
  }) => Promise<void>;

  // Feedback
  onOpenFeedback: (callback: () => void) => void;

  // Update operations
  onUpdateDownloaded: (callback: (info: any) => void) => void;
  onUpdateError: (callback: (err: { message: string }) => void) => void;
}

const electronAPI: ElectronAPI = {
  platform: process.platform,
  // System operations
  systemCheck: () => ipcRenderer.invoke("system-check"),
  cancelClipCreation: (processId: string) =>
    ipcRenderer.invoke("cancel-clip-creation", processId),

  // Video operations
  selectVideoFile: () => ipcRenderer.invoke("select-video-file"),
  cutVideoClip: params => ipcRenderer.invoke("cut-video-clip", params),
  exportAnnotatedFrame: params =>
    ipcRenderer.invoke("export-annotated-frame", params),
  openClipFolder: () => ipcRenderer.invoke("open-clip-folder"),
  playClip: clipPath => ipcRenderer.invoke("play-clip", clipPath),
  exportClipsByCategory: params =>
    ipcRenderer.invoke("export-clips-by-category", params),

  // Project operations
  createProject: project => ipcRenderer.invoke("create-project", project),
  getProjectsByVideoPath: videoPath =>
    ipcRenderer.invoke("get-projects-by-video-path", videoPath),
  getProjects: () => ipcRenderer.invoke("get-projects"),
  getProjectVideos: id => ipcRenderer.invoke("get-project-videos", id),
  addProjectVideo: id => ipcRenderer.invoke("add-project-video", id),
  getDbStatus: () => ipcRenderer.invoke("get-db-status"),
  renameProject: (id, name) => ipcRenderer.invoke("rename-project", id, name),
  updateProjectLastOpened: projectId =>
    ipcRenderer.invoke("update-project-last-opened", projectId),
  relinkVideoPath: (oldVideoPath, newVideoPath, newVideoName) =>
    ipcRenderer.invoke(
      "relink-video-path",
      oldVideoPath,
      newVideoPath,
      newVideoName
    ),
  deleteProject: id => ipcRenderer.invoke("delete-project", id),
  checkPathsExist: paths => ipcRenderer.invoke("check-paths-exist", paths),
  receivedVideoChanged: videoPath => ipcRenderer.invoke("received-video-changed", videoPath),

  // Category operations
  getCategories: (projectId: number) =>
    ipcRenderer.invoke("get-categories", projectId),
  getCategoriesHierarchical: (projectId: number) =>
    ipcRenderer.invoke("get-categories-hierarchical", projectId),
  createCategory: category => ipcRenderer.invoke("create-category", category),
  clearProjectCategories: projectId =>
    ipcRenderer.invoke("clear-project-categories", projectId),
  updateCategory: (id, updates) =>
    ipcRenderer.invoke("update-category", id, updates),
  deleteCategory: id => ipcRenderer.invoke("delete-category", id),
  savePreset: (presetName, categories) =>
    ipcRenderer.invoke("save-preset", presetName, categories),
  loadPreset: presetName => ipcRenderer.invoke("load-preset", presetName),
  getPresets: () => ipcRenderer.invoke("get-presets"),
  deletePreset: presetName => ipcRenderer.invoke("delete-preset", presetName),

  // Player operations
  getPlayers: (projectId: number) =>
    ipcRenderer.invoke("get-players", projectId),
  createPlayer: player => ipcRenderer.invoke("create-player", player),
  updatePlayer: (id, updates) =>
    ipcRenderer.invoke("update-player", id, updates),
  deletePlayer: id => ipcRenderer.invoke("delete-player", id),

  // Annotation operations
  getAnnotations: (projectId: number, videoPath: string) =>
    ipcRenderer.invoke("get-annotations", projectId, videoPath),
  createAnnotation: annotation =>
    ipcRenderer.invoke("create-annotation", annotation),
  updateAnnotationTiming: (id, updates) =>
    ipcRenderer.invoke("update-annotation-timing", id, updates),
  deleteAnnotation: id => ipcRenderer.invoke("delete-annotation", id),

  // Clip operations
  getClips: projectId => ipcRenderer.invoke("get-clips", projectId),
  updateClip: (id, updates) => ipcRenderer.invoke("update-clip", id, updates),
  deleteClip: id => ipcRenderer.invoke("delete-clip", id),
  rerenderClipDrawings: params => ipcRenderer.invoke("rerender-clip-drawings", params),

  // Export clips data
  exportClipsData: (projectId: number) =>
    ipcRenderer.invoke("export-clips-data", projectId),
  exportClipsXml: (projectId: number) =>
    ipcRenderer.invoke("export-clips-xml", projectId),
  exportClipsZip: params => ipcRenderer.invoke("export-clips-zip", params),
  saveShotChart: params => ipcRenderer.invoke("save-shot-chart", params),
  exportScoutingReport: params => ipcRenderer.invoke("export-scouting-report", params),
  openExternal: (url: string) => ipcRenderer.invoke("open-external", url),
  setAppLanguage: code => ipcRenderer.invoke("set-app-language", code),
  getAppVersion: () => ipcRenderer.invoke("get-app-version"),

  // Session operations
  saveSession: (projectId: number) =>
    ipcRenderer.invoke("save-session", projectId),

  // Share project
  getShareSize: (projectId: number) => ipcRenderer.invoke("get-share-size", projectId),
  shareProject: params => ipcRenderer.invoke("share-project", params),
  cancelShare: () => ipcRenderer.invoke("cancel-share"),
  showSharedProject: () => ipcRenderer.invoke("show-shared-project"),
  onShareProgress: callback => {
    ipcRenderer.on("share-progress", (_event, data) => callback(data));
  },

  convertProjectVideo: videoPath => ipcRenderer.invoke("convert-project-video", videoPath),
  getVideoFormat: videoPath => ipcRenderer.invoke("get-video-format", videoPath),
  cutClipFiles: projectId => ipcRenderer.invoke("cut-clip-files", projectId),
  cancelClipFiles: projectId => ipcRenderer.invoke("cancel-clip-files", projectId),
  onClipFilesProgress: callback => {
    ipcRenderer.on("clip-files-progress", (_event, data) => callback(data));
  },
  cancelConvert: () => ipcRenderer.invoke("cancel-convert"),
  onConvertProgress: callback => {
    ipcRenderer.on("convert-progress", (_event, data) => callback(data));
  },

  getScoreboard: projectId => ipcRenderer.invoke("scoreboard-get", projectId),
  saveScoreboardLayout: (projectId, layout) => ipcRenderer.invoke("scoreboard-save-layout", projectId, layout),
  getScoreboardFrame: (projectId, projectVideoId, time) =>
    ipcRenderer.invoke("scoreboard-frame", projectId, projectVideoId, time),
  getScoreboardCrops: (projectId, boxes, count) => ipcRenderer.invoke("scoreboard-crops", projectId, boxes, count),
  readScoreboard: (projectId, projectVideoId) => ipcRenderer.invoke("scoreboard-read", projectId, projectVideoId),
  cancelScoreboardRead: () => ipcRenderer.invoke("scoreboard-cancel"),
  onScoreboardProgress: callback => {
    const listener = (_event: Electron.IpcRendererEvent, data: { projectVideoId: number; percent: number }) => callback(data);
    ipcRenderer.on("scoreboard-progress", listener);
    return () => {
      ipcRenderer.removeListener("scoreboard-progress", listener);
    };
  },

  // Open shared project
  openSharedProject: () => ipcRenderer.invoke("open-shared-project"),
  finishSharedProject: (copyVideos: boolean) => ipcRenderer.invoke("finish-shared-project", copyVideos),
  discardSharedProject: () => ipcRenderer.invoke("discard-shared-project"),
  cancelSharedImport: () => ipcRenderer.invoke("cancel-shared-import"),
  applySharedReview: (selections, copyVideos) => ipcRenderer.invoke("apply-shared-review", selections, copyVideos),
  onImportProgress: callback => {
    ipcRenderer.on("import-progress", (_event, data) => callback(data));
  },

  // YouTube operations
  downloadYoutubeVideo: (url: string) =>
    ipcRenderer.invoke("download-youtube-video", url),
  cancelYoutubeDownload: () => ipcRenderer.invoke("cancel-youtube-download"),
  onYoutubeDownloadProgress: (callback: (data: { percent: number; status: string }) => void) => {
    ipcRenderer.on("youtube-download-progress", (_event, data) => callback(data));
  },

  // Event listeners
  onClipProgress: callback => {
    ipcRenderer.on("clip-progress", (_event, data) => callback(data));
  },
  onClipCreated: callback => {
    ipcRenderer.on("clip-created", (_event, clip) => callback(clip));
  },
  onKeyBindingsChanged: callback => {
    ipcRenderer.on("keyBindingsChanged", (_event, bindings) =>
      callback(bindings)
    );
  },
  onClipProcessId: (callback: (data: { processId: string }) => void) => {
    ipcRenderer.on("clip-process-id", (_event, data) => callback(data));
  },
  removeAllListeners: channel => {
    ipcRenderer.removeAllListeners(channel);
  },
  resetDatabase: () => ipcRenderer.invoke("reset-database"),

  // Settings operations
  getKeyBindings: () => ipcRenderer.invoke("getKeyBindings"),
  setKeyBinding: params => ipcRenderer.invoke("setKeyBinding", params),

  // Feedback
  onOpenFeedback: (callback: () => void) => {
    ipcRenderer.on("open-feedback", () => callback());
  },

  // Update operations
  onUpdateDownloaded: (callback: (info: any) => void) => {
    ipcRenderer.on("update-downloaded", (_event, info) => callback(info));
  },
  onUpdateError: (callback: (err: { message: string }) => void) => {
    ipcRenderer.on("update-error", (_event, err) => callback(err));
  },
};

contextBridge.exposeInMainWorld("electronAPI", electronAPI);

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
