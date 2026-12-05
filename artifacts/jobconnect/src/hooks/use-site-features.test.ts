import assert from "node:assert/strict";
import test from "node:test";
import { clearSiteFeaturePreview, hasSiteFeaturePreview, setSiteFeaturePreview } from "./use-site-features";

test("module preview overrides remain in this browser session and can be reset", () => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
    },
  });

  assert.equal(hasSiteFeaturePreview(), false);
  setSiteFeaturePreview("companyTourVisible", true);
  setSiteFeaturePreview("careerFairVisible", false);
  assert.equal(hasSiteFeaturePreview(), true);
  assert.equal(clearSiteFeaturePreview(), true);
  assert.equal(hasSiteFeaturePreview(), false);
  assert.equal(clearSiteFeaturePreview(), false);

  delete (globalThis as typeof globalThis & { sessionStorage?: Storage }).sessionStorage;
});
