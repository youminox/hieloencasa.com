import { AMAZON_TAG_ES, AMAZON_TAG_US, type AmazonStoreRegion } from "@/lib/amazon";

export const AMAZON_PRODUCTS_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/amazon-products";

export interface LiveAmazonProduct {
  asin: string;
  country: string;
  partner_tag: string;
  marketplace: string;
  title: string | null;
  detail_page_url: string | null;
  image_large_url: string | null;
  image_medium_url: string | null;
  price_amount: number | null;
  price_currency: string | null;
  price_display: string | null;
  savings_amount: number | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  availability_type: string | null;
  availability_message: string | null;
  is_buy_box_winner: boolean | null;
  merchant_name: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
  fetched_at: string;
  expires_at: string;
}

export interface LiveAmazonVariation {
  asin: string;
  title: string | null;
  label: string;
  attributes: Record<string, string>;
  detail_page_url: string;
  image_url: string | null;
  price_amount: number | null;
  price_display: string | null;
  savings_percentage: number | null;
  list_price_display: string | null;
  in_stock: boolean;
  is_out_of_stock: boolean;
}

export interface LiveAmazonBundleResult {
  ok: boolean;
  live: boolean;
  country: AmazonStoreRegion;
  partner_tag: string;
  reason?: string;
  items: Record<string, LiveAmazonProduct>;
  searches: Record<string, LiveAmazonProduct[]>;
  dimensions: string[];
  variations: LiveAmazonVariation[];
}

export interface AmazonBundleRequest {
  asins?: string[];
  searchQueries?: string[];
  variationAsin?: string;
  country?: AmazonStoreRegion;
  partnerTag?: string;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const ASIN_RE = /^[A-Z0-9]{10}$/;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const itemCache = new Map<string, CacheEntry<LiveAmazonProduct>>();
const searchCache = new Map<string, CacheEntry<LiveAmazonProduct[]>>();
const variationCache = new Map<
  string,
  CacheEntry<{ dimensions: string[]; variations: LiveAmazonVariation[] }>
>();
const inflightRequests = new Map<string, Promise<LiveAmazonBundleResult>>();

function getCached<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = map.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    map.delete(key);
    return null;
  }
  return entry.value;
}

function setCached<T>(map: Map<string, CacheEntry<T>>, key: string, value: T) {
  map.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

export function formatAmazonTimestampES(iso?: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Madrid",
    });
  } catch {
    return "";
  }
}

/**
 * Cliente deduplicado con caché en memoria hacia Supabase Edge Function `amazon-products`
 * (action: "bundle", country: "ES", partner_tag: AMAZON_TAG_ES).
 * Soporta GetItems (`asins`), hasta 6 SearchItems automáticos (`search_queries`) y GetVariations (`variation_asin`).
 */
export async function fetchAmazonCreatorsBundle(
  req: AmazonBundleRequest
): Promise<LiveAmazonBundleResult> {
  const country: AmazonStoreRegion = req.country === "US" ? "US" : "ES";
  const partnerTag =
    req.partnerTag || (country === "ES" ? AMAZON_TAG_ES : AMAZON_TAG_US);

  const cleanAsins = Array.from(
    new Set(
      (req.asins || [])
        .map((a) => String(a || "").trim().toUpperCase())
        .filter((a) => ASIN_RE.test(a))
    )
  ).slice(0, 10);

  const cleanQueries = Array.from(
    new Set(
      (req.searchQueries || [])
        .map((q) => String(q || "").trim())
        .filter(Boolean)
    )
  ).slice(0, 6);

  const cleanVarAsin = String(req.variationAsin || "").trim().toUpperCase();
  const validVarAsin = ASIN_RE.test(cleanVarAsin) ? cleanVarAsin : "";

  const items: Record<string, LiveAmazonProduct> = {};
  const missingAsins: string[] = [];
  for (const asin of cleanAsins) {
    const hit = getCached(itemCache, `${country}:${partnerTag}:${asin}`);
    if (hit) {
      items[asin] = hit;
    } else {
      missingAsins.push(asin);
    }
  }

  const searches: Record<string, LiveAmazonProduct[]> = {};
  const missingQueries: string[] = [];
  for (const q of cleanQueries) {
    const hit = getCached(searchCache, `${country}:${partnerTag}:${q}`);
    if (hit) {
      searches[q] = hit;
    } else {
      missingQueries.push(q);
    }
  }

  let dimensions: string[] = [];
  let variations: LiveAmazonVariation[] = [];
  let needVarAsin = "";
  if (validVarAsin) {
    const hit = getCached(
      variationCache,
      `${country}:${partnerTag}:${validVarAsin}`
    );
    if (hit) {
      dimensions = hit.dimensions;
      variations = hit.variations;
    } else {
      needVarAsin = validVarAsin;
    }
  }

  if (
    missingAsins.length === 0 &&
    missingQueries.length === 0 &&
    !needVarAsin
  ) {
    const hasLive =
      Object.keys(items).length > 0 ||
      Object.values(searches).some((list) => list.length > 0) ||
      variations.length > 0;
    return {
      ok: true,
      live: hasLive,
      country,
      partner_tag: partnerTag,
      items,
      searches,
      dimensions,
      variations,
    };
  }

  const dedupeKey = JSON.stringify({
    c: country,
    t: partnerTag,
    a: [...missingAsins].sort(),
    q: [...missingQueries].sort(),
    v: needVarAsin,
  });

  let promise = inflightRequests.get(dedupeKey);
  if (!promise) {
    promise = (async (): Promise<LiveAmazonBundleResult> => {
      try {
        const res = await fetch(AMAZON_PRODUCTS_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "bundle",
            country,
            partner_tag: partnerTag,
            asins: missingAsins,
            search_queries: missingQueries,
            variation_asin: needVarAsin || undefined,
          }),
        });

        if (!res.ok) {
          return {
            ok: false,
            live: false,
            country,
            partner_tag: partnerTag,
            reason: `http_${res.status}`,
            items: {},
            searches: {},
            dimensions: [],
            variations: [],
          };
        }

        const data = (await res.json()) as Partial<LiveAmazonBundleResult>;
        const fetchedItems =
          data.items && typeof data.items === "object" ? data.items : {};
        const fetchedSearches =
          data.searches && typeof data.searches === "object"
            ? data.searches
            : {};
        const fetchedDimensions = Array.isArray(data.dimensions)
          ? data.dimensions
          : [];
        const fetchedVariations = Array.isArray(data.variations)
          ? data.variations
          : [];

        for (const [asin, item] of Object.entries(fetchedItems)) {
          if (item && item.asin) {
            setCached(itemCache, `${country}:${partnerTag}:${asin}`, item);
          }
        }
        for (const [q, list] of Object.entries(fetchedSearches)) {
          if (Array.isArray(list)) {
            setCached(searchCache, `${country}:${partnerTag}:${q}`, list);
            for (const item of list) {
              if (item && item.asin) {
                setCached(
                  itemCache,
                  `${country}:${partnerTag}:${item.asin}`,
                  item
                );
              }
            }
          }
        }
        if (needVarAsin) {
          setCached(
            variationCache,
            `${country}:${partnerTag}:${needVarAsin}`,
            {
              dimensions: fetchedDimensions,
              variations: fetchedVariations,
            }
          );
        }

        return {
          ok: Boolean(data.ok),
          live: Boolean(data.live),
          country,
          partner_tag: data.partner_tag || partnerTag,
          reason: data.reason,
          items: fetchedItems,
          searches: fetchedSearches,
          dimensions: fetchedDimensions,
          variations: fetchedVariations,
        };
      } catch {
        return {
          ok: false,
          live: false,
          country,
          partner_tag: partnerTag,
          reason: "network_error",
          items: {},
          searches: {},
          dimensions: [],
          variations: [],
        };
      } finally {
        inflightRequests.delete(dedupeKey);
      }
    })();

    inflightRequests.set(dedupeKey, promise);
  }

  const fetched = await promise;
  const mergedItems = { ...items, ...fetched.items };
  const mergedSearches = { ...searches, ...fetched.searches };
  const mergedDimensions =
    needVarAsin && fetched.dimensions.length > 0
      ? fetched.dimensions
      : dimensions;
  const mergedVariations =
    needVarAsin && fetched.variations.length > 0
      ? fetched.variations
      : variations;

  const hasLive =
    Boolean(fetched.live) ||
    Object.keys(mergedItems).length > 0 ||
    Object.values(mergedSearches).some((list) => list.length > 0) ||
    mergedVariations.length > 0;

  return {
    ok: fetched.ok || hasLive,
    live: hasLive,
    country,
    partner_tag: partnerTag,
    reason: hasLive ? undefined : fetched.reason,
    items: mergedItems,
    searches: mergedSearches,
    dimensions: mergedDimensions,
    variations: mergedVariations,
  };
}
