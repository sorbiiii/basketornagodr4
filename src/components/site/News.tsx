import { Link } from "@tanstack/react-router";

import type { NewsItem } from "@/data/club";
import { formatNewsDate } from "@/data/format";
import { cn } from "@/lib/utils";

export function NewsCard({
  item,
  size = "small",
  eager = false,
}: {
  item: NewsItem;
  size?: "large" | "small" | "row";
  eager?: boolean;
}) {
  return (
    <Link
      to="/news/$slug"
      params={{ slug: item.slug }}
      className={cn(
        "group relative isolate flex overflow-hidden bg-card focus-visible:outline-2 focus-visible:outline-ring",
        size === "row" ? "min-h-36 flex-row" : "flex-col",
        size === "large" && "h-full min-h-[420px] justify-end md:min-h-[560px]",
      )}
    >
      <div
        className={cn(
          "overflow-hidden",
          size === "large" && "absolute inset-0 -z-10",
          size === "small" && "aspect-3/2",
          size === "row" && "w-2/5 shrink-0",
        )}
      >
        <img
          src={item.image}
          alt=""
          width={1200}
          height={800}
          loading={eager ? "eager" : "lazy"}
          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />
        {size === "large" && (
          <div className="absolute inset-0 bg-linear-to-t from-background via-background/50 to-transparent" />
        )}
      </div>
      <div className={cn("min-w-0 p-5", size === "large" && "p-6 md:p-10", size === "row" && "flex flex-col justify-center")}>
        <div className="mb-3 flex flex-wrap items-center gap-3 text-xs">
          <span className="bg-primary px-2.5 py-1 font-display font-semibold uppercase tracking-widest text-primary-foreground">
            {item.category}
          </span>
          <time dateTime={item.date} className="text-muted-foreground">
            {formatNewsDate(item.date)}
          </time>
        </div>
        <h3
          className={cn(
            "font-bold transition-colors group-hover:text-primary",
            size === "large" ? "text-3xl sm:text-4xl md:text-5xl" : "text-xl md:text-2xl",
          )}
        >
          {item.title}
        </h3>
        {size !== "row" && (
          <p className={cn("mt-3 text-sm text-muted-foreground", size === "large" && "max-w-xl md:text-base")}>
            {item.excerpt}
          </p>
        )}
      </div>
      <span className="absolute bottom-0 left-0 h-1 w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100" />
    </Link>
  );
}
