type AnalyticsData = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: {
      track: (eventName: string, data?: AnalyticsData) => void;
    };
  }
}

export function trackEvent(eventName: string, data?: AnalyticsData): void {
  if (typeof window === "undefined") return;

  try {
    window.umami?.track(eventName, data);
  } catch {
    // Analytics must never interrupt the user flow.
  }
}

export function isSignUpCompletion(search: string): boolean {
  return new URLSearchParams(search).get("flow") === "signup";
}

export function hasEmployerReviewOutcome(
  previousStatus: string,
  nextStatus: string,
): nextStatus is "active" | "inactive" {
  return previousStatus === "pending" && (nextStatus === "active" || nextStatus === "inactive");
}

export function trackEmployerRegistrationSubmitted(): void {
  trackEvent("employer_registration_submitted", {
    status: "submitted",
    role: "employer",
  });
}

export function trackEmployerRegistrationReviewed(
  status: "active" | "inactive",
): void {
  trackEvent("employer_registration_reviewed", {
    status,
    role: "employer",
  });
}
