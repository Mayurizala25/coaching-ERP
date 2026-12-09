import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { test } from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("./admin-data.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const moduleDirectory = mkdtempSync(path.join(tmpdir(), "admin-inquiry-seed-test-"));
const modulePath = path.join(moduleDirectory, "admin-data.cjs");
writeFileSync(modulePath, compiled);
const courseOptionsSource = readFileSync(
  new URL("./course-options.ts", import.meta.url),
  "utf8",
);
const courseOptionsCompiled = ts.transpileModule(courseOptionsSource, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
writeFileSync(
  path.join(moduleDirectory, "course-options.js"),
  courseOptionsCompiled,
);
const { ADMIN_DATA_STORAGE_KEY, createAdminDataService } = await import(
  pathToFileURL(modulePath).href,
);

const trainingSeedVersionKey = `${ADMIN_DATA_STORAGE_KEY}:training-seed-version`;
const demoInquiryPrefix = "55555555-5555-4555-8555-55555555556";

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

function listCourseDemoInquiries(service) {
  return service.inquiries
    .list()
    .filter(({ id }) => id.startsWith(demoInquiryPrefix));
}

test("admin enquiry demo records seed once with academic details", () => {
  const storage = createMemoryStorage();
  const service = createAdminDataService(storage);
  const inquiries = listCourseDemoInquiries(service);

  assert.equal(inquiries.length, 5);
  assert.deepEqual(
    inquiries.map(({ courseInterest }) => courseInterest),
    [
      "Mathematics",
      "AI Automation",
      "Python Programming",
      "Graphic Design",
      "Full-Stack Web Development",
    ],
  );
  assert.ok(inquiries.every(({ grade, school, studentId }) =>
    Boolean(grade && school) && studentId === null,
  ));
  assert.equal(listCourseDemoInquiries(createAdminDataService(storage)).length, 5);
});

test("admin enquiry demo records upgrade existing local data without duplicates", () => {
  const storage = createMemoryStorage();
  createAdminDataService(storage);
  const envelope = JSON.parse(storage.getItem(ADMIN_DATA_STORAGE_KEY));
  envelope.data.inquiries = envelope.data.inquiries.filter(
    ({ id }) => !id.startsWith(demoInquiryPrefix),
  );
  storage.setItem(ADMIN_DATA_STORAGE_KEY, JSON.stringify(envelope));
  storage.setItem(trainingSeedVersionKey, "1");

  assert.equal(
    listCourseDemoInquiries(createAdminDataService(storage)).length,
    5,
  );
  assert.equal(
    listCourseDemoInquiries(createAdminDataService(storage)).length,
    5,
  );
});
