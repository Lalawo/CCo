import type { WebsiteTestimonial } from "@workspace/api-client-react";

export function canApproveTestimonial(testimonial: WebsiteTestimonial): boolean {
  return Boolean(
    testimonial.quote.trim()
    && testimonial.name.trim()
    && testimonial.source?.trim()
    && testimonial.consentConfirmed === true,
  );
}

export function applyTestimonialEdit(
  current: WebsiteTestimonial,
  patch: Partial<WebsiteTestimonial>,
): WebsiteTestimonial {
  const changedPublicContent = (["quote", "name", "role"] as const)
    .some((field) => patch[field] !== undefined && patch[field] !== current[field]);
  const next = { ...current, ...patch };
  if (changedPublicContent) {
    next.source = "";
    next.consentConfirmed = false;
    if (next.status === "approved") next.status = "draft";
  }
  return next;
}
