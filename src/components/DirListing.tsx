"use client";

import { useContext, useLayoutEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileEntry } from "@/lib/content";
import { toDosPath, toHref } from "@/lib/dos";
import { useCommandQueue } from "@/lib/command-queue";
import { useTerminal, VisitContext } from "@/lib/terminal";
import TypedCommand from "./TypedCommand";

interface Props {
  slugPath: string;
  entries: FileEntry[];
  parentSlug?: string;
}

/** The CD command that leads from one directory to another, if there is one. */
function cdCommandFor(from: string | null, to: string): string | null {
  if (from === null || from === to) return null;
  const depth = (slug: string) => slug.split("/").filter(Boolean).length;
  if (depth(from) > depth(to)) return "CD ..";
  if (depth(to) > depth(from)) return `CD ${to.split("/").pop()!.toUpperCase()}`;
  return null;
}

const linkClass = "block cursor-pointer hover:bg-[rgba(85,255,85,0.2)] hover:text-black active:bg-[rgba(85,255,85,0.2)] active:text-[var(--dos-link)] transition-none";
const linkStyle = { color: "var(--dos-link)" };

export default function DirListing({ slugPath, entries, parentSlug }: Props) {
  const { isStatic } = useCommandQueue();
  const { forceNav, getCurrentDir, setCurrentDir } = useTerminal();
  const { getCameFrom, setCameFrom } = useContext(VisitContext);
  const pathname = usePathname();
  const router = useRouter();

  // Live listings read where we came from once; scrollback copies reuse that answer.
  const [cameFrom] = useState(() => (isStatic ? getCameFrom() : getCurrentDir()));
  const cdCommand = cdCommandFor(cameFrom, slugPath);

  useLayoutEffect(() => {
    if (isStatic) return;
    setCameFrom(cameFrom);
    setCurrentDir(slugPath);
  }, [isStatic, setCameFrom, cameFrom, slugPath, setCurrentDir]);

  const dosPath = toDosPath(slugPath);
  const fileCount = entries.filter((e) => e.type !== "dir").length;
  const dirCount = entries.filter((e) => e.type === "dir").length;
  const totalBytes = entries
    .filter((e) => e.type !== "dir")
    .reduce((sum, e) => sum + e.size, 0);

  return (
    <>
      {cdCommand && (
        <TypedCommand id={`cd-${slugPath}`} slugPath={cameFrom ?? ""} command={cdCommand}>
          <div />
        </TypedCommand>
      )}
      <TypedCommand id={`dir-${slugPath}`} slugPath={slugPath} command="DIR">
        <pre className="mt-1 font-[inherit] text-[length:inherit] leading-[inherit]">{" Volume in drive C is WILL"}</pre>
        <pre className="font-[inherit] text-[length:inherit] leading-[inherit]">{" Volume Serial Number is H0M3-P4G3"}</pre>
        <pre className="font-[inherit] text-[length:inherit] leading-[inherit] mt-1 mb-2">{" Directory of "}{dosPath}</pre>

        <DirRow name="." type="dir" />
        {parentSlug !== undefined && (
          isStatic ? (
            <div style={linkStyle}><DirRow name=".." type="dir" /></div>
          ) : (
            <Link href={toHref(parentSlug)} className={linkClass} style={linkStyle}>
              <DirRow name=".." type="dir" />
            </Link>
          )
        )}

        {entries.map((entry) => {
          const row = (
            <DirRow
              name={entry.name}
              type={entry.type}
              size={entry.size}
              date={entry.date}
              time={entry.time}
            />
          );

          if (isStatic) {
            return <div key={entry.name} style={linkStyle}>{row}</div>;
          }

          if (entry.type === "link" && entry.url) {
            return (
              <a
                key={entry.name}
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
                style={linkStyle}
              >
                {row}
              </a>
            );
          }

          const entryPath = slugPath ? `${slugPath}/${entry.slug}` : entry.slug;
          const href = toHref(entryPath);
          const isCurrent = pathname === href;

          if (isCurrent) {
            return (
              <div
                key={entry.name}
                className={`${linkClass} cursor-pointer`}
                style={linkStyle}
                onClick={() => {
                  forceNav();
                  router.refresh();
                }}
              >
                {row}
              </div>
            );
          }

          return (
            <Link key={entry.name} href={href} className={linkClass} style={linkStyle}>
              {row}
            </Link>
          );
        })}

        <pre className="font-[inherit] text-[length:inherit] leading-[inherit] mt-1 flex">
          <span>{`${`${fileCount} File(s)`.padStart(12).padEnd(13)}${totalBytes.toLocaleString()} bytes`}</span>
        </pre>
        <pre className="font-[inherit] text-[length:inherit] leading-[inherit] flex">
          <span>{`${`${dirCount + 2} Dir(s)`.padStart(12).padEnd(13)}420,694,200 bytes free`}</span>
        </pre>
      </TypedCommand>
    </>
  );
}

function DirRow({
  name,
  type,
  size,
  date,
  time,
}: {
  name: string;
  type: "file" | "dir" | "link";
  size?: number;
  date?: string;
  time?: string;
}) {
  let basePart: string;
  let extPart: string;

  if (type === "dir") {
    basePart = name.toUpperCase().padEnd(8);
    extPart = "   ";
  } else {
    const dot = name.lastIndexOf(".");
    const base = dot >= 0 ? name.slice(0, dot) : name;
    const ext = dot >= 0 ? name.slice(dot + 1) : "";
    basePart = base.toUpperCase().padEnd(8);
    extPart = ext.toUpperCase().padEnd(3);
  }

  const sizePart = type === "dir"
    ? "<DIR>".padEnd(20)
    : `${size?.toLocaleString() ?? "0"} bytes`.padEnd(20);

  const preStyle = "font-[inherit] text-[length:inherit] leading-[inherit] flex";

  return (
    <pre className={preStyle}>
      <span>{basePart} {extPart} {sizePart}</span>
      {date && <span className="hidden sm:inline ml-auto"> {date}</span>}
      {time && <span className="hidden sm:inline"> {time}</span>}
    </pre>
  );
}
