"use client";

interface VerticeLogoProps {
  variant?: "plain" | "badge";
  size?: "sm" | "md" | "lg";
  withSlogan?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-20 w-auto max-w-[204px]",
  md: "h-28 w-auto max-w-[300px]",
  lg: "h-40 w-auto max-w-[330px]",
};

const SLOGAN_SIZE_CLASSES = {
  sm: "h-auto w-full max-w-[240px]",
  md: "h-auto w-full max-w-[310px]",
  lg: "h-auto w-full max-w-[350px]",
};

export function VerticeLogo({
  variant = "plain",
  size = "md",
  withSlogan = false,
  className = "",
}: VerticeLogoProps) {
  const src = withSlogan
    ? "/vertice-logo-slogan-transparente.svg"
    : "/vertice-logo.svg";

  const sizeClass = withSlogan ? SLOGAN_SIZE_CLASSES[size] : SIZE_CLASSES[size];

  const imgEl = (
    <img
      src={src}
      alt="Vértice — Apoio inclusivo que conecta escola e família"
      className={`${sizeClass} select-none object-contain`}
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
