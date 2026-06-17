import { Star } from "lucide-react";
import { getRatingColor } from "@/lib/utils";

export default function RatingBadge({ rating }: { rating?: number }) {
  if (rating === undefined || rating === null || rating === 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm font-semibold bg-gray-100 text-gray-500">
        <Star className="w-3 h-3" /> N/A
      </span>
    );
  }
  const color = getRatingColor(rating);
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-sm font-semibold"
      style={{ backgroundColor: `${color}20`, color }}
    >
      <Star className="w-3 h-3 fill-current" />
      {rating.toFixed(1)}
    </span>
  );
}
