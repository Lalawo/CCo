import assert from "node:assert/strict";
import test from "node:test";
import { getAdmissionsDemoMode, loadAdmissionsAvailability, setAdmissionsDefaultFromAvailability, setAdmissionsDemoMode } from "./admissions-demo-mode.ts";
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

test("without a stored choice the default follows published data; an explicit choice wins", async () => {
  const storage = new Map<string, string>();
  const originalWindow = globalThis.window;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { localStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => storage.set(key, value) } },
  });
  try {
    setAdmissionsDefaultFromAvailability(false);
    assert.equal(getAdmissionsDemoMode(), true, "an empty platform falls back to the demo");
    const fetcher = (async () => new Response(JSON.stringify({ hasPublishedData: true }), { status: 200 })) as typeof fetch;
    await loadAdmissionsAvailability(fetcher);
    assert.equal(getAdmissionsDemoMode(), false, "published data makes real data the default");
    storage.set("careerconnect:admissions-demo-mode:v1", "demo");
    assert.equal(getAdmissionsDemoMode(), true, "an explicit demo choice still wins");
  } finally {
    setAdmissionsDefaultFromAvailability(false);
    Object.defineProperty(globalThis, "window", { configurable: true, value: originalWindow });
  }
});

test("real schools make the school list real by default, while the other admissions pages keep the demo fallback", () => {
  const originalWindow = globalThis.window;
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: { getItem: () => null } } });
  try {
    setAdmissionsDefaultFromAvailability(false, true);
    assert.equal(getAdmissionsDemoMode("/truong-hoc"), false);
    assert.equal(getAdmissionsDemoMode("/truong-hoc/?q=BKA"), false);
    for (const path of ["/diem-chuan", "/tuyen-sinh", "/truong-hoc/demo-001"]) assert.equal(getAdmissionsDemoMode(path), true);
    setAdmissionsDefaultFromAvailability(false, false);
    assert.equal(getAdmissionsDemoMode("/truong-hoc"), true, "no schools yet falls back to the demo");
  } finally {
    setAdmissionsDefaultFromAvailability(false);
    Object.defineProperty(globalThis, "window", { configurable: true, value: originalWindow });
  }
});
