import type { OpenSharedResult, ReviewSelections } from "../shared/shareReview";
import type { FieldBoxes, ScoreboardCrop, ScoreboardData, ScoreboardLayout, StoredSample } from "../shared/scoreboardLayout";

export interface Category {
  id?: number;
  name: string;
  color: string;
  description?: string;
  uid?: string;
  created_at?: string;
  updated_at?: string;
  parent_id?: number;
  children?: Category[];
}

export interface Player {
  id: number;
  name: string;
  number?: string | null;
  project_id?: number;
  uid?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Annotation {
  id: number;
  project_id: number;
  video_path: string;
  timestamp: number;
  data: string; // JSON-encoded shape list
  display_seconds?: number | null; // null = use the global replay setting
  pause_playback?: boolean;
  uid?: string;
  created_at?: string;
  updated_at?: string;
}

export type AnnotationTiming = Pick<
  Annotation,
  "display_seconds" | "pause_playback"
>;

/** Review state a coach sets after watching the cut back. */
// A saved drawing rendered for burning into an exported clip.
export interface ClipDrawingImage {
  image: string; // native-resolution transparent PNG data URL
  timestamp: number; // source video seconds
  seconds: number;
  pause: boolean;
}

// What a new clip is cut with: the drawing images and the key naming them.
export interface ClipDrawings {
  drawings: ClipDrawingImage[];
  drawingsKey: string;
}

export type ClipStatus = "keep" | "cut" | "review";

export interface Clip {
  id: number;
  project_id?: number;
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
  court_x?: number | null; // normalized 0-1, baseline at top; null = no location
  court_y?: number | null;
  notes?: string;
  /** null or absent means no status has been set. */
  status?: ClipStatus | null;
  drawings_key?: string | null;
  overlay_path?: string | null;
  uid: string;
  created_at: string;
  updated_at: string;
}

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
    processId: string,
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
    drawings?: ClipDrawingImage[];
    drawingsKey?: string;
  }) => Promise<any>;
  rerenderClipDrawings: (params: {
    clipId: number;
    drawings: ClipDrawingImage[];
    drawingsKey: string;
  }) => Promise<Clip>;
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

  // Category operations
  getCategories: () => Promise<Category[]>;
  getCategoriesHierarchical: () => Promise<Category[]>;
  createCategory: (
    category: Omit<Category, "id" | "created_at">,
  ) => Promise<Category>;
  updateCategory: (id: number, updates: Partial<Category>) => Promise<boolean>;
  deleteCategory: (id: number) => Promise<boolean>;
  savePreset: (presetName: string, categories: Category[]) => Promise<boolean>;
  loadPreset: (presetName: string) => Promise<Category[]>;
  getPresets: () => Promise<string[]>;

  // Player operations
  getPlayers: (projectId: number) => Promise<Player[]>;
  createPlayer: (player: Omit<Player, "id" | "created_at">) => Promise<Player>;
  updatePlayer: (id: number, updates: Partial<Player>) => Promise<boolean>;
  deletePlayer: (id: number) => Promise<boolean>;

  // Annotation operations (saved telestration drawings)
  getAnnotations: (
    projectId: number,
    videoPath: string
  ) => Promise<Annotation[]>;
  createAnnotation: (annotation: {
    project_id: number;
    video_path: string;
    timestamp: number;
    data: string;
  } & AnnotationTiming) => Promise<Annotation>;
  updateAnnotationTiming: (
    id: number,
    updates: AnnotationTiming
  ) => Promise<boolean>;
  deleteAnnotation: (id: number) => Promise<boolean>;

  // Export clips data
  exportClipsData: (projectId: number) => Promise<{ filePath: string; count: number } | null>;
  exportClipsXml: (projectId: number) => Promise<{ filePath: string; count: number } | null>;
  exportScoutingReport: (params: {
    projectId: number;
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

  /** Container, codecs and size of a project's video, for the feedback form. */
  getVideoFormat: (videoPath: string) => Promise<string | null>;

  // Video files for clips loaded from an old session
  cutClipFiles: (projectId: number) => Promise<{ cut: number; failed: number; error: string | null }>;
  cancelClipFiles: (projectId: number) => Promise<void>;
  onClipFilesProgress: (
    callback: (data: { projectId: number; progress: { current: number; total: number; percent: number } | null }) => void
  ) => void;

  // Playable copies of videos the player can't open
  convertProjectVideo: (videoPath: string) => Promise<string | null>;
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

  // Clip operations
  getClips: (videoPath?: string) => Promise<any[]>;
  updateClip: (id: number, updates: any) => Promise<boolean>;
  deleteClip: (id: number) => Promise<boolean>;

  // Event listeners
  onClipProgress: (callback: (data: any) => void) => void;
  onClipCreated: (callback: (clip: any) => void) => void;
  onClipProcessId: (callback: (data: { processId: string }) => void) => void;
  onKeyBindingsChanged: (
    callback: (bindings: { markInKey: string; markOutKey: string }) => void,
  ) => void;
  removeAllListeners: (channel: string) => void;
  resetDatabase: () => Promise<boolean>;

  // Settings operations
  getKeyBindings: () => Promise<{ markInKey: string; markOutKey: string }>;
  setKeyBinding: (
    key: "markInKey" | "markOutKey",
    value: string,
  ) => Promise<void>;

  // Feedback
  onOpenFeedback: (callback: () => void) => void;

  // Update operations
  onUpdateAvailable: (callback: (info: { version: string }) => void) => void;
  onUpdateDownloaded: (callback: (info: { version: string }) => void) => void;
  onUpdateError: (callback: (err: { message: string }) => void) => void;
  onDownloadProgress: (
    callback: (progress: {
      bytesPerSecond: number;
      percent: number;
      transferred: number;
      total: number;
    }) => void,
  ) => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

// JSON module declarations for i18n
declare module "*.json" {
  const value: any;
  export default value;
}
