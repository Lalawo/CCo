import type { ErrorRequestHandler, RequestHandler } from "express";
import { z } from "zod/v4";

/** Error with an HTTP status and a Vietnamese, user-facing message. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function parse<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue?.path.length ? `${issue.path.join(".")}: ` : "";
    throw new HttpError(400, `Dữ liệu không hợp lệ (${where}${issue?.message ?? "sai định dạng"}).`);
  }
  return result.data;
}

export const uuidParam = z.object({ publicId: z.uuid() });
export const idParam = z.object({ id: z.coerce.number().int().positive() });

export const recruitmentErrorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  // Unique-violation from a race (double click on "Ứng tuyển", duplicate slug…).
  const code = (err as { code?: string; cause?: { code?: string } })?.code
    ?? (err as { cause?: { code?: string } })?.cause?.code;
  if (code === "23505") {
    res.status(409).json({ error: "Dữ liệu đã tồn tại." });
    return;
  }
  req.log?.error({ err }, "recruitment api error");
  if (process.env.RECRUITMENT_DEBUG) console.error(err);
  res.status(500).json({ error: "Hệ thống đang gặp sự cố, vui lòng thử lại sau." });
};

/**
 * Fixed-window limiter kept in process memory. Good enough for one instance;
 * with several API instances move the counter to Redis (same interface).
 */
export function rateLimit(options: { windowMs: number; max: number; key: (req: Parameters<RequestHandler>[0], res: Parameters<RequestHandler>[1]) => string }): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();
  let lastSweep = Date.now();
  return (req, res, next) => {
    const now = Date.now();
    if (now - lastSweep > options.windowMs) {
      for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      lastSweep = now;
    }
    const key = options.key(req, res);
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }
    entry.count += 1;
    if (entry.count > options.max) {
      res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
      res.status(429).json({ error: "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút." });
      return;
    }
    next();
  };
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Strip tags so user text can never be rendered as HTML by any client. */
export function plainText(input: string): string {
  return input.replace(/<[^>]*>/g, "").replace(/\u0000/g, "").trim();
}
