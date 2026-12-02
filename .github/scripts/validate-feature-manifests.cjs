const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const featuresDir = path.join(root, ".github", "features");
const manifestsDir = path.join(root, ".github", "manifests");
let failed = false;

function readJson(relativePath) {
  const absolutePath = path.join(root, relativePath);
  try {
    return JSON.parse(fs.readFileSync(absolutePath, "utf8"));
  } catch (error) {
    console.error(`ERROR: invalid JSON: ${relativePath}: ${error.message}`);
    failed = true;
    return null;
  }
}

function exists(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

const registry = readJson(".github/manifests/feature-registry.json");
if (registry) {
  if (!Array.isArray(registry.features) || new Set(registry.features).size !== registry.features.length) {
    console.error("ERROR: feature-registry.json must contain a unique features array");
    failed = true;
  } else {
    for (const feature of registry.features) {
      if (!fs.existsSync(path.join(featuresDir, feature))) {
        console.error(`ERROR: registered feature directory missing: ${feature}`);
        failed = true;
      }
    }
  }
}

for (const manifestName of ["frontend-source-manifest.json", "backend-source-manifest.json"]) {
  const manifest = readJson(path.join(".github", "manifests", manifestName).replaceAll(path.sep, "/"));
  if (!manifest) continue;
  for (const [feature, paths] of Object.entries(manifest)) {
    if (!registry || !registry.features.includes(feature)) {
      console.error(`ERROR: ${manifestName} contains unregistered feature: ${feature}`);
      failed = true;
    }
    if (!Array.isArray(paths) || paths.length === 0) {
      console.error(`ERROR: ${manifestName} has no source paths for ${feature}`);
      failed = true;
      continue;
    }
    for (const sourcePath of paths) {
      if (!exists(sourcePath)) {
        console.error(`ERROR: ${manifestName} references missing path: ${sourcePath}`);
        failed = true;
      }
    }
  }
}

for (const featureDir of fs.readdirSync(featuresDir, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
  for (const side of ["frontend", "backend"]) {
    const manifestPath = path.join(featuresDir, featureDir.name, side, "test-manifest.json");
    if (!fs.existsSync(manifestPath)) continue;
    const relativeManifest = path.relative(root, manifestPath).replaceAll(path.sep, "/");
    const manifest = readJson(relativeManifest);
    if (!manifest) continue;
    if (manifest.feature !== featureDir.name) {
      console.error(`ERROR: ${relativeManifest} feature mismatch: ${manifest.feature}`);
      failed = true;
    }
    if (!Array.isArray(manifest.testPaths) || manifest.testPaths.length === 0) {
      console.error(`ERROR: ${relativeManifest} must declare a non-empty testPaths array`);
      failed = true;
      continue;
    }
    for (const testPath of manifest.testPaths) {
      if (typeof testPath !== "string" || testPath.trim().length === 0) {
        console.error(`ERROR: ${relativeManifest} contains an invalid test path`);
        failed = true;
      } else if (!exists(testPath)) {
        console.error(`ERROR: ${relativeManifest} references missing test path: ${testPath}`);
        failed = true;
      }
    }
  }

  const frontendTestList = path.join(featuresDir, featureDir.name, "frontend", "test-files.txt");
  if (fs.existsSync(frontendTestList)) {
    const relativeList = path.relative(root, frontendTestList).replaceAll(path.sep, "/");
    const testPaths = fs
      .readFileSync(frontendTestList, "utf8")
      .split(/\r?\n/)
      .map((testPath) => testPath.trim())
      .filter((testPath) => testPath.length > 0 && !testPath.startsWith("#"));
    if (testPaths.length === 0) {
      console.error(`ERROR: ${relativeList} must declare at least one test path`);
      failed = true;
    }
    for (const testPath of testPaths) {
      if (!testPath.startsWith("frontend/") || !exists(testPath)) {
        console.error(`ERROR: ${relativeList} references invalid or missing test path: ${testPath}`);
        failed = true;
      }
    }

    const frontendManifestPath = path.join(
      featuresDir,
      featureDir.name,
      "frontend",
      "test-manifest.json",
    );
    if (fs.existsSync(frontendManifestPath)) {
      const manifest = readJson(
        path.relative(root, frontendManifestPath).replaceAll(path.sep, "/"),
      );
      if (manifest && Array.isArray(manifest.testPaths)) {
        const listed = [...testPaths].sort();
        const declared = [...manifest.testPaths].sort();
        if (JSON.stringify(listed) !== JSON.stringify(declared)) {
          console.error(`ERROR: ${relativeList} does not match test-manifest.json testPaths`);
          failed = true;
        }
      }
    }
  }
}

if (failed) process.exit(1);
console.log("Feature manifest validation passed.");
