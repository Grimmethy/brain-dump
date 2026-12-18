// cletus-source.js — reader for Cletus session candidates from the internal backend.
//
// fetchCletusSessions(config, deps) calls GET /admin/cletus/sessions with
// rating, days and limit taken from config, and the admin token sent as a
// bearer Authorization header. The base URL and token come only from config.
//
// Returns { items, skipped }:
//   items:   [{ session_id, message_id, rating }] for well-formed entries
//   skipped: count of entries that were malformed and never returned
//
// Non-2xx responses throw an Error with a numeric `status` property.
// The HTTP client is injectable via deps.httpClient(url, { headers }) and
// must resolve to { status, body }, where body is the parsed JSON.

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim() !== "";
}

async function defaultHttpClient(url, { headers }) {
  const res = await fetch(url, { headers });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

/**
 * Fetch Cletus session candidates.
 *
 * @param {{baseUrl: string, adminToken: string, rating: string, days: number, limit: number}} config
 * @param {{httpClient?: Function}} [deps]
 * @returns {Promise<{items: Array<{session_id: string, message_id: string, rating: unknown}>, skipped: number}>}
 */
export async function fetchCletusSessions(config, deps = {}) {
  const httpClient = deps.httpClient ?? defaultHttpClient;
  const { baseUrl, adminToken, rating, days, limit } = config;

  const query = new URLSearchParams({
    rating: String(rating),
    days: String(days),
    limit: String(limit),
  });
  const url = `${baseUrl}/admin/cletus/sessions?${query}`;

  const res = await httpClient(url, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });

  if (res.status < 200 || res.status > 299) {
    const err = new Error(`cletus sessions request failed with HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }

  if (!Array.isArray(res.body)) {
    throw new Error("cletus sessions response body is not an array");
  }

  const items = [];
  let skipped = 0;
  for (const entry of res.body) {
    if (
      entry !== null &&
      typeof entry === "object" &&
      isNonEmptyString(entry.session_id) &&
      isNonEmptyString(entry.message_id) &&
      "rating" in entry
    ) {
      items.push({
        session_id: entry.session_id,
        message_id: entry.message_id,
        rating: entry.rating,
      });
    } else {
      skipped++;
    }
  }

  return { items, skipped };
}
