import React, { useState } from 'react';
import { ProductCategory } from '../types/optical';

interface CatalogVisualProps {
  imageUrl?: string;
  category: ProductCategory;
  name: string;
  className?: string;
}

export const CatalogVisual: React.FC<CatalogVisualProps> = ({
  imageUrl,
  category,
  name,
  className = 'h-24 w-full',
}) => {
  const [imgError, setImgError] = useState(false);

  if (imageUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-slate-100/90 text-slate-600 ${className}`}
      aria-label={name}
    >
      {category === 'Prescription Lenses' && (
        <svg viewBox="0 0 120 72" className="h-14 w-24 text-sky-800/80" fill="none">
          <circle cx="42" cy="36" r="22" stroke="currentColor" strokeWidth="1.5" fill="white" fillOpacity="0.7" />
          <path d="M32 24C36 20 42 19 48 21" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
          <path d="M74 14C86 24 86 48 74 58C80 46 80 26 74 14Z" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.4" />
          <line x1="65" y1="36" x2="96" y2="36" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
        </svg>
      )}
      {category === 'Contact Lenses' && (
        <svg viewBox="0 0 120 72" className="h-14 w-24 text-sky-700/80" fill="none">
          <ellipse cx="44" cy="40" rx="18" ry="8" stroke="currentColor" strokeWidth="1.5" fill="white" fillOpacity="0.7" />
          <path d="M26 40C26 27 34 21 44 21C54 21 62 27 62 40" stroke="currentColor" strokeWidth="1.5" />
          <ellipse cx="78" cy="40" rx="18" ry="8" stroke="currentColor" strokeWidth="1.5" fill="white" fillOpacity="0.7" />
          <path d="M60 40C60 27 68 21 78 21C88 21 96 27 96 40" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      )}
      {(category === 'Frames' || category === 'Sunglasses') && (
        <svg viewBox="0 0 120 72" className="h-14 w-24 text-slate-700" fill="none">
          <rect x="18" y="24" width="34" height="24" rx="8" stroke="currentColor" strokeWidth="2" />
          <rect x="68" y="24" width="34" height="24" rx="8" stroke="currentColor" strokeWidth="2" />
          <path d="M52 33C56 30 64 30 68 33" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M18 30L10 28M102 30L110 28" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      {category === 'Accessories' && (
        <svg viewBox="0 0 120 72" className="h-14 w-24 text-slate-600" fill="none">
          <rect x="48" y="20" width="24" height="36" rx="4" stroke="currentColor" strokeWidth="1.5" fill="white" fillOpacity="0.8" />
          <rect x="53" y="13" width="14" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M52 33H68M52 40H64" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
        </svg>
      )}
    </div>
  );
};
