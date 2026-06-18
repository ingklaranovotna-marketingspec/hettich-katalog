"use client";

import { useState } from "react";

interface ProductImageProps {
  filename: string | null;
  alt: string;
  className?: string;
}

function Placeholder({ className }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center bg-gray-100 ${className}`}>
      <svg
        className="w-12 h-12 text-gray-300 mb-1"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
      <span className="text-xs text-gray-400">Bez obrázku</span>
    </div>
  );
}

export function ProductImage({ filename, alt, className }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!filename || failed) {
    return <Placeholder className={className} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/images/${filename}`}
      alt={alt}
      className={`object-contain ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
