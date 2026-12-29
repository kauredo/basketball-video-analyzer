/**
 * Whether auto-update can run. The updater installs whatever is newest without
 * looking at the macOS version, and the app needs macOS 13 from Electron 44 on,
 * so an older Mac would update into an app that does not open.
 * `release` is os.release(): macOS 13 is Darwin 22.
 */
export const updateSupport = (platform: string, release: string): "yes" | "old-macos" | "no" => {
  if (platform === "win32") return "yes";
  if (platform !== "darwin") return "no";
  return parseInt(release, 10) < 22 ? "old-macos" : "yes";
};
