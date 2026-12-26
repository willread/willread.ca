/** Game of the Year data and layout helpers. The lists live in content/gaming/goty.json. */

export interface GotyGame {
  title: string;
  platform: string;
  score: number | string; // a string (e.g. "???") is shown as written
}

export interface GotyCategory {
  category: string;
  disappointment?: boolean;
  games: GotyGame[]; // the first game is the winner
}

export type GotyData = Record<string, GotyCategory[]>;

/** Years newest first. */
export function gotyYears(data: GotyData): number[] {
  return Object.keys(data).map(Number).sort((a, b) => b - a);
}

export function formatScore(score: number | string): string {
  return typeof score === "number" ? score.toFixed(1) : score;
}

/** Rough height of a category box, in rows. */
function boxRows({ games }: GotyCategory): number {
  const wrapped = games.filter((g) => g.title.length > 24).length;
  return 3.4 + Math.max(1, games.length) + wrapped * 0.8;
}

/** Split categories into columns of the most even height, keeping their order. */
export function splitColumns(categories: GotyCategory[], count: number): GotyCategory[][] {
  if (categories.length === 0) return [];
  const rows = categories.map(boxRows);
  const sum = (from: number, to?: number) => rows.slice(from, to).reduce((a, b) => a + b, 0);
  let best = { height: Infinity, cuts: [categories.length] };

  const walk = (from: number, left: number, cuts: number[], tallest: number) => {
    if (left === 1) {
      const height = Math.max(tallest, sum(from));
      if (height < best.height) best = { height, cuts: [...cuts, categories.length] };
      return;
    }
    for (let cut = from + 1; cut <= categories.length - left + 1; cut++) {
      walk(cut, left - 1, [...cuts, cut], Math.max(tallest, sum(from, cut)));
    }
  };
  walk(0, Math.min(count, categories.length), [], 0);

  return best.cuts.map((cut, i) => categories.slice(i ? best.cuts[i - 1] : 0, cut));
}
