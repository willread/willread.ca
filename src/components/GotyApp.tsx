"use client";

import { CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { toHref } from "@/lib/dos";
import { useCommandQueue } from "@/lib/command-queue";
import { formatScore, GotyCategory, GotyData, gotyYears, splitColumns } from "@/lib/goty";
import GotyLogo from "./GotyLogo";
import TypedCommand from "./TypedCommand";
import styles from "./Goty.module.css";

interface Props {
  slugPath: string; // directory the program lives in, and returns to on exit
  fileName: string;
  data: GotyData;
}

const TWO_COLUMNS = "(min-width: 700px)";

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia(TWO_COLUMNS);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useColumnCount(): number {
  return useSyncExternalStore(
    subscribeToWidth,
    () => (window.matchMedia(TWO_COLUMNS).matches ? 2 : 1),
    () => 2,
  );
}

/** Types the command at the prompt, then takes over the screen. */
export default function GotyApp({ slugPath, fileName, data }: Props) {
  const { isStatic } = useCommandQueue();
  const [open, setOpen] = useState(false);
  const launch = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);

  const screen = (
    <GotyScreen open={open} onExit={close} exitHref={toHref(slugPath)} title={fileName} data={data} />
  );

  // Once open it moves out of the terminal, which is hidden behind it
  return (
    <>
      <TypedCommand id={`run-${fileName}`} slugPath={slugPath} command={fileName} onDone={launch}>
        <div />
      </TypedCommand>
      {!isStatic && (open ? createPortal(screen, document.body) : screen)}
    </>
  );
}

interface ScreenProps {
  open: boolean;
  onExit: () => void;
  exitHref: string;
  title: string;
  data: GotyData;
}

function GotyScreen({ open, onExit, exitHref, title, data }: ScreenProps) {
  const years = gotyYears(data);
  const [year, setYear] = useState(years[0]);
  const columns = useColumnCount();
  const router = useRouter();
  const screenRef = useRef<HTMLDivElement>(null);

  const exit = () => {
    onExit();
    router.push(exitHref);
  };

  const show = (next: number) => {
    setYear(next);
    screenRef.current?.scrollTo(0, 0);
  };

  // Hide the terminal so the page has nothing to scroll, and start at the top
  useLayoutEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    root.setAttribute("data-fullscreen", "");
    window.scrollTo(0, 0);
    screenRef.current?.scrollTo(0, 0);
    return () => {
      root.removeAttribute("data-fullscreen");
      window.scrollTo(0, root.scrollHeight); // back to the prompt
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    router.prefetch(exitHref);
    screenRef.current?.focus({ preventScroll: true });
  }, [open, router, exitHref]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const index = years.indexOf(year);
      const numbered = /^[1-9]$/.test(e.key) ? years[Number(e.key) - 1] : undefined;

      if (e.key === "Escape") exit();
      else if (e.key === "ArrowRight") show(years[(index + 1) % years.length]);
      else if (e.key === "ArrowLeft") show(years[(index + years.length - 1) % years.length]);
      else if (numbered) show(numbered);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const categories = data[year];

  return (
    <div ref={screenRef} className={styles.screen} hidden={!open} tabIndex={-1}>
      <main className={styles.main}>
        <div className={styles.frame}>
          <div className={styles.title}><span>{title}</span></div>
          <h1 className={styles.heading}><GotyLogo year={year} /></h1>
          {/* key remounts the boxes so they draw in again for each year */}
          <div key={year} className={styles.columns}>
            {splitColumns(categories, columns).map((column) => (
              <div key={column[0].category} className={styles.column}>
                {column.map((c) => (
                  <CategoryBox key={c.category} category={c} order={categories.indexOf(c)} />
                ))}
              </div>
            ))}
          </div>
        </div>
      </main>

      <nav aria-label="Year and exit" className={styles.bar}>
        <div className={styles.years}>
          {years.map((y, i) => (
            <button key={y} type="button" className={styles.key} aria-pressed={y === year} onClick={() => show(y)}>
              {i < 9 && <span className={styles.hint} aria-hidden="true">{i + 1}</span>}
              <span className={styles.label}>{y}</span>
            </button>
          ))}
        </div>
        <button type="button" className={`${styles.key} ${styles.exit}`} onClick={exit}>
          <span className={styles.hint} aria-hidden="true">Esc</span>
          <span className={styles.label}>Exit</span>
        </button>
      </nav>
    </div>
  );
}

function CategoryBox({ category: { category, disappointment, games }, order }: { category: GotyCategory; order: number }) {
  const start = 60 + order * 90;
  const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });
  const [winner, ...others] = games;

  return (
    <section className={`${styles.box} ${disappointment ? styles.bad : ""}`} style={delay(start)}>
      <h2>{category}</h2>
      {winner ? (
        <ol>
          <li className={styles.winner} style={delay(start + 300 + games.length * 60)}>
            <span className={styles.winnerName}>{winner.title}</span>
            <span className={styles.winnerScore}>{winner.platform} {formatScore(winner.score)}</span>
          </li>
          {others.map((g, i) => (
            <li key={g.title} className={styles.row} style={delay(start + 360 + i * 40)}>
              <span className={styles.name}>{g.title}</span>
              <span className={styles.leader} aria-hidden="true" />
              <span className={styles.platform}>{g.platform}</span>
              <span className={styles.score}>{formatScore(g.score)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <div className={styles.none}>---</div>
      )}
    </section>
  );
}
