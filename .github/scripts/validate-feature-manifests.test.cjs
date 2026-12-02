const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

test("manifest validator rejects missing, empty, and invalid test paths", () => {
  const repositoryRoot = path.resolve(__dirname, "..", "..");
  const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "lexiskids-manifest-test-"));
  const fixtureRoot = path.join(temporaryRoot, "repository");

  try {
    fs.cpSync(repositoryRoot, fixtureRoot, {
      recursive: true,
      filter: (source) => {
        const relative = path.relative(repositoryRoot, source);
        if (!relative) return true;
        return !relative
          .split(path.sep)
          .some((segment) => [".git", "node_modules", ".output", "target"].includes(segment));
      },
    });

    const manifestPath = path.join(
      fixtureRoot,
      ".github",
      "features",
      "admissions-enquiries",
      "frontend",
      "test-manifest.json",
    );
    const originalManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    const validatorPath = path.join(
      fixtureRoot,
      ".github",
      "scripts",
      "validate-feature-manifests.cjs",
    );
    const invalidCases = [
      (manifest) => {
        delete manifest.testPaths;
        return "missing testPaths";
      },
      (manifest) => {
        manifest.testPaths = [];
        return "empty testPaths";
      },
      (manifest) => {
        manifest.testPaths = [""];
        return "empty test path";
      },
      (manifest) => {
        manifest.testPaths = ["frontend/src/test/does-not-exist.test.ts"];
        return "missing test file";
      },
    ];

    for (const makeInvalid of invalidCases) {
      const manifest = JSON.parse(JSON.stringify(originalManifest));
      const scenario = makeInvalid(manifest);
      fs.writeFileSync(manifestPath, JSON.stringify(manifest));

      const result = spawnSync(process.execPath, [validatorPath], {
        cwd: fixtureRoot,
        encoding: "utf8",
      });

      assert.notEqual(result.status, 0, `validator accepted ${scenario}`);
      assert.match(`${result.stdout}\n${result.stderr}`, /test(?:Paths| file| path)/i);
    }

    fs.writeFileSync(manifestPath, JSON.stringify(originalManifest));
    const testListPath = path.join(
      fixtureRoot,
      ".github",
      "features",
      "admissions-enquiries",
      "frontend",
      "test-files.txt",
    );
    const originalTestList = fs.readFileSync(testListPath, "utf8");
    const invalidLists = [
      "",
      `${originalTestList}\nfrontend/src/test/does-not-exist.test.ts`,
      "frontend/src/test/communication.test.tsx\n",
    ];
    for (const invalidList of invalidLists) {
      fs.writeFileSync(testListPath, invalidList);

      const result = spawnSync(process.execPath, [validatorPath], {
        cwd: fixtureRoot,
        encoding: "utf8",
      });

      assert.notEqual(result.status, 0, "validator accepted invalid runtime test mapping");
      assert.match(`${result.stdout}\n${result.stderr}`, /test(?:Paths| file| path)/i);
    }
  } finally {
    fs.rmSync(temporaryRoot, { recursive: true, force: true });
  }
});
