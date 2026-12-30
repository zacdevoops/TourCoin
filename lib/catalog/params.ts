import { isPickupLocationSlug, PICKUP_LOCATIONS } from "@/lib/booking/constants";
import {
  isReturnAfterDeparture,
  RETURN_DATE_AFTER_DEPARTURE_MESSAGE,
} from "@/lib/booking/datetime";
import {
  FUEL_TYPES,
  TRANSMISSIONS,
  isCarSegment,
  isProductCategory,
} from "@/types/domain";

export type CatalogSearchValues = {
  q?: string;
  category?: string;
  segment?: string;
  fuel?: string;
  transmission?: string;
  sort?: string;
  location?: string;
  pickup?: string;
  return?: string;
};

const catalogKeys = [
  "q",
  "category",
  "segment",
  "fuel",
  "transmission",
  "sort",
  "location",
  "pickup",
  "return",
] as const;

const SORT_OPTIONS = ["recommended", "price-asc", "price-desc", "newest"] as const;

export function catalogSearchHref(
  values: CatalogSearchValues,
  page = 1,
): string {
  const params = new URLSearchParams();
  for (const key of catalogKeys) {
    const value = values[key];
    if (value) params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/cars?${query}` : "/cars";
}

/**
 * Accepts the shapes a visitor can realistically produce: the native date
 * input value (2026-12-20), a hand-typed French date (20/12/2026, 20-12-2026),
 * a year-first date (2026/12/20) and a full ISO timestamp. Returns the
 * canonical YYYY-MM-DD form, or undefined when the value is not a real date.
 */
export function normalizeIsoDate(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const raw = value.trim();
  if (!raw) return undefined;

  const isoLike = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/);
  if (isoLike) return calendarDate(Number(isoLike[1]), Number(isoLike[2]), Number(isoLike[3]));

  const yearFirst = raw.match(/^(\d{4})[/.](\d{1,2})[/.](\d{1,2})$/);
  if (yearFirst) return calendarDate(Number(yearFirst[1]), Number(yearFirst[2]), Number(yearFirst[3]));

  const dayFirst = raw.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dayFirst) return calendarDate(Number(dayFirst[3]), Number(dayFirst[2]), Number(dayFirst[1]));

  return undefined;
}

function calendarDate(year: number, month: number, day: number): string | undefined {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return undefined;
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return undefined;
  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return undefined;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function foldLabel(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Accepts a slug (casablanca-airport), a label (Aéroport Mohammed V) or a
 * close variant of either, so a link built by hand or copied from a map
 * still resolves to a known pickup point.
 */
export function resolveLocationSlug(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const raw = value.trim();
  if (!raw) return undefined;
  if (isPickupLocationSlug(raw)) return raw;

  const needle = foldLabel(raw);
  if (!needle) return undefined;

  const bySlug = PICKUP_LOCATIONS.find((location) => foldLabel(location.slug) === needle);
  if (bySlug) return bySlug.slug;

  const byLabel = PICKUP_LOCATIONS.find((location) => foldLabel(location.label) === needle);
  if (byLabel) return byLabel.slug;

  const partial = PICKUP_LOCATIONS.filter((location) => foldLabel(location.label).includes(needle));
  return partial.length === 1 ? partial[0].slug : undefined;
}

export function completeTripSearch(values: CatalogSearchValues) {
  const location = resolveLocationSlug(values.location);
  const pickup = normalizeIsoDate(values.pickup);
  const returnDate = normalizeIsoDate(values.return);
  if (location && pickup && returnDate && isReturnAfterDeparture(pickup, returnDate)) {
    return { location, pickup, return: returnDate };
  }
  return {};
}

export function sanitizeCatalogValues(
  values: CatalogSearchValues,
): CatalogSearchValues {
  const segment = isCarSegment(values.segment) ? values.segment : undefined;
  const fuel = (FUEL_TYPES as readonly string[]).includes(values.fuel ?? "") ? values.fuel : undefined;
  const transmission = (TRANSMISSIONS as readonly string[]).includes(values.transmission ?? "")
    ? values.transmission
    : undefined;
  const sort = (SORT_OPTIONS as readonly string[]).includes(values.sort ?? "") ? values.sort : undefined;
  const q = values.q?.trim().slice(0, 80) || undefined;
  return {
    ...values,
    q,
    fuel,
    transmission,
    sort,
    category: segment ? undefined : isProductCategory(values.category) ? values.category : undefined,
    segment: segment === "suv_urbain" ? segment : undefined,
    location: resolveLocationSlug(values.location),
    pickup: normalizeIsoDate(values.pickup),
    return: normalizeIsoDate(values.return),
  };
}

/**
 * Explains, in the visitor's words, why a parameter that was in the URL did
 * not survive sanitising. Without this the catalogue silently ignores a
 * mistyped date or an unknown pickup point and looks broken.
 */
export function catalogInputNotices(
  raw: CatalogSearchValues,
  values: CatalogSearchValues,
): string[] {
  const notices: string[] = [];

  if (raw.pickup?.trim() && !values.pickup) {
    notices.push(
      `La date de départ « ${raw.pickup.trim()} » n’a pas été reconnue. Utilisez le calendrier ou le format 20/12/2026.`,
    );
  }
  if (raw.return?.trim() && !values.return) {
    notices.push(
      `La date de retour « ${raw.return.trim()} » n’a pas été reconnue. Utilisez le calendrier ou le format 20/12/2026.`,
    );
  }
  if (raw.location?.trim() && !values.location) {
    notices.push(
      `Le lieu de départ « ${raw.location.trim()} » n’a pas été reconnu. Choisissez un lieu dans la liste.`,
    );
  }
  if (values.pickup && values.return && !isReturnAfterDeparture(values.pickup, values.return)) {
    notices.push(RETURN_DATE_AFTER_DEPARTURE_MESSAGE);
  }

  return notices;
}
export type TripSearchValues = Pick<CatalogSearchValues, "location" | "pickup" | "return">;

export function tripSearchQuery(values: TripSearchValues): string {
  const safe = sanitizeCatalogValues(values);
  const params = new URLSearchParams();
  if (safe.location) params.set("location", safe.location);
  if (safe.pickup) params.set("pickup", safe.pickup);
  if (safe.pickup && safe.return && isReturnAfterDeparture(safe.pickup, safe.return)) {
    params.set("return", safe.return);
  }
  return params.toString();
}

export function withTripSearch(path: string, values?: TripSearchValues): string {
  if (!values) return path;
  const query = tripSearchQuery(values);
  if (!query) return path;
  return `${path}${path.includes("?") ? "&" : "?"}${query}`;
}
