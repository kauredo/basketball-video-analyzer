import fs from "fs";
import path from "path";

export type DialogKind = "video" | "project" | "export" | "share";

/**
 * The folder each open dialog was last used in, kept across launches. From
 * version 43 Electron opens every dialog in Downloads unless it is told where.
 */
export const createDialogFolders = (listFile: string) => {
  const read = (): Partial<Record<DialogKind, unknown>> => {
    try {
      return JSON.parse(fs.readFileSync(listFile, "utf8")) ?? {};
    } catch {
      return {};
    }
  };
  return {
    /** Undefined when nothing is remembered or the folder is gone, such as an unplugged drive. */
    get(kind: DialogKind): string | undefined {
      const folder = read()[kind];
      return typeof folder === "string" && fs.existsSync(folder) ? folder : undefined;
    },
    remember(kind: DialogKind, folder: string): void {
      try {
        fs.writeFileSync(listFile, JSON.stringify({ ...read(), [kind]: path.resolve(folder) }));
      } catch (error) {
        console.warn("Couldn't remember the dialog's folder:", error);
      }
    },
  };
};
