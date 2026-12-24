export function ScoreBadge({
  score,
  size = "sm",
}: {
  score: number;
  size?: "sm" | "lg";
}) {
  const tone =
    score >= 80
      ? "border-rose-200 bg-rose-50 text-rose-800"
      : score >= 50
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-slate-200 bg-slate-50 text-slate-700";
  const sizeClass =
    size === "lg"
      ? "min-w-16 px-3 py-2 text-lg"
      : "min-w-12 px-2 py-1 text-xs";

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border font-semibold ${sizeClass} ${tone}`}
      aria-label={`Lead score ${score}`}
    >
      {score}
    </span>
  );
}
