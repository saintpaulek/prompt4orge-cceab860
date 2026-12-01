import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Check, ChevronDown, ChevronsUpDown, Clipboard, ExternalLink, LockKeyhole, Search, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { useSupabaseAuth } from "@/contexts/SupabaseAuthContext";
import { trpc } from "@/lib/trpc";
import { trackProductEvent } from "@/lib/productAnalytics";
import { copyText } from "@/lib/copyText";
import { createLibraryCategoryGroups, displayCategoryName, getLibraryCategoryValues, normalizeLibraryCategoryFilter } from "@/lib/categoryTaxonomy";

export const LIBRARY_CATEGORIES = ["SMM", "VA Tasks", "Customer Service", "Automation Logic", "SEO", "Email Marketing", "Sales & Copywriting", "Content Strategy", "Image Generation", "Video & Shorts", "Blogging & Articles", "Ecommerce & Product", "Freelancing & Clients", "Branding & Identity", "Ads & Paid Media", "ChatGPT Productivity", "Business & Strategy", "Education & Learning", "Personal Development", "Finance & Admin", "Banking & Fintech Engagement", "Nigeria Business Growth & WhatsApp", "Email Marketing & Sequences", "SEO & Content Optimization", "Finance, Accounting & Admin", "Personal Development & Productivity", "HR / Recruitment & People Ops", "WhatsApp / Messaging Business", "Legal / Contracts & Compliance", "Real Estate", "Agency / Client Management", "Healthcare / Wellness"] as const;
export const LIBRARY_FILTER_GROUPS = createLibraryCategoryGroups(LIBRARY_CATEGORIES);

type AccessFilter = "ALL" | "FREE" | "LOCKED";
type CatalogSort = "NEWEST" | "OLDEST" | "POPULAR";
type CatalogPrompt = { id: string; title: string; category: string; role: string; tags: string; access: "FREE" | "LOCKED"; promptBody: string };
type CatalogSnapshot = { filterKey: string; items: CatalogPrompt[]; total: number };
export const CATALOG_SKELETON_COUNT = 6;
export const getCatalogRetryLabel = (isFetching: boolean) => isFetching ? "Retrying…" : "Retry catalog";
export const getCatalogDisplayState = ({ isLoading, isError, itemCount }: { isLoading: boolean; isError: boolean; itemCount: number }) => isLoading && itemCount === 0 ? "loading" : isError && itemCount === 0 ? "error" : itemCount > 0 ? "results" : "empty";
export const buildCatalogInput = (search: string, category: string, access: AccessFilter, sort: CatalogSort = "NEWEST", offset = 0) => {
  const categoryValues = getLibraryCategoryValues(category, LIBRARY_FILTER_GROUPS);
  return {
    search: search.trim() || undefined,
    ...(categoryValues.length === 1 ? { category: categoryValues[0] } : {}),
    ...(categoryValues.length > 1 ? { categories: categoryValues } : {}),
    access,
    sort,
    limit: 60,
    offset,
  };
};
export const getRetryFeedback = (success: boolean, itemCount = 0) => success ? { title: "Catalog refreshed", description: `${itemCount} prompts loaded on this page.` } : { title: "Catalog refresh failed", description: "Check your connection and try again." };
export const LIBRARY_BUILDER_TRANSFER_KEY = "promptforge-library-transfer";
export type LibraryPromptActionItem = { id: string; title: string; category: string; promptBody: string; access: "FREE" | "LOCKED" };
export const buildLibraryTransfer = (item: LibraryPromptActionItem) => ({ title: item.title, category: item.category, promptBody: item.promptBody });
export const getLibraryActionLabel = (action: "copy" | "builder", locked: boolean) => locked ? "Unlock to use" : action === "copy" ? "Copy" : "Customize in Builder";

export function CatalogSkeleton() {
  return <div className="library-grid live-library-grid catalog-skeleton" aria-label="Loading prompt catalog" aria-busy="true">{Array.from({ length: CATALOG_SKELETON_COUNT }, (_, index) => <article className="library-card skeleton-card" key={index}><div className="skeleton-line skeleton-stamp"/><div className="skeleton-line skeleton-meta"/><div className="skeleton-line skeleton-title"/><div className="skeleton-line skeleton-copy"/><div className="skeleton-line skeleton-copy short"/><div className="skeleton-line skeleton-action"/></article>)}</div>;
}

export function CatalogErrorState({ isFetching, onRetry, compact = false }: { isFetching: boolean; onRetry: () => void | Promise<void>; compact?: boolean }) {
  return <div className={`catalog-empty catalog-error${compact ? " catalog-error-compact" : ""}`} role="alert"><BookOpen size={compact ? 18 : 28}/><strong>{compact ? "Could not refresh these results." : "Catalog unavailable."}</strong><span>{compact ? "Your last loaded results are still here. Try again when your connection is ready." : "The prompt catalog did not respond. Your search and filters are kept; retry to check again."}</span><button className="card-action retry-catalog" onClick={onRetry} disabled={isFetching} aria-busy={isFetching}>{getCatalogRetryLabel(isFetching)} <ArrowRight size={14}/></button></div>;
}

export function CatalogEmptyState({ hasFilters, onClear }: { hasFilters: boolean; onClear: () => void }) {
  return <div className="catalog-empty catalog-no-results"><div className="empty-illustration" aria-hidden="true"><svg viewBox="0 0 120 100" role="presentation"><path d="M16 76h88"/><path d="M24 76V28h72v48"/><path d="M33 40h54M33 51h54M33 62h31"/><path d="m80 60 11 11-11 11-11-11 11-11Z"/><path d="m80 65 0 12"/></svg></div><strong>{hasFilters ? "No prompts match these filters." : "No prompts are available right now."}</strong><span>{hasFilters ? "Try another keyword or clear the active filters." : "The catalog returned no items. Check back later."}</span>{hasFilters && <button className="card-action" onClick={onClear}>Clear filters <X size={14}/></button>}</div>;
}

export default function PromptLibrary() {
  const { user } = useSupabaseAuth();
  const [, setLocation] = useLocation();
  const profile = trpc.profile.me.useQuery(undefined, { enabled: !!user, retry: false });
  const params = typeof window === "undefined" ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const [query, setQuery] = useState(() => params.get("search") ?? "");
  const [category, setCategory] = useState(() => normalizeLibraryCategoryFilter(params.get("category") ?? "ALL", LIBRARY_FILTER_GROUPS));
  const [access, setAccess] = useState<AccessFilter>("ALL");
  const [sort, setSort] = useState<CatalogSort>(() => {
    const requested = params.get("sort");
    return requested === "OLDEST" || requested === "POPULAR" ? requested : "NEWEST";
  });
  const [offset, setOffset] = useState(0);
  const [snapshot, setSnapshot] = useState<CatalogSnapshot>({ filterKey: "", items: [], total: 0 });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const filterKey = JSON.stringify({ search: query.trim(), category, access, sort });
  const input = useMemo(() => buildCatalogInput(query, category, access, sort, offset), [query, category, access, sort, offset]);
  const catalog = trpc.catalog.list.useQuery(input, { retry: 2, retryDelay: attempt => Math.min(800 * (attempt + 1), 2400), refetchOnMount: "always", refetchOnWindowFocus: true });
  const isUnlocked = profile.data?.isUnlocked === 1 || profile.data?.role === "admin";
  const snapshotMatches = snapshot.filterKey === filterKey;
  const items = snapshotMatches ? snapshot.items : (catalog.data?.items ?? []);
  const total = snapshotMatches && catalog.isError ? snapshot.total : (catalog.data?.total ?? (snapshotMatches ? snapshot.total : 0));
  const hasMore = items.length < total;
  const hasFilters = Boolean(query.trim()) || category !== "ALL" || access !== "ALL";
  const displayState = getCatalogDisplayState({ isLoading: catalog.isLoading, isError: catalog.isError, itemCount: items.length });

  useEffect(() => {
    setOffset(0);
    setExpandedId(null);
  }, [query, category, access, sort]);
  useEffect(() => {
    if (!catalog.data) return;
    setSnapshot(current => {
      if (offset === 0 || current.filterKey !== filterKey) return { filterKey, items: catalog.data!.items, total: catalog.data!.total };
      const merged = [...current.items, ...catalog.data!.items.filter(item => !current.items.some(existing => existing.id === item.id))];
      return { filterKey, items: merged, total: catalog.data!.total };
    });
  }, [catalog.data, filterKey, offset]);

  const clearFilters = () => { setOffset(0); setQuery(""); setCategory("ALL"); setAccess("ALL"); setSort("NEWEST"); };
  const copyPrompt = async (item: LibraryPromptActionItem) => {
    if (item.access === "LOCKED" && !isUnlocked) { toast.info("Unlock this prompt to copy it"); return; }
    const result = await copyText(item.promptBody);
    if (result === "copied") { setCopiedId(item.id); window.setTimeout(() => setCopiedId(current => current === item.id ? null : current), 1600); trackProductEvent("prompt_copy", { prompt_id: item.id, category: item.category, access: item.access }); toast.success("Prompt copied", { description: "The full prompt is ready to paste." }); }
    else toast.error("Copy unavailable", { description: "Your browser blocked clipboard access. Open the prompt and copy it manually." });
  };
  const useInBuilder = (item: LibraryPromptActionItem) => {
    if (item.access === "LOCKED" && !isUnlocked) { toast.info("Unlock this prompt to customize it"); return; }
    localStorage.setItem(LIBRARY_BUILDER_TRANSFER_KEY, JSON.stringify(buildLibraryTransfer(item)));
    trackProductEvent("prompt_use_in_builder", { prompt_id: item.id, category: item.category, access: item.access });
    toast.success("Prompt loaded into Builder", { description: "The prompt is editable as a starting brief." });
    setLocation("/");
  };
  const retryCatalog = async () => {
    const result = await catalog.refetch();
    if (result.isError) { const feedback = getRetryFeedback(false); toast.error(feedback.title, { description: feedback.description }); return; }
    const feedback = getRetryFeedback(true, result.data?.items.length ?? 0);
    toast.success(feedback.title, { description: feedback.description });
  };
  const categoryFilterLabel = LIBRARY_FILTER_GROUPS.find(item => item.id === category)?.label ?? "All categories";

  return <main className="simple-page library-data-page">
    <div className="page-intro editorial-intro library-intro"><div className="intro-side">PROMPT LIBRARY<br/><span>SEARCH & DISCOVERY</span></div><div><div className="eyebrow">PROMPT LIBRARY</div><h1>Find a useful starting point.</h1><p>Search by task, category, or access. Open a preview or customize a prompt in the Builder.</p></div></div>
    <section className="catalog-toolbar" aria-label="Search and filter the prompt library"><label className="search"><Search size={17}/><span className="visually-hidden">Search prompts</span><input value={query} onChange={event => { setOffset(0); setQuery(event.target.value); }} placeholder="Try ‘product launch’, ‘email sequence’, or ‘onboarding’" aria-label="Search prompts"/><span className="search-count" aria-live="polite">{catalog.isError ? (items.length ? "Last loaded view" : "Retry to check") : query ? `${items.length} loaded` : "Search"}</span>{query && <button className="clear-search" type="button" onClick={() => { setOffset(0); setQuery(""); }} aria-label="Clear search"><X size={15}/></button>}</label><label className="catalog-select"><span>Category</span><select value={category} onChange={event => { setOffset(0); setCategory(event.target.value); }}><option value="ALL">All categories</option>{LIBRARY_FILTER_GROUPS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select><ChevronDown size={15}/></label><label className="catalog-select sort-select"><span>Sort by</span><select value={sort} onChange={event => { setOffset(0); setSort(event.target.value as CatalogSort); }}><option value="NEWEST">Newest first</option><option value="OLDEST">Oldest first</option><option value="POPULAR">Member prompts first</option></select><ChevronsUpDown size={15}/></label></section>
    <div className="access-tabs" role="tablist" aria-label="Prompt access filter">{(["ALL", "FREE", "LOCKED"] as AccessFilter[]).map(item => <button key={item} id={`access-tab-${item.toLowerCase()}`} role="tab" aria-selected={access === item} tabIndex={access === item ? 0 : -1} className={access === item ? "active" : ""} onClick={() => { setOffset(0); setAccess(item); }}>{item === "ALL" ? "All prompts" : item === "FREE" ? "Free prompts" : "Lifetime access"}</button>)}</div>
    <div className="catalog-meta"><span>{displayState === "loading" ? "Loading prompts…" : displayState === "error" ? "Catalog unavailable" : catalog.isError ? "Showing last loaded results" : total ? `${items.length.toLocaleString()} of ${total.toLocaleString()} loaded` : `${items.length.toLocaleString()} shown`}</span><span>{isUnlocked ? "LIFETIME ACCESS" : "FREE PREVIEW"}</span></div>
    {displayState === "loading" ? <CatalogSkeleton/> : displayState === "error" ? <CatalogErrorState isFetching={catalog.isFetching} onRetry={retryCatalog}/> : <>
      {catalog.isError && items.length > 0 && <CatalogErrorState compact isFetching={catalog.isFetching} onRetry={retryCatalog}/>}
      {displayState === "results" ? <div className="library-grid live-library-grid">{items.map((item, index) => { const locked = item.access === "LOCKED" && !isUnlocked; const expanded = expandedId === item.id; const copied = copiedId === item.id; const actionItem: LibraryPromptActionItem = item; return <article className={locked ? "library-card locked-card" : "library-card"} key={item.id}><div className="card-stamp"><span>{locked ? "LIFETIME ACCESS" : item.access === "FREE" ? "FREE PROMPT" : "MEMBER PROMPT"}</span><span>PF-{item.id}</span></div><div className="card-meta"><span>{displayCategoryName(item.category)}</span><span>{String(index + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</span></div><h3>{item.title}</h3><p><strong>Intended use:</strong> {item.role}{item.tags ? <> <span className="catalog-card-tags">Tags: {item.tags}.</span></> : null}</p>{expanded && !locked && <pre className="catalog-prompt-preview">{item.promptBody}</pre>}<div className="card-bottom">{locked ? <Link href="/pricing" className="card-action">Get lifetime access <LockKeyhole size={14}/></Link> : <button className="card-action" onClick={() => setExpandedId(expanded ? null : item.id)}>{expanded ? "Hide prompt" : "Preview prompt"} <ArrowRight size={14}/></button>}<div className="library-card-actions" aria-label={`Actions for ${item.title}`}><button className={`card-action card-action-secondary${copied ? " copied" : ""}`} onClick={() => void copyPrompt(actionItem)} disabled={locked} title={getLibraryActionLabel("copy", locked)}>{copied ? <Check size={14}/> : <Clipboard size={14}/>} {copied ? "Copied" : getLibraryActionLabel("copy", locked)}</button><button className="card-action card-action-secondary" onClick={() => useInBuilder(actionItem)} disabled={locked} title={getLibraryActionLabel("builder", locked)}><ExternalLink size={14}/>{getLibraryActionLabel("builder", locked)}</button></div>{locked && <LockKeyhole size={16} className="lock"/>}</div></article>; })}</div> : <CatalogEmptyState hasFilters={hasFilters} onClear={clearFilters}/>}
    </>}
    {displayState === "results" && hasMore && <div className="catalog-load-more"><button className="card-action load-more" onClick={() => setOffset(items.length)} disabled={catalog.isFetching || catalog.isError} aria-busy={catalog.isFetching}>{catalog.isFetching ? "Loading more…" : "Load more prompts"} <ArrowRight size={14}/></button><span>{items.length.toLocaleString()} of {total.toLocaleString()} loaded</span></div>}
    <div className="catalog-footer"><span aria-live="polite">{catalog.isError ? (items.length ? "Refresh failed. The last successful results remain visible." : "Catalog request failed. Search and filters are unchanged.") : catalog.isFetching && offset > 0 ? "Loading more prompts…" : catalog.isFetching ? "Refreshing catalog…" : total ? `Showing ${items.length.toLocaleString()} of ${total.toLocaleString()} prompts.` : "The Library shows results returned by the catalog."}</span>{!user && <Link href="/auth" className="text-link">Sign in to save prompts <ArrowRight size={15}/></Link>}{category !== "ALL" && <span className="active-filter-note">Category: {categoryFilterLabel}</span>}</div>
  </main>;
}
