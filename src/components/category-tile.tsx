import type { GameCategory } from "@/lib/types";

/** The lettered square that marks a category on the cards. */
export function CategoryTile({ category }: { category: GameCategory }) {
  return (
    <span
      aria-hidden
      data-category={category}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-xs border-2 border-foreground bg-category font-heading text-sm leading-none font-bold text-category-foreground"
    >
      {category[0]}
    </span>
  );
}
