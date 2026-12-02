"use client";

interface VerticeLogoProps {
  variant?: "plain" | "badge";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-20 w-auto max-w-[204px]",
  md: "h-28 w-auto max-w-[300px]",
  lg: "h-40 w-auto max-w-[330px]",
};

export function VerticeLogo({
  variant = "plain",
  size = "md",
  className = "",
}: VerticeLogoProps) {
  const imgEl = (
    <img
      src="/vertice-logo.svg"
      alt="Vértice"
      className={`${SIZE_CLASSES[size]} select-none object-contain`}
    />
  );

  if (variant === "badge") {
    return (
      <div
        className={`inline-flex items-center justify-center rounded-2xl bg-white/95 px-3 py-1.5 shadow-md ring-1 ring-black/5 ${className}`}
      >
        {imgEl}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center justify-center bg-transparent ${className}`}>
      {imgEl}
    </div>
  );
}
