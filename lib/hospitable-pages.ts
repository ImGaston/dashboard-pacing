const API_BASE = "https://public.api.hospitable.com/v2";
const MAX_PAGES = 200;

interface PageOptions {
  pageDelayMs?: number;
  retryDelayMs?: number;
  fetchPage?: typeof fetch;
}

export async function hospitablePages<T>(
  resource: "properties" | "reservations", query: URLSearchParams, headers: HeadersInit,
  { pageDelayMs = 3000, retryDelayMs = 10000, fetchPage = fetch }: PageOptions = {},
): Promise<T[]> {
  const url = new URL(`${API_BASE}/${resource}`);
  url.search = query.toString();
  url.searchParams.set("per_page", "100");
  const rows: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    if (page > 1 && pageDelayMs) await new Promise(resolve => setTimeout(resolve, pageDelayMs));
    url.searchParams.set("page", String(page));
    let response = await fetchPage(url, { headers, cache: "no-store" });
    if (page > 1 && (response.status === 401 || response.status === 429)) {
      if (retryDelayMs) await new Promise(resolve => setTimeout(resolve, retryDelayMs));
      response = await fetchPage(url, { headers, cache: "no-store" });
    }
    if (!response.ok) throw new Error(`Unable to load all ${resource}.`);
    const body = await response.json();
    if (!Array.isArray(body.data)) throw new Error(`Invalid ${resource} response.`);
    rows.push(...body.data);
    const lastPage = Number(body.meta?.last_page);
    const hasPageCount = Number.isInteger(lastPage) && lastPage >= 1;
    const hasNextLink = body.links && Object.prototype.hasOwnProperty.call(body.links, "next");
    const more = hasPageCount ? page < lastPage : hasNextLink ? Boolean(body.links.next) : body.data.length === 100;
    if (!more) {
      if (body.meta?.total != null && Number(body.meta.total) !== rows.length) {
        throw new Error(`Incomplete ${resource} response.`);
      }
      return rows;
    }
  }
  throw new Error(`The complete ${resource} response exceeds the page limit.`);
}
