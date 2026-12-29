/** The renderer is not trusted with paths, so a path no project uses answers false even when it exists. */
export const answerPathsExist = (
  paths: unknown, knownPaths: Set<string>, exists: (path: string) => boolean,
): Record<string, boolean> =>
  Object.fromEntries(
    (Array.isArray(paths) ? paths : [])
      .filter((entry): entry is string => typeof entry === "string")
      .map(entry => [entry, knownPaths.has(entry) && exists(entry)]),
  );
