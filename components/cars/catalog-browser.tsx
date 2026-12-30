"use client";

import { useSearchParams } from "next/navigation";

import { CatalogView } from "@/components/cars/catalog-view";
import { catalogInputNotices, sanitizeCatalogValues, type CatalogSearchValues } from "@/lib/catalog/params";
import type { Car } from "@/types/domain";

/**
 * Reads the filters from the URL on the client so the /cars route itself stays
 * static: the page is served from the CDN (no serverless invocation, no cold
 * start) and the grid re-renders instantly when a filter changes.
 */
export function CatalogBrowser({
  cars,
  unavailable,
  today,
}: {
  cars: Car[];
  unavailable: boolean;
  today: string;
}) {
  const searchParams = useSearchParams();
  const raw: CatalogSearchValues = {
    q: searchParams.get("q") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    segment: searchParams.get("segment") ?? undefined,
    fuel: searchParams.get("fuel") ?? undefined,
    transmission: searchParams.get("transmission") ?? undefined,
    sort: searchParams.get("sort") ?? undefined,
    location: searchParams.get("location") ?? undefined,
    pickup: searchParams.get("pickup") ?? undefined,
    return: searchParams.get("return") ?? undefined,
  };
  const values = sanitizeCatalogValues(raw);
  const notices = catalogInputNotices(raw, values);
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);

  return (
    <CatalogView
      cars={cars}
      values={values}
      notices={notices}
      page={page}
      today={today}
      unavailable={unavailable}
    />
  );
}
