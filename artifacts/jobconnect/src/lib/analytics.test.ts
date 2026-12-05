import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hasEmployerReviewOutcome,
  isSignUpCompletion,
  trackEmployerRegistrationReviewed,
  trackEmployerRegistrationSubmitted,
  trackEvent,
} from "./analytics.ts";

function withWindow(value: unknown, callback: () => void): void {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value,
  });

  try {
    callback();
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else Reflect.deleteProperty(globalThis, "window");
  }
}

test("analytics is a safe no-op when Umami is unavailable", () => {
  withWindow({}, () => {
    assert.doesNotThrow(() => trackEvent("example"));
  });
});

test("analytics errors never escape into the user flow", () => {
  withWindow(
    {
      umami: {
        track() {
          throw new Error("tracker unavailable");
        },
      },
    },
    () => assert.doesNotThrow(() => trackEvent("example")),
  );
});

test("employer events send only role and status", () => {
  const events: Array<[string, Record<string, string | number | boolean>]> = [];
  withWindow(
    {
      umami: {
        track(eventName: string, data?: Record<string, string | number | boolean>) {
          events.push([eventName, data ?? {}]);
        },
      },
    },
    () => {
      trackEmployerRegistrationSubmitted();
      trackEmployerRegistrationReviewed("active");
    },
  );

  assert.deepEqual(events, [
    [
      "employer_registration_submitted",
      { status: "submitted", role: "employer" },
    ],
    [
      "employer_registration_reviewed",
      { status: "active", role: "employer" },
    ],
  ]);
});

test("registration tracking only recognizes signup completion", () => {
  assert.equal(isSignUpCompletion("?flow=signup"), true);
  assert.equal(isSignUpCompletion(""), false);
  assert.equal(isSignUpCompletion("?flow=signin"), false);
});

test("review tracking only recognizes a pending company decision", () => {
  assert.equal(hasEmployerReviewOutcome("pending", "active"), true);
  assert.equal(hasEmployerReviewOutcome("pending", "inactive"), true);
  assert.equal(hasEmployerReviewOutcome("pending", "pending"), false);
  assert.equal(hasEmployerReviewOutcome("active", "inactive"), false);
});
