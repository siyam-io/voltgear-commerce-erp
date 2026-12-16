"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard, ProductCardData } from "@/components/shared/ProductCard";
import { Breadcrumb, Button, Input, Select, Checkbox, EmptyState } from "@/components/ui";

export interface CatalogFacets {
  categories: Array<{ slug: string; name: string; count: number }>;
  brands: Array<{ slug: string; name: string; count: number }>;
  connectors: string[];
}

export interface CatalogPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function ProductsCatalogClient({
  products,
  facets,
  pagination,
}: {
  products: ProductCardData[];
  facets: CatalogFacets;
  pagination: CatalogPagination;
}) {
  const router = useRouter();
  const sp = useSearchParams();

  const qParam = sp.get("q") || "";
  const categoryParam = sp.get("category") || "";
  const brandParam = sp.get("brand") || "";
  const connectorParam = sp.get("connector") || "";
  const minPriceParam = sp.get("minPrice") || "";
  const maxPriceParam = sp.get("maxPrice") || "";
  const inStockParam = sp.get("inStock") === "true";
  const flashParam = sp.get("flash") === "true";
  const sortParam = sp.get("sort") || "newest";

  const [searchInput, setSearchInput] = useState(qParam);
  const [minPriceInput, setMinPriceInput] = useState(minPriceParam);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPriceParam);

  useEffect(() => {
    setSearchInput(qParam);
    setMinPriceInput(minPriceParam);
    setMaxPriceInput(maxPriceParam);
  }, [qParam, minPriceParam, maxPriceParam]);

  const buildPageHref = useCallback(
    (targetPage: number) => {
      const next = new URLSearchParams(sp.toString());
      if (targetPage <= 1) next.delete("page");
      else next.set("page", String(targetPage));
      const qs = next.toString();
      return qs ? `/products?${qs}` : "/products";
    },
    [sp]
  );

  const updateParams = useCallback(
    (patch: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (!v) next.delete(k);
        else next.set(k, v);
      }
      if (resetPage) next.delete("page");
      const qs = next.toString();
      router.push(qs ? `/products?${qs}` : "/products", { scroll: false });
    },
    [router, sp]
  );

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({
      q: searchInput.trim() || null,
      minPrice: minPriceInput.trim() || null,
      maxPrice: maxPriceInput.trim() || null,
    });
  };

  const resetFilters = () => {
    setSearchInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
    router.push("/products", { scroll: false });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Products" }]} />
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            All Accessories &amp; Gadgets
          </h1>
          <p className="text-xs text-muted tabular-nums">
            Showing {products.length} of {pagination.total} hardware items (Page {pagination.page}{" "}
            of {pagination.totalPages})
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Select
            aria-label="Sort products"
            value={sortParam}
            onChange={(e) =>
              updateParams({ sort: e.target.value === "newest" ? null : e.target.value })
            }
            className="w-48"
            options={[
              { value: "newest", label: "Sort: Newest" },
              { value: "price_asc", label: "Price: Low to High" },
              { value: "price_desc", label: "Price: High to Low" },
              { value: "name_asc", label: "Name: A to Z" },
              { value: "top_rated", label: "Most Reviewed" },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Filter Sidebar */}
        <aside aria-label="Catalog filters" className="lg:col-span-3">
          <form
            onSubmit={handleFilterSubmit}
            className="rounded-lg border border-border bg-surface p-4 space-y-4 sticky top-24"
          >
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-primary">
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                Filters
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="text-[11px] text-muted hover:text-primary"
              >
                Reset
              </button>
            </div>

            <Input
              label="Search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Model, wattage, SKU..."
              leftIcon={<Search className="h-3.5 w-3.5" aria-hidden="true" />}
            />

            <Select
              label="Category"
              value={categoryParam}
              onChange={(e) => updateParams({ category: e.target.value || null })}
              options={[
                { value: "", label: "All Categories" },
                ...facets.categories.map((c) => ({
                  value: c.slug,
                  label: `${c.name} (${c.count})`,
                })),
              ]}
            />

            <Select
              label="Brand"
              value={brandParam}
              onChange={(e) => updateParams({ brand: e.target.value || null })}
              options={[
                { value: "", label: "All Brands" },
                ...facets.brands.map((b) => ({
                  value: b.slug,
                  label: `${b.name} (${b.count})`,
                })),
              ]}
            />

            <Select
              label="Connector / Port"
              value={connectorParam}
              onChange={(e) => updateParams({ connector: e.target.value || null })}
              options={[
                { value: "", label: "Any Connector" },
                ...facets.connectors.map((c) => ({ value: c, label: c })),
              ]}
            />

            <div className="grid grid-cols-2 gap-2">
              <Input
                label="Min Price"
                type="number"
                value={minPriceInput}
                onChange={(e) => setMinPriceInput(e.target.value)}
                placeholder="0"
              />
              <Input
                label="Max Price"
                type="number"
                value={maxPriceInput}
                onChange={(e) => setMaxPriceInput(e.target.value)}
                placeholder="20000"
              />
            </div>

            <div className="space-y-2 pt-1">
              <Checkbox
                label="In-Stock Only"
                checked={inStockParam}
                onChange={(e) => updateParams({ inStock: e.target.checked ? "true" : null })}
              />
              <Checkbox
                label="Active Flash Sale"
                checked={flashParam}
                onChange={(e) => updateParams({ flash: e.target.checked ? "true" : null })}
              />
            </div>

            <Button type="submit" size="sm" variant="outline" className="w-full">
              Apply Search &amp; Price
            </Button>
          </form>
        </aside>

        {/* Product Grid + Real Link Pagination */}
        <div className="lg:col-span-9 space-y-6">
          {products.length === 0 ? (
            <EmptyState
              title="No matching hardware found"
              description="Try clearing some filters or searching with another model name."
              action={
                <Button size="sm" onClick={resetFilters}>
                  Reset All Filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <nav
                  aria-label="Catalog pagination"
                  className="flex items-center justify-between border-t border-border pt-4 text-xs"
                >
                  <span className="text-muted tabular-nums">
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                  </span>
                  <div className="flex items-center gap-1.5">
                    {pagination.page > 1 ? (
                      <Link
                        href={buildPageHref(pagination.page - 1)}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-primary hover:bg-subtle transition-colors"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Previous
                      </Link>
                    ) : (
                      <span
                        aria-disabled="true"
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-subtle/50 px-3 text-xs font-medium text-muted opacity-60"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Previous
                      </span>
                    )}

                    {pagination.page < pagination.totalPages ? (
                      <Link
                        href={buildPageHref(pagination.page + 1)}
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-border-strong bg-surface px-3 text-xs font-medium text-primary hover:bg-subtle transition-colors"
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span
                        aria-disabled="true"
                        className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-subtle/50 px-3 text-xs font-medium text-muted opacity-60"
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
