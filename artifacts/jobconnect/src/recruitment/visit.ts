/** Who is browsing and where they came from, sent with every API request. The id is random and names a browser, not a person. */
const VISITOR_KEY = "cc_visitor";
const SOURCE_KEY = "cc_visit_source";
const SOURCES: [string, RegExp][] = [
  ["facebook", /facebook|fb\.|^fb$|messenger|instagram/], ["zalo", /zalo/], ["tiktok", /tiktok/], ["linkedin", /linkedin|lnkd/],
  ["google", /google|gclid/], ["email", /email|newsletter|mail\./],
];
const uuid = (): string => crypto.randomUUID?.() ?? "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (Number(c) / 4)))).toString(16));

/** Source of this visit: the utm_source of the link, otherwise the site the reader came from. */
export function sourceOf(search: string, referrer: string, host: string): string {
  const utm = new URLSearchParams(search).get("utm_source")?.toLowerCase();
  const match = (text: string) => SOURCES.find(([, pattern]) => pattern.test(text))?.[0];
  if (utm) return match(utm) ?? "other";
  try {
    const from = new URL(referrer).hostname.toLowerCase();
    return from === host ? "website" : match(from) ?? "other";
  } catch { return "website"; }
}

const TAGS_KEY = "cc_visit_tags";
/** Medium and campaign of the link that brought the reader here, for the whole visit. */
export const tagsOf = (search: string) => { const q = new URLSearchParams(search), text = (key: string) => (q.get(key) ?? "").trim().toLowerCase().slice(0, 100); return { medium: text("utm_medium"), campaign: text("utm_campaign") }; };
/** Set once per visit; null when this visit was already reported. */
export function newVisit(): { medium: string; campaign: string } | null {
  visit();
  try {
    if (window.sessionStorage.getItem(TAGS_KEY)) return null;
    const tags = tagsOf(window.location.search);
    window.sessionStorage.setItem(TAGS_KEY, JSON.stringify(tags));
    return tags;
  } catch { return null; }
}

let memory: { id: string; source: string } | null = null;
function visit() {
  if (memory) return memory;
  let id = uuid(), source = "website";
  try {
    source = window.sessionStorage.getItem(SOURCE_KEY) ?? sourceOf(window.location.search, document.referrer, window.location.hostname);
    window.sessionStorage.setItem(SOURCE_KEY, source);
    id = window.localStorage.getItem(VISITOR_KEY) ?? id;
    window.localStorage.setItem(VISITOR_KEY, id);
  } catch { /* storage unavailable: this page view gets an id of its own */ }
  return (memory = { id, source });
}
export const visitHeader = () => { const v = visit(); return { "X-CC-Visit": `${v.id};${v.source}` }; };
export const newEventId = uuid;
