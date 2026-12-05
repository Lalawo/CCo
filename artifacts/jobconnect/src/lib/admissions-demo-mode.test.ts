import assert from "node:assert/strict";
import test from "node:test";
import { getAdmissionsDemoMode, setAdmissionsDemoMode } from "./admissions-demo-mode.ts";
import { ADMISSIONS_DEMO_PATHS, isAdmissionsDemoPath } from "../pages/admissions-demo/paths.ts";
import { admissionsDemoUniversities } from "../data/admissions-demo.ts";

test("all twelve admissions menu destinations and fifty demo detail IDs are supported without capturing real school IDs", () => {
  assert.ok(ADMISSIONS_DEMO_PATHS.length >= 12);
  for (const path of ADMISSIONS_DEMO_PATHS) {
    assert.equal(isAdmissionsDemoPath(path), true);
    assert.equal(isAdmissionsDemoPath(`${path}/?q=demo`), true);
  }
  for (const { id } of admissionsDemoUniversities) {
    for (const prefix of ["truong-hoc", "tuyen-sinh", "tin-tuyen-sinh"]) {
      assert.equal(isAdmissionsDemoPath(`/${prefix}/${id}`), true);
    }
  }
  for (const path of ["/", "/truong-hoc/14", "/tuyen-sinh/14", "/so-sanh/diem-chuan?ids=1,2", "/school-admin/admission-news", "/super-admin/admissions-discovery", "/api/discovery-content"]) {
    assert.equal(isAdmissionsDemoPath(path), false);
  }
});

test("explicit server selection persists; selecting demo never writes any admissions data", () => {
  const storage = new Map<string, string>();
  const originalWindow = globalThis.window;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } },
  });
  try {
    assert.equal(getAdmissionsDemoMode(), true);
    setAdmissionsDemoMode(false);
    assert.equal(getAdmissionsDemoMode(), false);
    assert.deepEqual([...storage], [["careerconnect:admissions-demo-mode:v1", "server"]]);
    setAdmissionsDemoMode(true);
    assert.equal(getAdmissionsDemoMode(), true);
    assert.deepEqual([...storage], [["careerconnect:admissions-demo-mode:v1", "demo"]]);
  } finally {
    Object.defineProperty(globalThis, "window", { configurable: true, value: originalWindow });
  }
});