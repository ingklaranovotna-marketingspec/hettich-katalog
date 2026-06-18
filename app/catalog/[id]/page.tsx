import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ProductImage } from "@/components/ProductImage";
import type { Metadata } from "next";

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function buildSeoDescription(product: {
  articleCs: string;
  articleEn: string;
  orderNo: number;
  material: string | null;
  finish: string | null;
  color: string | null;
  descriptionCs: string | null;
  descriptionEn: string | null;
}): string {
  const parts: string[] = [];
  const desc = product.descriptionCs || product.descriptionEn;
  if (desc) {
    const plain = stripHtml(desc).split("\n").map((l) => l.trim()).filter(Boolean);
    if (plain[0]) parts.push(plain[0]);
  }
  if (product.material) parts.push(`Materiál: ${product.material}`);
  if (product.finish) parts.push(`Povrch: ${product.finish}`);
  if (product.color) parts.push(`Barva: ${product.color}`);
  parts.push(`Artikl č. ${product.orderNo}`);
  return parts.join(" · ").slice(0, 160);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id: Number(id) },
    select: {
      orderNo: true,
      articleCs: true,
      articleEn: true,
      material: true,
      finish: true,
      color: true,
      descriptionCs: true,
      descriptionEn: true,
      imageFilename: true,
    },
  });
  if (!product) return {};

  const name = product.articleCs || product.articleEn;
  const description = buildSeoDescription(product as Parameters<typeof buildSeoDescription>[0]);

  return {
    title: `${name} – artikl ${product.orderNo} | Hettich Katalog`,
    description,
    openGraph: {
      title: `${name} | Hettich`,
      description,
      images: product.imageFilename
        ? [{ url: `/images/${product.imageFilename}`, alt: name }]
        : [],
      type: "website",
    },
    alternates: {
      canonical: `/catalog/${id}`,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id: Number(id) },
  });

  if (!product) notFound();

  const descriptionLines = product.descriptionCs
    ? stripHtml(product.descriptionCs)
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
    : product.descriptionEn
    ? stripHtml(product.descriptionEn)
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
    : [];

  const specs = [
    { label: "Číslo artiklu", value: String(product.orderNo) },
    { label: "Materiál", value: product.material },
    { label: "Povrchová úprava", value: product.finish },
    { label: "Barva", value: product.color },
    { label: "Status", value: product.status },
  ].filter((s) => s.value);

  const pdfs = [
    { label: "Montážní návod 1 (CS)", url: product.installPdf1Cs },
    { label: "Montážní návod 1 (EN)", url: product.installPdf1En },
    { label: "Montážní návod 2 (CS)", url: product.installPdf2Cs },
    { label: "Montážní návod 2 (EN)", url: product.installPdf2En },
  ].filter((p) => p.url);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.articleCs || product.articleEn,
    description: descriptionLines.join(" ") || undefined,
    sku: String(product.orderNo),
    mpn: String(product.orderNo),
    brand: { "@type": "Brand", name: "Hettich" },
    ...(product.material ? { material: product.material } : {}),
    ...(product.color ? { color: product.color } : {}),
    ...(product.imageFilename
      ? { image: `/images/${product.imageFilename}` }
      : {}),
    offers: {
      "@type": "Offer",
      availability: "https://schema.org/InStock",
      priceCurrency: "CZK",
    },
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="mb-6">
        <Link href="/catalog" className="text-sm text-blue-600 hover:underline">
          ← Zpět na katalog
        </Link>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
          {/* Image */}
          <div className="bg-gray-50 p-8 flex items-center justify-center border-b md:border-b-0 md:border-r border-gray-200">
            <ProductImage
              filename={product.imageFilename}
              alt={product.articleEn || ""}
              className="max-w-full max-h-64"
            />
          </div>

          {/* Info */}
          <div className="p-8">
            <p className="text-xs text-gray-400 mb-2">#{product.orderNo}</p>
            <h1 className="text-xl font-bold text-gray-900 mb-4 leading-snug">
              {product.articleCs || product.articleEn}
            </h1>

            {/* Specs */}
            <dl className="space-y-2 mb-6">
              {specs.map((spec) => (
                <div key={spec.label} className="flex gap-2 text-sm">
                  <dt className="text-gray-500 min-w-32">{spec.label}:</dt>
                  <dd className="text-gray-900 font-medium">{spec.value}</dd>
                </div>
              ))}
            </dl>

            {/* Akce */}
            <div className="flex flex-wrap gap-2 items-start">
              <a
                href={`/api/export-pdf?id=${product.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded hover:bg-blue-700"
              >
                Stáhnout PDF
              </a>
            </div>
          </div>
        </div>

        {/* Description */}
        {descriptionLines.length > 0 && (
          <div className="border-t border-gray-200 p-8">
            <h2 className="text-base font-semibold text-gray-900 mb-3">
              Popis produktu
            </h2>
            <ul className="space-y-1">
              {descriptionLines.map((line, i) => (
                <li key={i} className="text-sm text-gray-700 flex gap-2">
                  <span className="text-gray-400 mt-0.5">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Downloads */}
        {pdfs.length > 0 && (
          <div className="border-t border-gray-200 p-8">
            <h2 className="text-base font-semibold text-gray-900 mb-3">
              Montážní návody
            </h2>
            <div className="flex flex-wrap gap-3">
              {pdfs.map((pdf, i) => (
                <a
                  key={i}
                  href={pdf.url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50 text-gray-700"
                >
                  <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"/>
                  </svg>
                  {pdf.label}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* CAD links */}
        {(product.cadUrl3d || product.cadUrl2d) && (
          <div className="border-t border-gray-200 p-8">
            <h2 className="text-base font-semibold text-gray-900 mb-3">
              CAD data
            </h2>
            <div className="flex flex-wrap gap-3">
              {product.cadUrl3d && (
                <a
                  href={product.cadUrl3d}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50 text-gray-700"
                >
                  Stáhnout 3D (DWG/DXF)
                </a>
              )}
              {product.cadUrl2d && (
                <a
                  href={product.cadUrl2d}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50 text-gray-700"
                >
                  Stáhnout 2D (DXF)
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
