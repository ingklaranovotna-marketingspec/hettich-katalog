import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Suspense } from "react";
import { ProductImage } from "@/components/ProductImage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Katalog kování Hettich | Závěsy, zásuvky, kování, CAD data",
  description:
    "Kompletní katalog kování Hettich – závěsy, systémy zásuvek, spojovací kování, nábytkové nožičky a další. Vyhledávejte podle názvu nebo čísla artiklu, filtrujte podle barvy a povrchu. PDF a CAD data ke stažení.",
  openGraph: {
    title: "Katalog kování Hettich",
    description:
      "Vyhledejte kování Hettich – závěsy, zásuvky, spojovací kování. PDF montážní návody a CAD výkresy.",
    type: "website",
  },
  alternates: { canonical: "/catalog" },
};

interface SearchParams {
  q?: string;
  color?: string;
  finish?: string;
  page?: string;
}

const PAGE_SIZE = 24;

async function getFilterOptions() {
  const [colors, finishes] = await Promise.all([
    prisma.product.findMany({
      where: { color: { not: null } },
      select: { color: true },
      distinct: ["color"],
      orderBy: { color: "asc" },
    }),
    prisma.product.findMany({
      where: { finish: { not: null } },
      select: { finish: true },
      distinct: ["finish"],
      orderBy: { finish: "asc" },
    }),
  ]);
  return {
    colors: colors.map((c) => c.color!).filter(Boolean),
    finishes: finishes.map((f) => f.finish!).filter(Boolean),
  };
}

async function CatalogContent({ searchParams }: { searchParams: SearchParams }) {
  const page = Math.max(1, Number(searchParams.page) || 1);
  const skip = (page - 1) * PAGE_SIZE;

  const q = searchParams.q?.trim();
  const qAsNumber = q && !isNaN(Number(q)) ? Number(q) : null;

  const where = {
    ...(q
      ? {
          OR: [
            { articleEn: { contains: q } },
            { articleCs: { contains: q } },
            ...(qAsNumber !== null ? [{ orderNo: qAsNumber }] : []),
          ],
        }
      : {}),
    ...(searchParams.color ? { color: searchParams.color } : {}),
    ...(searchParams.finish ? { finish: searchParams.finish } : {}),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: PAGE_SIZE,
      orderBy: { orderNo: "asc" },
      select: {
        id: true,
        orderNo: true,
        articleCs: true,
        articleEn: true,
        color: true,
        finish: true,
        imageFilename: true,
      },
    }),
    prisma.product.count({ where }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const buildUrl = (params: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { ...searchParams, ...params };
    Object.entries(merged).forEach(([k, v]) => {
      if (v) p.set(k, v);
    });
    return `/catalog?${p.toString()}`;
  };

  return (
    <>
      <div className="mb-2 text-sm text-gray-500">
        Celkem: <strong>{total}</strong> produktů
        {total > 0 && (
          <span className="ml-2">
            — strana {page} z {totalPages}
          </span>
        )}
      </div>

      {products.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          Žádné produkty nenalezeny.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <div key={product.id} className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition-shadow group flex flex-col">
              <Link href={`/catalog/${product.id}`} className="flex-1">
                <div className="aspect-square rounded mb-3 overflow-hidden">
                  <ProductImage
                    filename={product.imageFilename}
                    alt={product.articleEn || ""}
                    className="w-full h-full"
                  />
                </div>
                <p className="text-xs text-gray-400 mb-1">#{product.orderNo}</p>
                <p className="text-sm font-medium text-gray-900 group-hover:text-blue-600 line-clamp-2">
                  {product.articleCs || product.articleEn}
                </p>
                {product.color && (
                  <p className="text-xs text-gray-500 mt-1">{product.color}</p>
                )}
              </Link>
            </div>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex gap-2 mt-8 justify-center flex-wrap">
          {page > 1 && (
            <Link
              href={buildUrl({ page: String(page - 1) })}
              className="px-3 py-1.5 text-sm border rounded hover:bg-gray-100"
            >
              ← Předchozí
            </Link>
          )}
          {Array.from({ length: Math.min(totalPages, 10) }, (_, i) => {
            const p = i + 1;
            return (
              <Link
                key={p}
                href={buildUrl({ page: String(p) })}
                className={`px-3 py-1.5 text-sm border rounded ${
                  p === page
                    ? "bg-blue-600 text-white border-blue-600"
                    : "hover:bg-gray-100"
                }`}
              >
                {p}
              </Link>
            );
          })}
          {page < totalPages && (
            <Link
              href={buildUrl({ page: String(page + 1) })}
              className="px-3 py-1.5 text-sm border rounded hover:bg-gray-100"
            >
              Další →
            </Link>
          )}
        </div>
      )}
    </>
  );
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const { colors, finishes } = await getFilterOptions();

  const buildUrl = (newParams: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { ...params, ...newParams, page: "1" };
    Object.entries(merged).forEach(([k, v]) => {
      if (v) p.set(k, v);
    });
    return `/catalog?${p.toString()}`;
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        Katalog produktů
      </h1>

      {/* Filters */}
      <form method="GET" action="/catalog" className="bg-white rounded-lg border border-gray-200 p-4 mb-6 flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-48">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Hledat
          </label>
          <input
            type="text"
            name="q"
            defaultValue={params.q}
            placeholder="Název nebo číslo artiklu..."
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm text-gray-900 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="min-w-40">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Barva
          </label>
          <select
            name="color"
            defaultValue={params.color}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Všechny barvy</option>
            {colors.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-40">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Povrch
          </label>
          <select
            name="finish"
            defaultValue={params.finish}
            className="w-full border border-gray-300 rounded px-3 py-2 text-sm text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Všechny povrchy</option>
            {finishes.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded hover:bg-blue-700"
        >
          Filtrovat
        </button>

        {(params.q || params.color || params.finish) && (
          <a
            href="/catalog"
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
          >
            Zrušit filtry
          </a>
        )}
      </form>

      <Suspense fallback={<div className="text-center py-16 text-gray-400">Načítám...</div>}>
        <CatalogContent searchParams={params} />
      </Suspense>
    </div>
  );
}
