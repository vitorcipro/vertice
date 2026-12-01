export function FeedbackMessage({
  type,
  children,
}: {
  type: "error" | "success";
  children: string;
}) {
  const isError = type === "error";

  return (
    <p
      role={isError ? "alert" : "status"}
      className={
        isError
          ? "rounded-lg border border-[#f0c7c2] bg-[#fdeeee] px-3.5 py-3 text-sm leading-relaxed text-[#8d2118]"
          : "rounded-lg border border-[#b7e0c8] bg-[#e8f6ee] px-3.5 py-3 text-sm leading-relaxed text-[#0e5c38]"
      }
    >
      {children}
    </p>
  );
}
