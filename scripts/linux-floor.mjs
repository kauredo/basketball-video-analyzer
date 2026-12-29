import { execFileSync } from "node:child_process";
import { closeSync, openSync, readdirSync, readSync } from "node:fs";
import { join } from "node:path";

// What Ubuntu 20.04 has, the oldest Linux the README and the website promise.
const FLOOR = { GLIBC: "2.31", GLIBCXX: "3.4.28" };

const isNewer = (version, floor) => version.localeCompare(floor, "en", { numeric: true }) > 0;

/**
 * The glibc and libstdc++ versions in `objdump -p` output that Ubuntu 20.04 lacks.
 * GLIBC_ABI_DT_RELR names a relocation format instead of a version; glibc 2.36 added it.
 */
export const aboveFloor = objdump =>
  [...new Set(objdump.match(/\bGLIBC(?:XX)?_(?:\d[\d.]*|ABI_DT_RELR)/g))].filter(symbol => {
    if (symbol === "GLIBC_ABI_DT_RELR") return true;
    const [library, version] = symbol.split("_");
    return isNewer(version, FLOOR[library]);
  });

const isElf = file => {
  const magic = Buffer.alloc(4);
  const fd = openSync(file, "r");
  try {
    readSync(fd, magic, 0, 4, 0);
  } finally {
    closeSync(fd);
  }
  return magic.toString("latin1") === "\x7fELF";
};

/** One line per binary under `dir` that Ubuntu 20.04 can't load. */
export const binariesAboveFloor = dir => {
  const binaries = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name))
    .filter(isElf);
  if (binaries.length === 0) throw new Error(`No Linux binaries in ${dir}`);
  return binaries.flatMap(file => {
    const versions = aboveFloor(execFileSync("objdump", ["-p", file], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
    return versions.length > 0 ? [`${file} needs ${versions.join(", ")}`] : [];
  });
};
