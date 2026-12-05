import assert from "node:assert/strict";
import test from "node:test";
import {
  createAdmissionNewsSourceVerifierForTests,
} from "./admission-news-source-verification.ts";

const articleExcerpt = "For the 2025 admission cycle, the university will receive applications through its official portal. Applicants should carefully review the published eligibility requirements and submit every required document before the stated deadline.";
const page = (excerpt = articleExcerpt, extra = "") => `<!doctype html>
<html><head>
  <meta property="og:title" content="2025 Admission Announcement">
  <meta property="article:published_time" content="2025-03-15T08:00:00+07:00">
</head><body>
  <nav>${articleExcerpt}</nav>
  <article>
    <h1>2025 Admission Announcement</h1>
    <time itemprop="datePublished" datetime="2025-03-15"></time>
    <div itemprop="articleBody"><p>${excerpt}</p>${extra}</div>
  </article>
  <footer>${articleExcerpt}</footer>
</body></html>`;

const baseInput = {
  sourceUrl: "https://official.school.vn/admissions/2025",
  title: "2025 Admission Announcement",
  summary: "Applicants should carefully review the published eligibility requirements and submit every required document before the stated deadline.",
  body: articleExcerpt,
  year: 2025,
  submittedSourceDate: "2025-03-15",
  trustedHostnames: ["official.school.vn"],
};

function createVerifier({
  html = page(),
  resolved = [{ address: "93.184.216.34", family: 4 }],
  statusCode = 200,
  headers = { "content-type": "text/html; charset=utf-8" },
  body,
  requestError,
  hang = false,
  hangDns = false,
  timeoutMs = 5000,
  now = new Date("2025-03-20T12:00:00.000Z"),
  onRequest,
} = {}) {
  let requestCount = 0;
  const verifier = createAdmissionNewsSourceVerifierForTests({
    timeoutMs,
    now: () => now,
    resolveHost: async hostname => {
      assert.equal(hostname, "official.school.vn");
      if (hangDns) return new Promise(() => {});
      return resolved;
    },
    requestHtml: async (url, addresses, limits) => {
      requestCount++;
      onRequest?.(url, addresses, limits);
      if (hang) return new Promise(() => {});
      if (requestError) throw requestError;
      return {
        statusCode,
        headers,
        body: body ?? Buffer.from(html, "utf8"),
      };
    },
  });
  return { verifier, get requestCount() { return requestCount; } };
}

test("verifies complete normalized article text and keeps source/check dates distinct", async () => {
  let requestArgs;
  const { verifier } = createVerifier({
    onRequest: (...args) => { requestArgs = args; },
  });
  const result = await verifier(baseInput);
  assert.deepEqual(result, {
    outcome: "verified",
    reasonCodes: [],
    message: "Nguồn chính thức khớp chính xác với nội dung đã gửi.",
    checkedAt: "2025-03-20T12:00:00.000Z",
    sourceDate: "2025-03-15",
    evidence: articleExcerpt,
  });
  assert.equal(requestArgs[0].hostname, "official.school.vn");
  assert.deepEqual(requestArgs[1], [{ address: "93.184.216.34", family: 4 }]);
  assert.deepEqual(requestArgs[2], { timeoutMs: 5000, maxBytes: 1_000_000 });
});

test("requires exact title, body, summary, publication date, and explicit body year evidence", async () => {
  const cases = [
    [{ title: "Admission announcement" }, "source_title_mismatch"],
    [{ body: `${articleExcerpt} This changed assertion was not published.` }, "body_content_mismatch"],
    [{ summary: "The school promises every applicant admission." }, "summary_excerpt_not_found"],
    [{ submittedSourceDate: "2025-03-16" }, "source_date_mismatch"],
    [{ year: 2026 }, "year_not_supported"],
  ];
  for (const [override, expectedCode] of cases) {
    const { verifier } = createVerifier();
    const result = await verifier({ ...baseInput, ...override });
    assert.equal(result.outcome, "manual_required", expectedCode);
    assert.ok(result.reasonCodes.includes(expectedCode), `${expectedCode}: ${result.reasonCodes.join(",")}`);
    assert.equal("evidence" in result, false);
  }
});

test("does not verify selectively shortened or negation-removed article text", async () => {
  const sourceBody = "Applicants who have not completed the 2025 eligibility requirements will not be admitted. Applicants must submit all documents before the final deadline.";
  const shortenedBody = "Applicants who have completed the 2025 eligibility requirements will not be admitted. Applicants must submit all documents before the final deadline.";
  const fixture = createVerifier({
    html: page(sourceBody),
  });
  const result = await fixture.verifier({ ...baseInput, body: shortenedBody });
  assert.equal(result.outcome, "manual_required");
  assert.ok(result.reasonCodes.includes("body_content_mismatch"));
});

test("unapproved hosts and unsafe URL forms fail before fetching", async () => {
  const fixture = createVerifier();
  const { verifier } = fixture;
  const cases = [
    [{ trustedHostnames: [] }, "unapproved_source_host"],
    [{ sourceUrl: "https://unregistered-school.edu.vn/admissions", trustedHostnames: [] }, "unapproved_source_host"],
    [{ sourceUrl: "https://official.school.vn.attacker.example/admissions" }, "unapproved_source_host"],
    [{ sourceUrl: "http://official.school.vn/admissions" }, "invalid_source_url"],
    [{ sourceUrl: "https://user:password@official.school.vn/admissions" }, "invalid_source_url"],
    [{ sourceUrl: "https://@official.school.vn/admissions" }, "invalid_source_url"],
    [{ sourceUrl: "https://official.school.vn:8443/admissions" }, "invalid_source_url"],
    [{ sourceUrl: "https://127.0.0.1/admissions", trustedHostnames: ["127.0.0.1"] }, "invalid_source_url"],
    [{ sourceUrl: "https://localhost/admissions", trustedHostnames: ["localhost"] }, "invalid_source_url"],
    [{ sourceUrl: "https://[::ffff:7f00:1]/admissions", trustedHostnames: ["::ffff:7f00:1"] }, "invalid_source_url"],
  ];
  for (const [override, expectedCode] of cases) {
    const result = await verifier({ ...baseInput, ...override });
    assert.ok(result.reasonCodes.includes(expectedCode), JSON.stringify(override));
  }
  assert.equal(fixture.requestCount, 0);
});

test("rejects every DNS answer that is non-public, including mapped IPv6", async () => {
  for (const resolved of [
    [{ address: "93.184.216.34", family: 4 }, { address: "10.0.0.8", family: 4 }],
    [{ address: "::1", family: 6 }],
    [{ address: "::ffff:127.0.0.1", family: 6 }],
    [{ address: "2001::1", family: 6 }],
    [{ address: "2001:db8::1", family: 6 }],
  ]) {
    const fixture = createVerifier({ resolved });
    const { verifier } = fixture;
    const result = await verifier(baseInput);
    assert.equal(result.outcome, "manual_required");
    assert.ok(result.reasonCodes.includes("unsafe_source_address"));
    assert.equal(fixture.requestCount, 0);
  }
});

test("allows a validated public IPv6 answer without mistaking public allocation for mapped space", async () => {
  const { verifier } = createVerifier({
    resolved: [{ address: "2001:4860:4860::8888", family: 6 }],
  });
  assert.equal((await verifier(baseInput)).outcome, "verified");
});

test("redirects, non-HTML media, oversized content, and timeouts require human review", async () => {
  const cases = [
    [{ statusCode: 302, headers: { location: "https://elsewhere.example/" } }, "source_redirect"],
    [{ headers: { "content-type": "application/pdf" } }, "unsupported_content_type"],
    [{ headers: { "content-type": "text/html", "content-length": "1000001" } }, "source_too_large"],
    [{ body: Buffer.alloc(1_000_001) }, "source_too_large"],
    [{ hang: true, timeoutMs: 5 }, "source_timeout"],
  ];
  for (const [options, expectedCode] of cases) {
    const { verifier } = createVerifier(options);
    const result = await verifier(baseInput);
    assert.equal(result.outcome, "manual_required");
    assert.ok(result.reasonCodes.includes(expectedCode));
    assert.equal(result.message.includes("socket"), false);
  }
});

test("applies a strict deadline to DNS resolution too", async () => {
  const fixture = createVerifier({ hangDns: true, timeoutMs: 5 });
  const result = await fixture.verifier(baseInput);
  assert.equal(result.outcome, "manual_required");
  assert.ok(result.reasonCodes.includes("source_timeout"));
  assert.equal(fixture.requestCount, 0);
});

test("does not treat page chrome or arbitrary whole-page text as article evidence", async () => {
  const { verifier } = createVerifier({
    html: page("The article itself contains a different, authentic discussion of admissions.", ""),
  });
  const result = await verifier(baseInput);
  assert.equal(result.outcome, "manual_required");
  assert.ok(result.reasonCodes.includes("body_content_mismatch"));
});

test("ignores untrusted hidden content when matching the complete article", async () => {
  const hiddenClaim = "For the 2025 cycle the school guarantees immediate admission without reviewing the required applications.";
  const html = page("The official article instead describes its ordinary admissions review process and application requirements.").replace(
    "</article>",
    `<div hidden>${hiddenClaim}</div><p style="display:none">${hiddenClaim}</p><p aria-hidden="true">${hiddenClaim}</p></article>`,
  );
  const { verifier } = createVerifier({ html });
  const result = await verifier({ ...baseInput, body: hiddenClaim, summary: "" });
  assert.equal(result.outcome, "manual_required");
  assert.ok(result.reasonCodes.includes("body_content_mismatch"));
});

test("does not accept a nested excerpt while omitting prose elsewhere in the article", async () => {
  const html = `<!doctype html><html><head>
    <meta property="og:title" content="2025 Admission Announcement">
    <meta property="article:published_time" content="2025-03-15">
  </head><body><article>
    <h1>2025 Admission Announcement</h1>
    <time itemprop="datePublished" datetime="2025-03-15"></time>
    <p>The university also confirms a material admissions condition that must remain in the complete source text.</p>
    <div class="entry-content"><p>${articleExcerpt}</p></div>
  </article></body></html>`;
  const { verifier } = createVerifier({ html });
  const result = await verifier(baseInput);
  assert.equal(result.outcome, "manual_required");
  assert.ok(result.reasonCodes.includes("body_content_mismatch"));
});

test("requires explicit, consistent article publication dates and rejects future dates", async () => {
  const missing = createVerifier({
    html: `<!doctype html><article><h1>2025 Admission Announcement</h1><p>${articleExcerpt}</p></article>`,
    headers: { "content-type": "text/html", date: "2025-03-15", "last-modified": "2025-03-15" },
  });
  assert.ok((await missing.verifier(baseInput)).reasonCodes.includes("missing_source_date"));

  const conflicting = createVerifier({
    html: page().replace("</head>", '<meta property="article:published_time" content="2025-03-16"></head>'),
  });
  assert.ok((await conflicting.verifier(baseInput)).reasonCodes.includes("conflicting_source_dates"));

  const future = createVerifier({
    html: page().replaceAll("2025-03-15", "2025-03-21"),
    now: new Date("2025-03-20T12:00:00.000Z"),
  });
  assert.ok((await future.verifier({ ...baseInput, submittedSourceDate: "2025-03-21" }))
    .reasonCodes.includes("future_source_date"));
});

test("accepts explicit NewsArticle JSON-LD publication dates, but never HTTP timestamps", async () => {
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: "2025 Admission Announcement",
    datePublished: "2025-03-15",
  });
  const html = `<!doctype html><html><head>
    <script type="application/ld+json">${jsonLd}</script>
  </head><body><article>
    <h1>2025 Admission Announcement</h1>
    <p>${articleExcerpt}</p>
  </article></body></html>`;
  const { verifier } = createVerifier({
    html,
    headers: {
      "content-type": "text/html",
      date: "2025-03-20",
      "last-modified": "2025-03-19",
    },
  });
  const result = await verifier(baseInput);
  assert.equal(result.outcome, "verified");
  assert.equal(result.sourceDate, "2025-03-15");
});

test("malformed structured publication metadata requires manual review", async () => {
  const html = page().replace(
    "</head>",
    '<script type="application/ld+json">{ malformed metadata }</script></head>',
  );
  const { verifier } = createVerifier({ html });
  const result = await verifier(baseInput);
  assert.equal(result.outcome, "manual_required");
  assert.ok(result.reasonCodes.includes("source_parse_failed"));
});

test("preserves headings and ordered-list relationships in the full-body match", async () => {
  const body = "Eligibility requirements 1. For the 2025 cycle, applicants must submit the completed form. 2. Applicants must provide all documents before the stated deadline.";
  const html = `<!doctype html><html><head>
    <meta property="og:title" content="2025 Admission Announcement">
    <meta property="article:published_time" content="2025-03-15">
  </head><body><article>
    <h1>2025 Admission Announcement</h1>
    <h2>Eligibility requirements</h2>
    <ol><li>For the 2025 cycle, applicants must submit the completed form.</li>
      <li>Applicants must provide all documents before the stated deadline.</li></ol>
  </article></body></html>`;
  const { verifier } = createVerifier({ html });
  const result = await verifier({
    ...baseInput,
    body,
    summary: "",
  });
  assert.equal(result.outcome, "verified");
  assert.equal(result.evidence, body);
});

test("tables with admission context remain manual even when text otherwise matches", async () => {
  const { verifier } = createVerifier({
    html: page(articleExcerpt, "<table><thead><tr><th>Method</th><th>Quota</th></tr></thead><tbody><tr><td>Test</td><td>10</td></tr></tbody></table>"),
  });
  const result = await verifier(baseInput);
  assert.equal(result.outcome, "manual_required");
  assert.ok(result.reasonCodes.includes("table_context_required"));
});