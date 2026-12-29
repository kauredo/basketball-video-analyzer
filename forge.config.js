const fs = require("fs");
const path = require("path");
const { FusesPlugin } = require("@electron-forge/plugin-fuses");
const { FuseV1Options, FuseVersion } = require("@electron/fuses");

const signMac = !!(
  process.env.APPLE_API_KEY_PATH &&
  process.env.APPLE_API_KEY_ID &&
  process.env.APPLE_API_ISSUER
);

const osxSignConfig = signMac
  ? {
      optionsForFile: filePath =>
        filePath.includes("Helper")
          ? { hardenedRuntime: true }
          : {
              entitlements: path.join(
                __dirname,
                "build",
                "entitlements.mac.plist"
              ),
              hardenedRuntime: true,
            },
    }
  : false;

const osxNotarizeConfig = signMac && process.env.SKIP_NOTARIZE !== "1"
  ? {
      tool: "notarytool",
      appleApiKey: process.env.APPLE_API_KEY_PATH,
      appleApiKeyId: process.env.APPLE_API_KEY_ID,
      appleApiIssuer: process.env.APPLE_API_ISSUER,
    }
  : false;

// better-sqlite3 brings a binary for eight platforms and prefers one compiled
// here, which CI does for older Linux. Only the one the app loads is packaged.
// shortcut: matches this machine's arch, move to packageAfterCopy to cross-build.
const compiledSqlite = fs.existsSync(
  path.join(__dirname, "node_modules/better-sqlite3/build/Release/better_sqlite3.node")
);
const unusedSqlite = compiledSqlite
  ? /\/better-sqlite3\/prebuilds\//
  : new RegExp(`/better-sqlite3/prebuilds/(?!${process.platform}-${process.arch}\\.node$)`);

module.exports = {
  packagerConfig: {
    ignore: [unusedSqlite],
    asar: {
      unpack:
        "**/node_modules/{fluent-ffmpeg,better-sqlite3,lzma-native,youtube-dl-exec}/**/*",
    },
    // Copied into the app's resources folder. The prePackage hook writes the
    // notices file for the platform being packaged.
    extraResource: [
      "LICENSE",
      "out/notices/THIRD-PARTY-NOTICES.txt",
      path.join("out", "ffmpeg", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg"),
    ],
    name: "BasketballVideoAnalyzer",
    executableName: "basketball-video-analyzer",
    appBundleId: "com.kauredo.basketballvideoanalyzer",
    icon: "./assets/icon",
    osxSign: osxSignConfig,
    osxNotarize: osxNotarizeConfig,
    // Windows-specific options
    win32metadata: {
      CompanyName: "Basketball Video Analyzer Team",
      FileDescription: "Basketball Video Analyzer",
      OriginalFilename: "basketball-video-analyzer.exe",
      ProductName: "Basketball Video Analyzer",
      InternalName: "basketball-video-analyzer",
    },
  },
  // A rebuild would delete the binary CI compiled for older Linux. better-sqlite3
  // is the only native module, and its binaries work in any Electron.
  rebuildConfig: { onlyModules: [] },
  makers: [
    process.platform === "win32" && {
      name: "@electron-forge/maker-squirrel",
      config: {
        name: "BasketballVideoAnalyzer",
        title: "Basketball Video Analyzer",
      },
    },
    process.platform === "darwin" && {
      name: "@electron-forge/maker-dmg",
      config: {
        format: "ULFO",
        // The Apple Silicon DMG keeps its old name, which the website and
        // older links expect; the Intel one says what it is.
        name:
          process.arch === "x64"
            ? "BasketballVideoAnalyzer-x64"
            : "BasketballVideoAnalyzer",
      },
    },
    process.platform === "darwin" && {
      name: "@electron-forge/maker-zip",
      platforms: ["darwin"],
    },
    process.platform === "linux" && {
      name: "@electron-forge/maker-deb",
      config: {
        options: {
          maintainer: "Basketball Video Analyzer Team",
          homepage: "https://github.com/kauredo/basketball-video-analyzer",
          description:
            "Basketball Video Analyzer - Desktop app for cutting and categorizing basketball video clips",
          categories: ["Video", "AudioVideo"],
        },
      },
    },
    process.platform === "linux" && {
      name: "@electron-forge/maker-rpm",
      config: {
        options: {
          maintainer: "Basketball Video Analyzer Team",
          homepage: "https://github.com/kauredo/basketball-video-analyzer",
          description:
            "Basketball Video Analyzer - Desktop app for cutting and categorizing basketball video clips",
          categories: ["Video", "AudioVideo"],
        },
      },
    },
  ].filter(Boolean),
  plugins: [
    {
      name: "@electron-forge/plugin-auto-unpack-natives",
      config: {},
    },
    // Fuses are used to enable/disable various Electron functionality
    // at package time, before code signing the application
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
  hooks: {
    prePackage: async (_, platform, arch) => {
      if (platform !== process.platform || arch !== process.arch) {
        throw new Error("Package on a native runner for the target platform and architecture so FFmpeg matches.");
      }
      const { writeNotices } = await import("./scripts/third-party-notices.mjs");
      writeNotices();
    },
  },
};
