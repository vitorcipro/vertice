export default function ProfissionalLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-5 animate-pulse">
      <div className="h-10 w-64 rounded-xl bg-[#D7D9D1]" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="h-24 rounded-2xl bg-[#D7D9D1]" />
        <div className="h-24 rounded-2xl bg-[#D7D9D1]" />
        <div className="h-24 rounded-2xl bg-[#D7D9D1]" />
      </div>
      <div className="h-[470px] rounded-2xl bg-[#D7D9D1]" />
    </div>
  );
}
