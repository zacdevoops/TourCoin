import Link from "next/link";
import { CarFront } from "lucide-react";

import { CarCard } from "@/components/cars/car-card";
import { CatalogControls } from "@/components/cars/catalog-controls";
import { ContactChoices } from "@/components/contact/contact-choices";
import { HomeSearch } from "@/components/home/home-search";
import { PICKUP_LOCATIONS } from "@/lib/booking/constants";
import { filterCatalog, paginate } from "@/lib/catalog/filter";
import { catalogSearchHref, type CatalogSearchValues } from "@/lib/catalog/params";
import type { Car } from "@/types/domain";

type CatalogViewProps = {
  cars: Car[];
  values: CatalogSearchValues;
  notices: string[];
  page: number;
  today: string;
  unavailable: boolean;
};

/**
 * The catalogue itself. Deliberately free of hooks so the same markup is used
 * for the prerendered HTML (first paint and crawlers) and for the hydrated,
 * URL-driven view.
 */
export function CatalogView({ cars, values, notices, page, today, unavailable }: CatalogViewProps) {
  const { cars: matching, count } = filterCatalog(cars, values);
  const { page: visible, currentPage, totalPages } = paginate(matching, page);
  const tripLocation = PICKUP_LOCATIONS.find((location) => location.slug === values.location)?.label;
  const hasTrip = Boolean(tripLocation && values.pickup);
  const hasFilters = Boolean(values.q || values.category || values.segment || values.fuel || values.transmission);

  return (
    <>
      {notices.length ? (
        <div className="mt-8 border border-black/10 bg-white p-5 text-sm text-charcoal" role="status">
          <ul className="space-y-1.5">
            {notices.map((notice) => (
              <li key={notice} className="font-semibold">{notice}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {hasTrip ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 py-5 text-sm">
          <p className="font-semibold text-charcoal">
            {tripLocation} · {formatFrDate(values.pickup!)}
            {values.return ? ` → ${formatFrDate(values.return)}` : ""}
          </p>
          <Link href="/cars" className="font-extrabold text-stone underline underline-offset-4">
            Modifier le départ
          </Link>
        </div>
      ) : (
        <div className="py-10 sm:py-12">
          <HomeSearch
            today={today}
            heading="Votre recherche"
            caption="Lieu, date de départ et date de retour obligatoires"
            initialValues={{
              location: values.location,
              pickup: values.pickup,
              return: values.return,
            }}
          />
        </div>
      )}

      {unavailable ? (
        <div className="border border-black/10 bg-white p-8 text-stone">
          <p>Le catalogue est momentanément indisponible. Notre équipe reste joignable.</p>
          <ContactChoices className="mt-5" />
        </div>
      ) : (
        <>
          <section className="border-b border-black/10 py-7" aria-label="Filtres du catalogue">
            <CatalogControls values={values} />
          </section>

          <div className="flex flex-col justify-between gap-3 py-7 text-sm text-stone sm:flex-row sm:items-center">
            <p>
              <strong className="text-2xl text-charcoal">{count}</strong>{" "}
              véhicule{count === 1 ? "" : "s"}
              {hasFilters ? " pour votre recherche" : " actuellement proposés"}
            </p>
            {hasFilters ? (
              <Link
                href={catalogSearchHref({ location: values.location, pickup: values.pickup, return: values.return })}
                className="font-extrabold text-charcoal underline underline-offset-4"
              >
                Effacer les filtres
              </Link>
            ) : null}
          </div>

          {visible.length ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {visible.map((car, index) => (
                <CarCard
                  key={car.id}
                  car={car}
                  priority={index === 0}
                  tripSearch={{ location: values.location, pickup: values.pickup, return: values.return }}
                />
              ))}
            </div>
          ) : (
            <div className="border-y border-black/10 py-20 text-center">
              <CarFront className="mx-auto size-9 text-stone" aria-hidden="true" />
              <h2 className="mt-4 font-display text-3xl font-semibold">Aucun véhicule pour ces critères</h2>
              <p className="mx-auto mt-3 max-w-lg text-stone">
                Élargissez la recherche ou choisissez une autre catégorie.
              </p>
              <Link
                href={catalogSearchHref({ location: values.location, pickup: values.pickup, return: values.return })}
                className="mt-6 inline-flex min-h-11 items-center rounded-sm bg-charcoal px-5 font-extrabold text-white"
              >
                Voir tous les véhicules
              </Link>
            </div>
          )}

          {totalPages > 1 ? (
            <nav className="mt-12 flex justify-center gap-2" aria-label="Pagination">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => (
                <Link
                  key={number}
                  href={catalogSearchHref(values, number)}
                  aria-current={number === currentPage ? "page" : undefined}
                  className={`flex size-11 items-center justify-center border text-sm font-bold ${number === currentPage ? "border-charcoal bg-charcoal text-white" : "border-black/15 bg-white"}`}
                >
                  {number}
                </Link>
              ))}
            </nav>
          ) : null}
        </>
      )}
    </>
  );
}

function formatFrDate(iso: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${iso}T12:00:00`));
}
