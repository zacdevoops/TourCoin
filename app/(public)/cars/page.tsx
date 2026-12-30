import type { Metadata } from "next";
import { Suspense } from "react";

import { CatalogBrowser } from "@/components/cars/catalog-browser";
import { CatalogView } from "@/components/cars/catalog-view";
import { casablancaCalendarDate } from "@/lib/booking/datetime";
import { getFleet } from "@/lib/fleet/queries";

export const metadata: Metadata = {
  title: "Nos voitures",
  description: "Découvrez les voitures disponibles à la location au Maroc.",
  alternates: { canonical: "/cars" },
};

// The fleet changes when the admin publishes a car, not per visitor.
// A static page (ISR) means the catalogue is served from the CDN instead of
// waking a serverless function on every visit.
export const revalidate = 300;

export default async function CarsPage() {
  const { cars, unavailable } = await getFleet();
  const today = casablancaCalendarDate();

  return (
    <div className="min-h-screen bg-paper pb-24 pt-32 text-charcoal sm:pt-36">
      <div className="container-shell">
        <header className="border-b border-black/10 pb-10">
          <p className="eyebrow">La flotte Tourcoin</p>
          <h1 className="mt-3 font-display text-5xl font-semibold leading-none sm:text-6xl">Nos voitures</h1>
          <p className="mt-4 max-w-2xl leading-7 text-stone">
            Comparez les formats, les équipements essentiels et le tarif journalier en un regard.
          </p>
        </header>

        <Suspense
          fallback={
            <CatalogView
              cars={cars}
              values={{}}
              notices={[]}
              page={1}
              today={today}
              unavailable={unavailable}
            />
          }
        >
          <CatalogBrowser cars={cars} unavailable={unavailable} today={today} />
        </Suspense>
      </div>
    </div>
  );
}
