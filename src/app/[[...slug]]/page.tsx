import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getDirListing, getFileContent, getProgram, getAllPaths } from "@/lib/content";
import { gotyYears } from "@/lib/goty";
import { toDosPath, parentSlug } from "@/lib/dos";
import DirListing from "@/components/DirListing";
import ClickableDir from "@/components/ClickableDir";
import FileView from "@/components/FileView";
import GotyApp from "@/components/GotyApp";
import TerminalBlock from "@/components/TerminalBlock";

interface Props {
  params: Promise<{ slug?: string[] }>;
}

function slugFromParams(slug?: string[]): string {
  return slug?.join("/") || "";
}

export async function generateStaticParams() {
  return getAllPaths().map((p) => ({
    slug: p === "" ? undefined : p.split("/"),
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slugPath = slugFromParams((await params).slug);

  if (!slugPath) {
    return { title: "will://", description: "Will's personal homepage — projects, posts, and more." };
  }

  const file = getFileContent(slugPath);
  if (file) {
    const title = `will://${slugPath}.${file.format === "ansi" ? "ans" : "txt"}`;
    const description = file.format === "ansi"
      ? `ANSI project page: ${file.name}`
      : file.body.slice(0, 160).replace(/[#*_\n]/g, "");
    return { title, description };
  }

  const program = getProgram(slugPath);
  if (program) {
    const years = gotyYears(program.data);
    return {
      title: `will://${slugPath}.exe`,
      description: `Game of the year lists, ${years[years.length - 1]} to ${years[0]}`,
    };
  }

  const dir = getDirListing(slugPath);
  if (dir) {
    const title = `will://${slugPath}`;
    return { title, description: `Directory listing of ${toDosPath(slugPath)}` };
  }

  return { title: `will://${slugPath}` };
}

export default async function Page({ params }: Props) {
  const slugPath = slugFromParams((await params).slug);

  // File view — TYPE then root DIR for navigation
  const file = getFileContent(slugPath);
  if (file) {
    const fileParent = parentSlug(slugPath) ?? "";
    const parentDir = getDirListing(fileParent);
    const grandparent = parentSlug(fileParent);
    return (
      <TerminalBlock id={`file:${slugPath}`}>
        <FileView slugPath={fileParent} fileName={file.name} content={file.body} format={file.format} />
        {parentDir && (
          <ClickableDir slugPath={fileParent} entries={parentDir.entries} parentSlug={grandparent} />
        )}
      </TerminalBlock>
    );
  }

  // Program — types its name, then takes over the screen
  const program = getProgram(slugPath);
  if (program) {
    return (
      <TerminalBlock id={`run:${slugPath}`}>
        <GotyApp slugPath={parentSlug(slugPath) ?? ""} fileName={program.name} data={program.data} />
      </TerminalBlock>
    );
  }

  // Directory listing
  const dir = getDirListing(slugPath);
  if (dir) {
    const parent = parentSlug(slugPath);
    return (
      <TerminalBlock id={`dir:${slugPath}`}>
        <DirListing slugPath={slugPath} entries={dir.entries} parentSlug={parent} />
      </TerminalBlock>
    );
  }

  notFound();
}
