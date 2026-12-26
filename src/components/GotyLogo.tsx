import styles from "./Goty.module.css";

// 5x7 pixel glyphs, one string per row
const GLYPHS: Record<string, string> = {
  G: "01110 10001 10000 10111 10001 10001 01110",
  O: "01110 10001 10001 10001 10001 10001 01110",
  T: "11111 00100 00100 00100 00100 00100 00100",
  Y: "10001 10001 01010 00100 00100 00100 00100",
  "0": "01110 10001 10001 10001 10001 10001 01110",
  "1": "00100 01100 00100 00100 00100 00100 01110",
  "2": "01110 10001 00001 00010 00100 01000 11111",
  "3": "11110 00001 00001 01110 00001 00001 11110",
  "4": "00010 00110 01010 10010 11111 00010 00010",
  "5": "11111 10000 11110 00001 00001 10001 01110",
  "6": "01110 10000 10000 11110 10001 10001 01110",
  "7": "11111 00001 00010 00100 01000 01000 01000",
  "8": "01110 10001 10001 01110 10001 10001 01110",
  "9": "01110 10001 10001 01111 00001 00001 01110",
};
const PIXEL = 6;
const ADVANCE = PIXEL * 6;
const ROWS = [0, 1, 2, 3, 4, 5, 6];

function rowPath(word: string, row: number, x0: number, y0: number): string {
  return [...word].map((char, i) =>
    [...(GLYPHS[char]?.split(" ")[row] ?? "")].map((bit, col) =>
      bit === "1"
        ? `M${x0 + i * ADVANCE + col * PIXEL} ${y0 + row * PIXEL}h${PIXEL}v${PIXEL}h-${PIXEL}z`
        : ""
    ).join("")
  ).join("");
}

const wordPath = (word: string, x0: number, y0: number) =>
  ROWS.map((row) => rowPath(word, row, x0, y0)).join("");

export default function GotyLogo({ year }: { year: number }) {
  const yearX = 164;
  return (
    <svg viewBox="0 0 312 46" role="img" aria-label={`GOTY ${year}`} shapeRendering="crispEdges" className={styles.logo}>
      <path d={wordPath("GOTY", 4, 4) + wordPath(String(year), yearX + 4, 4)} fill="#000" />
      {ROWS.map((row) => (
        <path
          key={row}
          d={rowPath("GOTY", row, 0, 0)}
          className={styles.glint}
          style={{ animationDelay: `${(row * 0.07 - 3.6).toFixed(2)}s` }}
        />
      ))}
      <path d={wordPath(String(year), yearX, 0)} fill="#fff" />
    </svg>
  );
}
