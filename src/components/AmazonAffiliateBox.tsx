"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AmazonProductRecommendation,
  AmazonStoreRegion,
  AMAZON_TAG_ES,
  AMAZON_TAG_US,
  buildAmazonUrl,
  detectUserAmazonRegion,
} from "@/lib/amazon";
import {
  fetchAmazonCreatorsBundle,
  formatAmazonTimestampES,
  type LiveAmazonProduct,
  type LiveAmazonVariation,
} from "@/lib/amazon-creators-client";
import { trackClick } from "@/lib/client-constants";

interface AmazonAffiliateBoxProps {
  variant: "verdict" | "vs" | "inline" | "showcase" | "sidebar";
  sectionTitle: string;
  sectionSubtitle: string;
  products: [
    AmazonProductRecommendation,
    AmazonProductRecommendation,
    AmazonProductRecommendation,
  ];
  vsCompetitor?: AmazonProductRecommendation;
  source?: string;
}

interface ResolvedLiveState {
  item: LiveAmazonProduct | null;
  alternatives: LiveAmazonProduct[];
  effectiveUrl: string;
  effectiveImage: string | null;
  effectivePrice: string | null;
  effectiveListPrice: string | null;
  effectiveSavingsPct: number | null;
  effectiveInStock: boolean;
  effectiveOutOfStock: boolean;
  effectiveAsin: string | null;
  fetchedAt: string | null;
  hasLiveOffer: boolean;
}

function CategoryIcon({
  type,
  size = "md",
}: {
  type: AmazonProductRecommendation["categoryType"];
  size?: "sm" | "md" | "lg";
}) {
  const dim =
    size === "lg"
      ? "h-16 w-16 text-3xl"
      : size === "sm"
      ? "h-10 w-10 text-xl"
      : "h-12 w-12 text-2xl";
  if (type === "nugget-premium" || type === "nugget-compact") {
    return (
      <div
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-900 border border-sky-300/60`}
      >
        🧊
      </div>
    );
  }
  if (type === "bullet-fast") {
    return (
      <div
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-900 border border-amber-300/60`}
      >
        ⚡
      </div>
    );
  }
  if (type === "clear-square") {
    return (
      <div
        className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-900 border border-teal-300/60`}
      >
        🥂
      </div>
    );
  }
  return (
    <div
      className={`flex ${dim} shrink-0 items-center justify-center rounded-xl bg-[#07111e] text-[#38bdf8] border border-[#0284c7]/40 shadow-2xs`}
    >
      🧼
    </div>
  );
}

function ProductMediaFrame({
  imageUrl,
  alt,
  categoryType,
  boxClassName,
  iconSize = "md",
}: {
  imageUrl: string | null;
  alt: string;
  categoryType: AmazonProductRecommendation["categoryType"];
  boxClassName: string;
  iconSize?: "sm" | "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (!imageUrl || failed) {
    return <CategoryIcon type={categoryType} size={iconSize} />;
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2 shadow-2xs ${boxClassName}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

export default function AmazonAffiliateBox({
  variant,
  sectionTitle,
  sectionSubtitle,
  products,
  vsCompetitor,
  source = "article",
}: AmazonAffiliateBoxProps) {
  const [region, setRegion] = useState<AmazonStoreRegion>("ES");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [liveItems, setLiveItems] = useState<Record<string, LiveAmazonProduct>>(
    {}
  );
  const [liveSearches, setLiveSearches] = useState<
    Record<string, LiveAmazonProduct[]>
  >({});
  const [liveActive, setLiveActive] = useState(false);
  const [variations, setVariations] = useState<LiveAmazonVariation[]>([]);
  const [variationDimensions, setVariationDimensions] = useState<string[]>([]);
  const [selectedVariationAsin, setSelectedVariationAsin] = useState<
    string | null
  >(null);

  useEffect(() => {
    setRegion(detectUserAmazonRegion());
  }, []);

  const displayedProducts = useMemo(() => {
    if (variant === "vs") {
      const rival = vsCompetitor || products[1];
      return [products[0], rival];
    }
    if (variant === "inline") {
      return [products[0]];
    }
    return products;
  }, [products, variant, vsCompetitor]);

  const requestSignature = useMemo(
    () =>
      displayedProducts
        .map((p) => `${p.id}|${p.asinES || ""}|${p.queryES}`)
        .join(";;"),
    [displayedProducts]
  );

  useEffect(() => {
    if (region !== "ES") {
      setLiveActive(false);
      setVariations([]);
      setVariationDimensions([]);
      setSelectedVariationAsin(null);
      return;
    }

    let cancelled = false;

    const asins = displayedProducts
      .map((p) => p.asinES)
      .filter((a): a is string => Boolean(a));
    const searchQueries = displayedProducts
      .filter((p) => !p.asinES && Boolean(p.queryES))
      .map((p) => p.queryES)
      .slice(0, 6);
    const primaryAsin = displayedProducts[0]?.asinES || "";

    fetchAmazonCreatorsBundle({
      asins,
      searchQueries,
      variationAsin: primaryAsin || undefined,
      country: "ES",
      partnerTag: AMAZON_TAG_ES,
    }).then((bundle) => {
      if (cancelled) return;
      setLiveItems(bundle.items || {});
      setLiveSearches(bundle.searches || {});
      setLiveActive(Boolean(bundle.live));

      if (bundle.variations && bundle.variations.length > 1) {
        setVariations(bundle.variations);
        setVariationDimensions(bundle.dimensions || []);
      } else if (
        (variant === "verdict" || variant === "vs" || variant === "showcase") &&
        !primaryAsin
      ) {
        const firstProduct = displayedProducts[0];
        const discoveredAsin =
          firstProduct &&
          bundle.searches?.[firstProduct.queryES]?.[0]?.asin;
        if (discoveredAsin) {
          fetchAmazonCreatorsBundle({
            variationAsin: discoveredAsin,
            country: "ES",
            partnerTag: AMAZON_TAG_ES,
          }).then((varBundle) => {
            if (cancelled) return;
            if (varBundle.variations && varBundle.variations.length > 1) {
              setVariations(varBundle.variations);
              setVariationDimensions(varBundle.dimensions || []);
            }
          });
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [region, requestSignature, displayedProducts, variant]);

  const changeRegion = (next: AmazonStoreRegion) => {
    setRegion(next);
    try {
      window.localStorage.setItem("hec_amazon_region_v2", next);
    } catch {
      // ignore
    }
  };

  const primaryProduct = products[0];
  const storeName =
    region === "US" ? "Amazon.com (EE. UU.)" : "Amazon.es (España)";
  const shortStore = region === "US" ? "Amazon.com" : "Amazon.es";
  const activeTag = region === "US" ? AMAZON_TAG_US : AMAZON_TAG_ES;

  const selectedVariation = useMemo(() => {
    if (region !== "ES" || !selectedVariationAsin) return null;
    return variations.find((v) => v.asin === selectedVariationAsin) || null;
  }, [region, selectedVariationAsin, variations]);

  const resolveProductLive = (
    prod: AmazonProductRecommendation,
    isPrimary: boolean
  ): ResolvedLiveState => {
    const fallbackUrl = buildAmazonUrl(prod, region);
    if (region !== "ES" || !liveActive) {
      return {
        item: null,
        alternatives: [],
        effectiveUrl: fallbackUrl,
        effectiveImage: null,
        effectivePrice: null,
        effectiveListPrice: null,
        effectiveSavingsPct: null,
        effectiveInStock: false,
        effectiveOutOfStock: false,
        effectiveAsin: null,
        fetchedAt: null,
        hasLiveOffer: false,
      };
    }

    const searchList = prod.queryES ? liveSearches[prod.queryES] || [] : [];
    const directItem =
      (prod.asinES ? liveItems[prod.asinES] : null) || searchList[0] || null;

    const varOverride = isPrimary ? selectedVariation : null;

    const effectiveAsin = varOverride?.asin || directItem?.asin || null;
    const effectiveImage =
      varOverride?.image_url ||
      directItem?.image_large_url ||
      directItem?.image_medium_url ||
      null;
    const effectivePrice =
      varOverride?.price_display || directItem?.price_display || null;
    const effectiveListPrice =
      varOverride?.list_price_display ||
      directItem?.list_price_display ||
      null;
    const effectiveSavingsPct =
      varOverride?.savings_percentage ??
      directItem?.savings_percentage ??
      null;
    const effectiveOutOfStock = varOverride
      ? Boolean(varOverride.is_out_of_stock)
      : Boolean(directItem?.is_out_of_stock);
    const effectiveInStock = varOverride
      ? Boolean(varOverride.in_stock)
      : Boolean(directItem?.in_stock);
    const effectiveUrl =
      varOverride?.detail_page_url ||
      directItem?.detail_page_url ||
      fallbackUrl;

    const alternatives = searchList
      .filter(
        (alt) =>
          alt.in_stock &&
          !alt.is_out_of_stock &&
          alt.asin !== effectiveAsin &&
          Boolean(alt.detail_page_url)
      )
      .slice(0, 2);

    return {
      item: directItem,
      alternatives,
      effectiveUrl,
      effectiveImage,
      effectivePrice,
      effectiveListPrice,
      effectiveSavingsPct,
      effectiveInStock,
      effectiveOutOfStock,
      effectiveAsin,
      fetchedAt: directItem?.fetched_at || null,
      hasLiveOffer: Boolean(effectivePrice),
    };
  };

  const onAmazonClick = (
    prod: AmazonProductRecommendation,
    pos: string,
    overrideUrl?: string
  ) => {
    const url = overrideUrl || buildAmazonUrl(prod, region);
    trackClick(`${source}-${variant}-${pos}`, {
      article_slug: prod.id,
      article_title: prod.title,
      category: "amazon",
      target_url: url,
    });
  };

  const renderLivePriceBlock = (
    live: ResolvedLiveState,
    theme: "light" | "dark"
  ) => {
    if (region !== "ES" || !liveActive) return null;
    if (!live.hasLiveOffer && !live.effectiveOutOfStock) return null;

    const showListPrice =
      Boolean(live.effectiveListPrice) &&
      live.effectiveListPrice !== live.effectivePrice;
    const showSavings =
      typeof live.effectiveSavingsPct === "number" &&
      live.effectiveSavingsPct > 0;

    return (
      <div
        className={`mt-3 rounded-xl px-3 py-2.5 ${
          theme === "dark"
            ? "bg-white/[0.08] border border-white/15"
            : "bg-emerald-50/70 border border-emerald-200/80"
        }`}
      >
        {live.hasLiveOffer && (
          <div className="flex flex-wrap items-baseline gap-2">
            <span
              className={`font-display text-xl font-extrabold ${
                theme === "dark" ? "text-white" : "text-slate-950"
              }`}
            >
              {live.effectivePrice}
            </span>
            {showListPrice && (
              <span
                className={`text-xs line-through ${
                  theme === "dark" ? "text-white/55" : "text-slate-500"
                }`}
              >
                {live.effectiveListPrice}
              </span>
            )}
            {showSavings && (
              <span className="inline-flex items-center rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                -{live.effectiveSavingsPct}%
              </span>
            )}
            {live.effectiveInStock && !live.effectiveOutOfStock && (
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  theme === "dark"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                ✓ En stock
              </span>
            )}
          </div>
        )}

        {live.effectiveOutOfStock && (
          <div className="mt-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-2.5 py-2 text-xs">
            <p
              className={`font-extrabold ${
                theme === "dark" ? "text-amber-300" : "text-amber-900"
              }`}
            >
              ⚠️ Temporalmente sin stock en Amazon.es
            </p>
            {live.alternatives.length > 0 && (
              <div className="mt-1.5 space-y-1">
                <p
                  className={`text-[11px] font-semibold ${
                    theme === "dark" ? "text-white/80" : "text-amber-950/80"
                  }`}
                >
                  Alternativas en stock ahora mismo:
                </p>
                {live.alternatives.map((alt) => (
                  <a
                    key={alt.asin}
                    href={alt.detail_page_url || "#"}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    onClick={() =>
                      trackClick(`${source}-${variant}-alt-stock`, {
                        article_slug: alt.asin,
                        article_title: alt.title || alt.asin,
                        category: "amazon",
                        target_url: alt.detail_page_url,
                      })
                    }
                    className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 text-[11px] font-bold transition ${
                      theme === "dark"
                        ? "bg-white/10 text-sky-200 hover:bg-white/20"
                        : "bg-white text-[#0369a1] hover:bg-sky-50 border border-amber-200"
                    }`}
                  >
                    <span className="truncate">
                      ✓ {alt.title || alt.asin}
                    </span>
                    <span className="shrink-0 font-extrabold">
                      {alt.price_display || "Ver"} ↗
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderVariationsSelector = (theme: "light" | "dark") => {
    if (region !== "ES" || variations.length <= 1) return null;
    const dimLabel =
      variationDimensions.length > 0
        ? variationDimensions.join(" / ")
        : "Variantes";

    return (
      <div
        className={`mt-3 rounded-xl p-2.5 ${
          theme === "dark"
            ? "bg-white/[0.06] border border-white/15"
            : "bg-white border border-slate-200"
        }`}
      >
        <p
          className={`text-[11px] font-bold mb-1.5 ${
            theme === "dark" ? "text-sky-200" : "text-slate-700"
          }`}
        >
          🎨 {dimLabel} disponibles en Amazon.es:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {variations.slice(0, 6).map((v) => {
            const isSelected = selectedVariationAsin === v.asin;
            return (
              <button
                key={v.asin}
                type="button"
                onClick={() =>
                  setSelectedVariationAsin(isSelected ? null : v.asin)
                }
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer border ${
                  isSelected
                    ? "border-amber-400 bg-amber-400 text-slate-950 shadow-2xs"
                    : theme === "dark"
                    ? "border-white/20 bg-white/10 text-white/90 hover:border-sky-400"
                    : "border-slate-200 bg-slate-50 text-slate-800 hover:border-[#0284c7]"
                } ${v.is_out_of_stock ? "opacity-60" : ""}`}
              >
                <span>{v.label}</span>
                {v.price_display && (
                  <span className="ml-1.5 opacity-85">{v.price_display}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderLegalFooter = (
    fetchedAtList: (string | null)[],
    theme: "light" | "dark"
  ) => {
    const validTs = fetchedAtList.find(Boolean) || null;
    const formatted = formatAmazonTimestampES(validTs);
    if (region === "ES" && liveActive && formatted) {
      return (
        <p
          className={`mt-4 text-center text-[11px] ${
            theme === "dark" ? "text-white/60" : "text-slate-500"
          }`}
        >
          Precios y disponibilidad de Amazon.es ({AMAZON_TAG_ES}) actualizados
          el {formatted} (hora de España). Los precios pueden variar en el
          momento de la compra.
        </p>
      );
    }
    return (
      <p
        className={`mt-4 text-center text-[11px] ${
          theme === "dark" ? "text-white/55" : "text-[var(--muted)]"
        }`}
      >
        En calidad de Afiliado de Amazon ({activeTag}), HieloEnCasa.com obtiene
        ingresos por las compras adscritas sin sobrecoste para ti.
      </p>
    );
  };

  const renderViewToggle = (theme: "light" | "dark") => (
    <div
      className={`inline-flex items-center gap-1 rounded-xl p-1 text-[11px] font-bold border ${
        theme === "dark"
          ? "bg-white/10 border-white/15"
          : "bg-white border-[var(--line)]"
      }`}
    >
      <button
        type="button"
        onClick={() => setViewMode("cards")}
        className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
          viewMode === "cards"
            ? theme === "dark"
              ? "bg-sky-400 text-slate-950 font-extrabold"
              : "bg-[#0284c7] text-white font-extrabold"
            : theme === "dark"
            ? "text-white/75 hover:text-white"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        🗂️ Tarjetas
      </button>
      <button
        type="button"
        onClick={() => setViewMode("table")}
        className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
          viewMode === "table"
            ? theme === "dark"
              ? "bg-sky-400 text-slate-950 font-extrabold"
              : "bg-[#0284c7] text-white font-extrabold"
            : theme === "dark"
            ? "text-white/75 hover:text-white"
            : "text-slate-600 hover:text-slate-900"
        }`}
      >
        📊 Tabla Comparativa
      </button>
    </div>
  );

  const renderComparisonTable = (
    list: AmazonProductRecommendation[],
    theme: "light" | "dark"
  ) => {
    const resolvedList = list.map((p, i) => ({
      prod: p,
      live: resolveProductLive(p, i === 0),
    }));

    return (
      <div
        className={`mt-5 overflow-x-auto rounded-2xl border ${
          theme === "dark"
            ? "border-white/15 bg-white/[0.04]"
            : "border-[var(--line)] bg-white"
        }`}
      >
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead>
            <tr
              className={`border-b font-display uppercase tracking-wider text-[11px] ${
                theme === "dark"
                  ? "border-white/15 bg-white/[0.06] text-sky-200"
                  : "border-slate-200 bg-fxsky text-slate-700"
              }`}
            >
              <th className="p-3.5">Producto</th>
              <th className="p-3.5">Hielo y Categoría</th>
              <th className="p-3.5">Capacidad y Medidas</th>
              <th className="p-3.5">Ruido y Uso</th>
              <th className="p-3.5">
                {region === "ES" ? "Precio Amazon.es" : "Disponibilidad"}
              </th>
              <th className="p-3.5 text-right">Enlace</th>
            </tr>
          </thead>
          <tbody
            className={`divide-y ${
              theme === "dark"
                ? "divide-white/10 text-white/90"
                : "divide-slate-100 text-slate-800"
            }`}
          >
            {resolvedList.map(({ prod, live }, idx) => (
              <tr
                key={prod.id + idx}
                className={
                  theme === "dark"
                    ? "hover:bg-white/[0.04]"
                    : "hover:bg-sky-50/40"
                }
              >
                <td className="p-3.5">
                  <div className="flex items-center gap-3">
                    <ProductMediaFrame
                      imageUrl={live.effectiveImage}
                      alt={prod.title}
                      categoryType={prod.categoryType}
                      boxClassName="h-12 w-12"
                      iconSize="sm"
                    />
                    <div className="min-w-0 max-w-[220px]">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          theme === "dark"
                            ? "bg-amber-400/20 text-amber-300"
                            : "bg-sky-500/10 text-[#0369a1]"
                        }`}
                      >
                        {prod.badge}
                      </span>
                      <p
                        className={`mt-1 font-display font-extrabold leading-snug ${
                          theme === "dark" ? "text-white" : "text-slate-900"
                        }`}
                      >
                        {prod.title}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="p-3.5">
                  {prod.specs?.iceAndPrice || "Sobremesa"}
                </td>
                <td className="p-3.5">
                  <div className="font-semibold">
                    {prod.specs?.capacity || "—"}
                  </div>
                  <div
                    className={
                      theme === "dark" ? "text-white/65" : "text-slate-500"
                    }
                  >
                    {prod.specs?.dimensions || ""}
                  </div>
                </td>
                <td className="p-3.5">{prod.specs?.noiseAndUse || "—"}</td>
                <td className="p-3.5 whitespace-nowrap">
                  {region === "ES" && liveActive && live.hasLiveOffer ? (
                    <div>
                      <span
                        className={`font-display text-sm font-extrabold ${
                          theme === "dark"
                            ? "text-emerald-300"
                            : "text-slate-950"
                        }`}
                      >
                        {live.effectivePrice}
                      </span>
                      {live.effectiveListPrice &&
                        live.effectiveListPrice !== live.effectivePrice && (
                          <span
                            className={`ml-1.5 text-[11px] line-through ${
                              theme === "dark"
                                ? "text-white/50"
                                : "text-slate-400"
                            }`}
                          >
                            {live.effectiveListPrice}
                          </span>
                        )}
                      {typeof live.effectiveSavingsPct === "number" &&
                        live.effectiveSavingsPct > 0 && (
                          <span className="ml-1.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                            -{live.effectiveSavingsPct}%
                          </span>
                        )}
                      <div className="mt-1 text-[10px] font-bold">
                        {live.effectiveOutOfStock ? (
                          <span className="text-amber-500">
                            ⚠️ Temporalmente sin stock
                          </span>
                        ) : live.effectiveInStock ? (
                          <span
                            className={
                              theme === "dark"
                                ? "text-emerald-300"
                                : "text-emerald-700"
                            }
                          >
                            ✓ En stock
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <span
                      className={
                        theme === "dark" ? "text-white/70" : "text-slate-500"
                      }
                    >
                      Ver en {shortStore}
                    </span>
                  )}
                </td>
                <td className="p-3.5 text-right whitespace-nowrap">
                  <a
                    href={live.effectiveUrl}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    onClick={() =>
                      onAmazonClick(prod, `table-${idx}`, live.effectiveUrl)
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-extrabold transition ${
                      theme === "dark"
                        ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                        : "bg-[#0284c7] text-white hover:bg-[#0369a1]"
                    }`}
                  >
                    <span>Ver en {shortStore}</span>
                    <span aria-hidden>↗</span>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // 1. VERDICT VARIANT (Top box on transactional & review pages)
  if (variant === "verdict") {
    const primaryLive = resolveProductLive(primaryProduct, true);
    return (
      <section
        aria-label="Recomendación destacada de máquina de hielo de sobremesa y precio en Amazon"
        className="my-8 rounded-3xl border-2 border-[#0284c7]/40 bg-gradient-to-br from-[#f0f7fc] via-white to-[#e0f2fe]/60 p-5 sm:p-7 shadow-[0_20px_50px_-28px_rgba(2,132,199,0.3)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--line)]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-extrabold text-sky-950 border border-sky-400/40">
            {primaryProduct.badge}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {renderViewToggle("light")}
            <div className="inline-flex items-center gap-1 rounded-full bg-white border border-[var(--line)] px-2.5 py-1 text-[11px] font-bold text-slate-600">
              <span>Tienda:</span>
              <button
                type="button"
                onClick={() => changeRegion("US")}
                className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
                  region === "US"
                    ? "bg-[#0284c7] text-white font-extrabold"
                    : "hover:text-slate-900"
                }`}
              >
                🇺🇸 Amazon.com
              </button>
              <button
                type="button"
                onClick={() => changeRegion("ES")}
                className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
                  region === "ES"
                    ? "bg-[#0284c7] text-white font-extrabold"
                    : "hover:text-slate-900"
                }`}
              >
                🇪🇸 Amazon.es
              </button>
            </div>
          </div>
        </div>

        {viewMode === "table" ? (
          <>
            {renderComparisonTable(products, "light")}
            {renderLegalFooter(
              products.map((p, i) => resolveProductLive(p, i === 0).fetchedAt),
              "light"
            )}
          </>
        ) : (
          <div className="mt-5 grid items-center gap-6 lg:grid-cols-[1.35fr_1fr]">
            <div>
              <div className="flex items-start gap-4">
                <ProductMediaFrame
                  imageUrl={primaryLive.effectiveImage}
                  alt={primaryProduct.title}
                  categoryType={primaryProduct.categoryType}
                  boxClassName="h-24 w-24 sm:h-28 sm:w-28"
                  iconSize="lg"
                />
                <div className="min-w-0">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-fxink leading-tight">
                    {primaryProduct.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--muted)] leading-relaxed">
                    {primaryProduct.subtitle}
                  </p>
                </div>
              </div>

              {renderLivePriceBlock(primaryLive, "light")}
              {renderVariationsSelector("light")}

              <ul className="mt-4 space-y-2 text-sm text-fxink">
                {primaryProduct.features.map((feat, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#38bdf8]/30 text-xs font-extrabold text-[#0369a1]">
                      ✓
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm">
              {primaryProduct.specs && (
                <dl className="grid grid-cols-2 gap-2.5 text-xs mb-4">
                  <div className="rounded-xl bg-fxsky p-2.5 col-span-2">
                    <dt className="text-[var(--muted)] font-semibold">
                      🧊 Tipo de Hielo y Rango de Precio
                    </dt>
                    <dd className="font-display font-extrabold text-fxblue mt-0.5">
                      {primaryProduct.specs.iceAndPrice}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-fxsky p-2.5 col-span-2">
                    <dt className="text-[var(--muted)] font-semibold">
                      ⚡ Capacidad Diaria y Ciclo
                    </dt>
                    <dd className="font-display font-extrabold text-prune mt-0.5">
                      {primaryProduct.specs.capacity}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-fxsky p-2.5 col-span-2">
                    <dt className="text-[var(--muted)] font-semibold">
                      📏 Tamaño y Espacio Bajo Gabinete
                    </dt>
                    <dd className="font-display font-extrabold text-fxink mt-0.5">
                      {primaryProduct.specs.dimensions}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-fxsky p-2.5 col-span-2">
                    <dt className="text-[var(--muted)] font-semibold">
                      🔇 Nivel de Ruido y Uso Recomendado
                    </dt>
                    <dd className="font-display font-extrabold text-fxink mt-0.5">
                      {primaryProduct.specs.noiseAndUse}
                    </dd>
                  </div>
                </dl>
              )}
              <a
                href={primaryLive.effectiveUrl}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                onClick={() =>
                  onAmazonClick(
                    primaryProduct,
                    "verdict",
                    primaryLive.effectiveUrl
                  )
                }
                className="btn btn-buy shine w-full text-sm !py-3.5"
              >
                <span>
                  🧊{" "}
                  {region === "ES" && primaryLive.hasLiveOffer
                    ? `Ver en Amazon.es (${primaryLive.effectivePrice})`
                    : primaryProduct.ctaLabel}
                </span>
                <span aria-hidden>↗</span>
              </a>
              {renderLegalFooter([primaryLive.fetchedAt], "light")}
            </div>
          </div>
        )}
      </section>
    );
  }

  // 2. VS VARIANT (Side-by-side duel on comparison articles)
  if (variant === "vs") {
    const rival = vsCompetitor || products[1];
    const contenders = [primaryProduct, rival];
    const contendersLive = contenders.map((c, i) =>
      resolveProductLive(c, i === 0)
    );

    return (
      <section
        aria-label="Comparativa de máquinas de hielo de sobremesa en Amazon"
        className="my-8 rounded-3xl border-2 border-[#38bdf8]/45 bg-gradient-to-br from-[#07111e] via-[#0b1c2c] to-[#081726] p-5 sm:p-7 text-white shadow-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#38bdf8]/20 px-3 py-1 text-xs font-extrabold text-[#bae6fd]">
              ⚖️ Comparativa: Precio · Capacidad · Tamaño · Ruido · {storeName}
            </span>
            <h2 className="mt-1.5 font-display text-lg sm:text-xl font-extrabold">
              Duelo de Máquinas de Hielo en Amazon: ¿Uso Diario o Reuniones en
              Casa?
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {renderViewToggle("dark")}
            <div className="inline-flex items-center gap-1 rounded-xl bg-white/10 p-1 border border-white/15 text-xs">
              <button
                type="button"
                onClick={() => changeRegion("US")}
                className={`rounded-lg px-2.5 py-1 font-bold transition cursor-pointer ${
                  region === "US"
                    ? "bg-amber-400 text-slate-950"
                    : "text-white/75 hover:text-white"
                }`}
              >
                🇺🇸 Amazon.com
              </button>
              <button
                type="button"
                onClick={() => changeRegion("ES")}
                className={`rounded-lg px-2.5 py-1 font-bold transition cursor-pointer ${
                  region === "ES"
                    ? "bg-amber-400 text-slate-950"
                    : "text-white/75 hover:text-white"
                }`}
              >
                🇪🇸 Amazon.es
              </button>
            </div>
          </div>
        </div>

        {viewMode === "table" ? (
          <>
            {renderComparisonTable(contenders, "dark")}
            {renderLegalFooter(
              contendersLive.map((l) => l.fetchedAt),
              "dark"
            )}
          </>
        ) : (
          <>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {contenders.map((prod, idx) => {
                const live = contendersLive[idx];
                return (
                  <div
                    key={prod.id + idx}
                    className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[0.06] p-5"
                  >
                    <div>
                      <span className="inline-block rounded-full bg-amber-400/20 px-2.5 py-1 text-[11px] font-extrabold text-amber-300">
                        {prod.badge}
                      </span>

                      <div className="mt-3 flex items-start gap-3.5">
                        <ProductMediaFrame
                          imageUrl={live.effectiveImage}
                          alt={prod.title}
                          categoryType={prod.categoryType}
                          boxClassName="h-20 w-20"
                          iconSize="md"
                        />
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-extrabold text-white leading-snug">
                            {prod.title}
                          </h3>
                          <p className="mt-1 text-xs text-white/75 leading-relaxed">
                            {prod.subtitle}
                          </p>
                        </div>
                      </div>

                      {renderLivePriceBlock(live, "dark")}
                      {idx === 0 && renderVariationsSelector("dark")}

                      {prod.specs && (
                        <div className="mt-3 grid grid-cols-1 gap-1.5 rounded-xl bg-black/25 p-2.5 text-[11px]">
                          <div>
                            <span className="text-white/60">
                              Hielo y Precio:{" "}
                            </span>
                            <strong className="text-sky-300">
                              {prod.specs.iceAndPrice}
                            </strong>
                          </div>
                          <div>
                            <span className="text-white/60">Capacidad: </span>
                            <strong className="text-emerald-300">
                              {prod.specs.capacity}
                            </strong>
                          </div>
                          <div>
                            <span className="text-white/60">Tamaño: </span>
                            <strong className="text-white">
                              {prod.specs.dimensions}
                            </strong>
                          </div>
                          <div>
                            <span className="text-white/60">Ruido y Uso: </span>
                            <strong className="text-amber-300">
                              {prod.specs.noiseAndUse}
                            </strong>
                          </div>
                        </div>
                      )}
                      <ul className="mt-3.5 space-y-1.5 text-xs text-white/85">
                        {prod.features.slice(0, 3).map((f, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-[#38bdf8] font-extrabold">
                              ✓
                            </span>
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <a
                      href={live.effectiveUrl}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      onClick={() =>
                        onAmazonClick(prod, `vs-${idx}`, live.effectiveUrl)
                      }
                      className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-3 text-xs sm:text-sm font-extrabold text-slate-950 transition hover:from-amber-300 hover:to-amber-400"
                    >
                      <span>
                        {region === "ES" && live.hasLiveOffer
                          ? `Ver en Amazon.es (${live.effectivePrice})`
                          : `${prod.ctaLabel} en ${shortStore}`}
                      </span>
                      <span aria-hidden>↗</span>
                    </a>
                  </div>
                );
              })}
            </div>
            {renderLegalFooter(
              contendersLive.map((l) => l.fetchedAt),
              "dark"
            )}
          </>
        )}
      </section>
    );
  }

  // 3. INLINE VARIANT (Mid-article high CTR card)
  if (variant === "inline") {
    const primaryLive = resolveProductLive(primaryProduct, true);
    return (
      <aside
        aria-label="Recomendación destacada de máquina de hielo en Amazon"
        className="my-9 rounded-2xl border-2 border-sky-400/70 bg-gradient-to-br from-[#f8fcff] via-[#f0f7fc] to-[#e0f2fe]/55 p-5 sm:p-6 shadow-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-3 py-1 text-xs font-extrabold text-sky-950 border border-sky-400/40">
            {primaryProduct.badge}
          </span>
          <div className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
            <span>Tienda:</span>
            <button
              type="button"
              onClick={() => changeRegion("US")}
              className={`px-1.5 py-0.5 rounded-full transition cursor-pointer ${
                region === "US"
                  ? "bg-[#0284c7] text-white font-extrabold"
                  : "hover:text-slate-900"
              }`}
              title={`Ver en Amazon Estados Unidos (${AMAZON_TAG_US})`}
            >
              🇺🇸 US
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => changeRegion("ES")}
              className={`px-1.5 py-0.5 rounded-full transition cursor-pointer ${
                region === "ES"
                  ? "bg-[#0284c7] text-white font-extrabold"
                  : "hover:text-slate-900"
              }`}
              title={`Ver en Amazon España (${AMAZON_TAG_ES})`}
            >
              🇪🇸 ES
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <ProductMediaFrame
              imageUrl={primaryLive.effectiveImage}
              alt={primaryProduct.title}
              categoryType={primaryProduct.categoryType}
              boxClassName="h-20 w-20"
              iconSize="md"
            />
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-extrabold text-fxink leading-snug">
                {primaryProduct.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[var(--muted)]">
                {primaryProduct.subtitle}
              </p>
              {renderLivePriceBlock(primaryLive, "light")}
            </div>
          </div>

          <div className="sm:shrink-0">
            <a
              href={primaryLive.effectiveUrl}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
              onClick={() =>
                onAmazonClick(
                  primaryProduct,
                  "inline",
                  primaryLive.effectiveUrl
                )
              }
              className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0284c7] to-[#0369a1] px-5 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:from-[#0369a1] hover:to-[#0284c7] hover:shadow-md"
            >
              <span>
                {region === "ES" && primaryLive.hasLiveOffer
                  ? `Ver en Amazon.es (${primaryLive.effectivePrice})`
                  : primaryProduct.ctaLabel}
              </span>
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                />
              </svg>
            </a>
          </div>
        </div>
        {region === "ES" &&
          primaryLive.hasLiveOffer &&
          renderLegalFooter([primaryLive.fetchedAt], "light")}
      </aside>
    );
  }

  // 4. SIDEBAR VARIANT (Sticky right column on desktop)
  if (variant === "sidebar") {
    const sidebarResolved = products
      .slice(0, 3)
      .map((p, i) => ({ prod: p, live: resolveProductLive(p, i === 0) }));
    return (
      <div className="rounded-2xl border-2 border-sky-400/70 bg-gradient-to-b from-[#f8fcff] to-[#f0f7fc] p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0369a1]">
            🧊 Top Máquinas en {shortStore}
          </span>
          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-white/90 px-2 py-0.5 rounded-full border border-slate-200">
            <button
              type="button"
              onClick={() => changeRegion("US")}
              className={`cursor-pointer ${
                region === "US" ? "text-[#0284c7] font-extrabold underline" : ""
              }`}
            >
              🇺🇸 US
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={() => changeRegion("ES")}
              className={`cursor-pointer ${
                region === "ES" ? "text-[#0284c7] font-extrabold underline" : ""
              }`}
            >
              🇪🇸 ES
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {sidebarResolved.map(({ prod, live }, idx) => (
            <div
              key={prod.id + idx}
              className="rounded-xl border border-[var(--line)] bg-white p-3.5 shadow-2xs"
            >
              <span className="inline-block rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-extrabold text-[#0369a1]">
                {prod.badge}
              </span>
              <div className="mt-2 flex items-start gap-2.5">
                {live.effectiveImage && (
                  <ProductMediaFrame
                    imageUrl={live.effectiveImage}
                    alt={prod.title}
                    categoryType={prod.categoryType}
                    boxClassName="h-14 w-14"
                    iconSize="sm"
                  />
                )}
                <div className="min-w-0">
                  <p className="font-display text-xs font-extrabold text-fxink leading-snug">
                    {prod.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--muted)] line-clamp-2">
                    {prod.subtitle}
                  </p>
                </div>
              </div>

              {region === "ES" && liveActive && live.hasLiveOffer && (
                <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
                  <span className="font-display text-sm font-extrabold text-slate-950">
                    {live.effectivePrice}
                  </span>
                  {live.effectiveListPrice &&
                    live.effectiveListPrice !== live.effectivePrice && (
                      <span className="text-[10px] line-through text-slate-400">
                        {live.effectiveListPrice}
                      </span>
                    )}
                  {typeof live.effectiveSavingsPct === "number" &&
                    live.effectiveSavingsPct > 0 && (
                      <span className="rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                        -{live.effectiveSavingsPct}%
                      </span>
                    )}
                  {live.effectiveOutOfStock ? (
                    <span className="text-[10px] font-bold text-amber-700">
                      ⚠️ Sin stock
                    </span>
                  ) : live.effectiveInStock ? (
                    <span className="text-[10px] font-bold text-emerald-700">
                      ✓ En stock
                    </span>
                  ) : null}
                </div>
              )}

              <a
                href={live.effectiveUrl}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                onClick={() =>
                  onAmazonClick(prod, `sidebar-${idx}`, live.effectiveUrl)
                }
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0284c7] px-3 py-2 text-xs font-extrabold text-white transition hover:bg-[#0369a1]"
              >
                <span>
                  {region === "ES" && live.hasLiveOffer
                    ? `Comprar en Amazon.es (${live.effectivePrice})`
                    : `Consultar precio en ${shortStore}`}
                </span>
                <span>→</span>
              </a>
            </div>
          ))}
        </div>
        {renderLegalFooter(
          sidebarResolved.map((r) => r.live.fetchedAt),
          "light"
        )}
      </div>
    );
  }

  // 5. SHOWCASE VARIANT (Full 3-product comparison grid)
  const showcaseResolved = products.map((p, i) => ({
    prod: p,
    live: resolveProductLive(p, i === 0),
  }));

  return (
    <section
      aria-label="Selección de máquinas de hielo de sobremesa recomendadas en Amazon"
      className="my-12 rounded-3xl border-2 border-sky-400/70 bg-gradient-to-br from-[#07111e] via-[#0b1c2c] to-[#081827] p-6 sm:p-8 text-white shadow-xl"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-400/20 px-3 py-1 text-xs font-extrabold text-sky-300">
            🧊 Selección Oficial HieloEnCasa.com · Disponible en {storeName}
          </span>
          <h2 className="mt-2.5 font-display text-xl sm:text-2xl font-extrabold text-white">
            {sectionTitle}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-white/75">
            {sectionSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
          {renderViewToggle("dark")}
          <div className="rounded-xl bg-white/10 p-1.5 border border-white/15 text-xs">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => changeRegion("US")}
                className={`rounded-lg px-2.5 py-1.5 font-bold transition cursor-pointer ${
                  region === "US"
                    ? "bg-amber-400 text-slate-950 shadow-2xs"
                    : "text-white/75 hover:text-white"
                }`}
              >
                🇺🇸 Amazon.com
              </button>
              <button
                type="button"
                onClick={() => changeRegion("ES")}
                className={`rounded-lg px-2.5 py-1.5 font-bold transition cursor-pointer ${
                  region === "ES"
                    ? "bg-amber-400 text-slate-950 shadow-2xs"
                    : "text-white/75 hover:text-white"
                }`}
              >
                🇪🇸 Amazon.es
              </button>
            </div>
          </div>
        </div>
      </div>

      {viewMode === "table" ? (
        <>
          {renderComparisonTable(products, "dark")}
          {renderLegalFooter(
            showcaseResolved.map((r) => r.live.fetchedAt),
            "dark"
          )}
        </>
      ) : (
        <>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {showcaseResolved.map(({ prod: product, live }, index) => {
              const isFeatured = index === 0;

              return (
                <div
                  key={product.id + index}
                  className={`flex flex-col justify-between rounded-2xl p-5 transition ${
                    isFeatured
                      ? "border-2 border-amber-400 bg-gradient-to-b from-sky-500/15 via-white/[0.06] to-white/[0.04] shadow-lg"
                      : "border border-white/15 bg-white/[0.05] hover:border-sky-400/50"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                          isFeatured
                            ? "bg-amber-400 text-slate-950"
                            : "bg-white/10 text-sky-300"
                        }`}
                      >
                        {product.badge}
                      </span>
                    </div>

                    <div className="mt-3.5">
                      <ProductMediaFrame
                        imageUrl={live.effectiveImage}
                        alt={product.title}
                        categoryType={product.categoryType}
                        boxClassName="h-40 w-full p-3"
                        iconSize="md"
                      />
                    </div>

                    <h3 className="mt-3.5 font-display text-base sm:text-lg font-extrabold text-white leading-snug">
                      {product.title}
                    </h3>

                    <p className="mt-2 text-xs text-white/75 leading-relaxed">
                      {product.subtitle}
                    </p>

                    {renderLivePriceBlock(live, "dark")}
                    {isFeatured && renderVariationsSelector("dark")}

                    {product.specs && (
                      <div className="mt-3 rounded-xl bg-black/30 p-2.5 text-[11px] border border-white/10 space-y-1">
                        <div>
                          <span className="text-sky-300 font-bold">
                            🧊 Hielo y Precio:{" "}
                          </span>
                          <span className="text-white/90">
                            {product.specs.iceAndPrice}
                          </span>
                        </div>
                        <div className="pt-1 border-t border-white/10">
                          <span className="text-emerald-300 font-bold">
                            ⚡ Capacidad:{" "}
                          </span>
                          <span className="text-white/90">
                            {product.specs.capacity}
                          </span>
                        </div>
                        <div className="pt-1 border-t border-white/10">
                          <span className="text-sky-300 font-bold">
                            📏 Tamaño:{" "}
                          </span>
                          <span className="text-white/90">
                            {product.specs.dimensions}
                          </span>
                        </div>
                        <div className="pt-1 border-t border-white/10">
                          <span className="text-amber-300 font-bold">
                            🔇 Ruido y Uso:{" "}
                          </span>
                          <span className="text-white/85">
                            {product.specs.noiseAndUse}
                          </span>
                        </div>
                      </div>
                    )}

                    <ul className="mt-4 space-y-2 border-t border-white/10 pt-3.5 text-xs text-white/85">
                      {product.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-0.5 text-sky-400 font-bold">
                            ✓
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10">
                    <a
                      href={live.effectiveUrl}
                      target="_blank"
                      rel="nofollow sponsored noopener noreferrer"
                      onClick={() =>
                        onAmazonClick(
                          product,
                          `showcase-${index}`,
                          live.effectiveUrl
                        )
                      }
                      className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm font-extrabold transition ${
                        isFeatured
                          ? "bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 hover:from-amber-300 hover:to-amber-400 shadow-md"
                          : "bg-white/15 text-white hover:bg-amber-400 hover:text-slate-950"
                      }`}
                    >
                      <span>
                        {region === "ES" && live.hasLiveOffer
                          ? `Ver en Amazon.es (${live.effectivePrice})`
                          : product.ctaLabel}
                      </span>
                      <svg
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                        />
                      </svg>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
          {renderLegalFooter(
            showcaseResolved.map((r) => r.live.fetchedAt),
            "dark"
          )}
        </>
      )}
    </section>
  );
}
