import React, { useState } from 'react';

export const HOSPITAL_LOGO_SRC: string | null = '/assets/aistudio/images_a9f99b29.jpg';

interface HospitalLogoProps {
  className?: string;
}

export function HospitalLogo({ className = 'w-9 h-9' }: HospitalLogoProps) {
  const [imgError, setImgError] = useState(false);

  if (HOSPITAL_LOGO_SRC && !imgError) {
    return (
      <span
        className={`${className} rounded-full bg-white ring-1 ring-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden`}
      >
        <img
          src={HOSPITAL_LOGO_SRC}
          alt="โลโก้โรงพยาบาลสมเด็จพระเจ้าตากสินมหาราช"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`${className} rounded-xl bg-[#0D7A6E] text-white flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5"
      >
        <path d="M3 21h18" />
        <path d="M5 21V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14" />
        <path d="M9 21v-4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4" />
        <path d="M12 8.5v4" />
        <path d="M10 10.5h4" />
      </svg>
    </span>
  );
}
