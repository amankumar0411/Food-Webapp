import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * The ZAYKA brand mark: bold serif wordmark in brand crimson followed by a crimson dot.
 * Use this component everywhere the brand appears (desktop and mobile) so the identity stays identical.
 *
 *   <BrandLogo />              default size, links to the home page
 *   <BrandLogo size="sm" />    compact (mobile headers, footers)
 *   <BrandLogo size="lg" />    large (auth pages, hero areas)
 *
 * Colours are fixed on purpose (brand identity): crimson #C20019, hover #950010.
 */
const SIZES = {
  sm: { text: 'text-xl', dot: 'w-1.5 h-1.5' },
  md: { text: 'text-2xl', dot: 'w-2 h-2' },
  lg: { text: 'text-3xl', dot: 'w-2.5 h-2.5' },
};

export default function BrandLogo({ size = 'md', className = '', linkTo = '/' }) {
  const navigate = useNavigate();
  const s = SIZES[size] || SIZES.md;

  return (
    <a
      href={linkTo}
      aria-label="Zayka home"
      className={`group inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${className}`}
      // Bootstrap underlines every <a> in the link colour (blue); the brand mark never has an underline
      style={{ textDecoration: 'none' }}
      onClick={(e) => { e.preventDefault(); navigate(linkTo); }}
    >
      <span
        className={`${s.text} font-bold tracking-tighter uppercase font-serif text-[#C20019] group-hover:text-[#950010] transition-colors`}
        style={{ lineHeight: 1, textDecoration: 'none' }}
      >
        ZAYKA
      </span>
      <span className={`${s.dot} rounded-full bg-[#C20019] group-hover:bg-[#950010] transition-colors mb-1`}></span>
    </a>
  );
}

/** Slim top strip with the logo, for pages that have no header of their own (menus etc.). */
export function BrandBar({ className = '' }) {
  return (
    <div className={`w-full bg-[#FAF3E8] border-b border-[#E8E1D5] ${className}`}>
      <div className="max-w-[1440px] mx-auto px-4 lg:px-12 h-14 flex items-center justify-center lg:justify-start">
        <BrandLogo size="md" />
      </div>
    </div>
  );
}
