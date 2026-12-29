export interface ClipFilesRun {
  cancelled: boolean;
  /** The cut in progress, so a cancel can stop it. */
  processId: string | null;
}

/**
 * Cuts the clips that have no video file, one at a time. `save` answers false
 * when the clip changed during its cut, and that file is thrown away.
 */
export const cutWaitingClips = async <Clip extends { output_path: string }, Files>(
  ids: number[],
  run: ClipFilesRun,
  steps: {
    getClip: (id: number) => Clip | undefined;
    cut: (clip: Clip, index: number) => Promise<Files>;
    save: (clip: Clip, files: Files) => boolean;
    remove: (files: Files) => void;
  }
): Promise<{ cut: number; failed: number; error: string | null }> => {
  let cut = 0;
  let failed = 0;
  let error: string | null = null;
  for (const [index, id] of ids.entries()) {
    if (run.cancelled) break;
    // Deleted, or given a file by a merge, since the run started.
    const clip = steps.getClip(id);
    if (!clip || clip.output_path) continue;
    try {
      const files = await steps.cut(clip, index);
      if (steps.save(clip, files)) cut++;
      else steps.remove(files);
    } catch (cutError) {
      if (run.cancelled) break;
      console.error(`Could not cut the file for clip ${id}:`, cutError);
      failed++;
      error ??= (cutError as Error).message;
    }
  }
  return { cut, failed, error };
};
