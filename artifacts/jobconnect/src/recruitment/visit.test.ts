import assert from "node:assert/strict";
import test from "node:test";
import { sourceOf, tagsOf } from "./visit.ts";

test("the source of a visit comes from the link first, then from the referring site", () => {
  assert.equal(sourceOf("?utm_source=facebook&utm_content=page", "https://google.com/", "c-co.vn"), "facebook");
  assert.equal(sourceOf("?utm_source=ban-tin-email", "", "c-co.vn"), "email");
  assert.equal(sourceOf("?utm_source=poster", "", "c-co.vn"), "other");
  assert.equal(sourceOf("", "https://www.google.com.vn/", "c-co.vn"), "google");
  assert.equal(sourceOf("", "https://l.facebook.com/x", "c-co.vn"), "facebook");
  assert.equal(sourceOf("", "https://bao.example/", "c-co.vn"), "other");
  assert.equal(sourceOf("", "https://c-co.vn/viec-lam", "c-co.vn"), "website");
  assert.equal(sourceOf("", "", "c-co.vn"), "website");
});

test("medium and campaign are read from the link, in small letters", () => {
  assert.deepEqual(tagsOf("?utm_source=facebook&utm_medium=CPC&utm_campaign= Tuyen-Dung-T12 "), { medium: "cpc", campaign: "tuyen-dung-t12" });
  assert.deepEqual(tagsOf(""), { medium: "", campaign: "" });
});
