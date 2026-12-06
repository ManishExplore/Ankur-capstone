import { useState } from "react";
import { Sprout } from "lucide-react";

export function SproutMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="10" fill="#2563EB" />
      <path
        d="M18 27V15.5"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M18 16.5C18 11.8 13.8 9.2 9.8 10.2C9.3 14.3 12.6 17.8 18 16.5Z"
        fill="#FBBF24"
      />
      <path
        d="M18 19C18 13.6 22.8 10.8 26.8 12C27.1 16.5 23.4 20.1 18 19Z"
        fill="#34D399"
      />
    </svg>
  );
}

export function ResilientImage({
  src,
  alt,
  title,
  className = "",
}: {
  src: string;
  alt: string;
  title: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EFF6FF] text-[#2563EB] p-6 text-center ${className}`}
      >
        <Sprout className="w-8 h-8 mb-2 opacity-80" />
        <span className="text-sm font-medium text-[#0F172A]">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
