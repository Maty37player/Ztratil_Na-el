import Link from "next/link";
import { MapPin, ArrowUpRight } from "lucide-react";
import { PublicCase, dateLabel } from "@/lib/types";
import { ItemIcon } from "./ItemIcon";
export function CaseCard({
  item,
  onLocate,
  score,
}: {
  item: PublicCase;
  onLocate?: (id: string) => void;
  score?: number;
}) {
  return (
    <article className="case-card">
      <Link
        href={`/pripady/${item.id}`}
        className={`item-visual ${item.kind}`}
        aria-label={`Detail: ${item.title}`}
      >
        <ItemIcon item={item} size={54} />
        <span className={`badge ${item.kind}`}>
          {item.kind === "lost" ? "Ztraceno" : "Nalezeno"}
        </span>
      </Link>
      <div className="card-content">
        <div className="card-meta">
          {item.category}
          <span>{dateLabel(item.date)}</span>
        </div>
        <Link className="card-title" href={`/pripady/${item.id}`}>
          {item.title}
          <ArrowUpRight size={17} />
        </Link>
        <button
          className="location-button"
          onClick={() => onLocate?.(item.id)}
          disabled={!onLocate}
        >
          <MapPin size={14} />
          {item.location}
        </button>
        {score !== undefined && (
          <span className="match-score">Podobnost {score} / 100</span>
        )}
      </div>
    </article>
  );
}
