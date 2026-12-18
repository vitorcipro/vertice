export default function EscolaLoading() {
  return (
    <div className="mx-auto max-w-[1380px] space-y-5 animate-pulse">
      <div className="h-24 rounded-2xl bg-white/80 border border-slate-200" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="h-24 rounded-2xl bg-white/80 border border-slate-200" />
        <div className="h-24 rounded-2xl bg-white/80 border border-slate-200" />
        <div className="h-24 rounded-2xl bg-white/80 border border-slate-200" />
        <div className="h-24 rounded-2xl bg-white/80 border border-slate-200" />
      </div>
      <div className="h-72 rounded-2xl bg-white/80 border border-slate-200" />
    </div>
  );
}
