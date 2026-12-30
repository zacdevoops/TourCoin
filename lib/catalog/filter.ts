import { FUEL_TYPES, TRANSMISSIONS, isProductCategory, type Car } from "@/types/domain";

import type { CatalogSearchValues } from "./params";

export const CATALOG_PAGE_SIZE = 9;

const PUBLIC_CATEGORIES = ["economique", "compacte", "berline_routiere", "suv"] as const;

function isPublicCategory(category: string) {
  return (PUBLIC_CATEGORIES as readonly string[]).includes(category);
}

function matchesSearch(car: Car, needle: string) {
  const haystack = `${car.brand} ${car.model} ${car.name}`.toLocaleLowerCase("fr");
  return haystack.includes(needle);
}

function sortCars(cars: Car[], sort: string | undefined) {
  if (sort === "price-asc") {
    cars.sort((a, b) => (a.pricePerDay || Number.MAX_SAFE_INTEGER) - (b.pricePerDay || Number.MAX_SAFE_INTEGER));
    return;
  }
  if (sort === "price-desc") {
    cars.sort((a, b) => (b.pricePerDay || 0) - (a.pricePerDay || 0));
    return;
  }
  if (sort === "newest") {
    cars.sort((a, b) => b.year - a.year);
    return;
  }
  cars.sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0),
  );
}

/**
 * Applies the catalogue filters to an already-loaded fleet. Same rules the
 * server used to apply in SQL, kept in one place so the grid, the count and
 * the pagination can never disagree.
 */
export function filterCatalog(cars: Car[], values: CatalogSearchValues) {
  const needle = values.q?.trim().toLocaleLowerCase("fr") ?? "";
  const fuel = (FUEL_TYPES as readonly string[]).includes(values.fuel ?? "") ? values.fuel : undefined;
  const transmission = (TRANSMISSIONS as readonly string[]).includes(values.transmission ?? "")
    ? values.transmission
    : undefined;

  const filtered = cars.filter((car) => {
    if (values.segment === "suv_urbain") {
      if (car.segment !== "suv_urbain") return false;
    } else if (isProductCategory(values.category)) {
      if (car.category !== values.category) return false;
    } else if (!isPublicCategory(car.category)) {
      return false;
    }
    if (fuel && car.fuel !== fuel) return false;
    if (transmission && car.transmission !== transmission) return false;
    if (needle && !matchesSearch(car, needle)) return false;
    return true;
  });

  sortCars(filtered, values.sort);
  return { cars: filtered, count: filtered.length };
}

export function paginate<T>(items: T[], page: number, pageSize = CATALOG_PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const from = (currentPage - 1) * pageSize;
  return {
    page: items.slice(from, from + pageSize),
    currentPage,
    totalPages,
  };
}
