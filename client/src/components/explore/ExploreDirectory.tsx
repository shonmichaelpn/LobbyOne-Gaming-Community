import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Search } from "lucide-react";
import "@/styles/directory.css";

type ExploreDirectoryProps = {
  title: string;
  description: string;
  backTo: string;
  backLabel: string;
  /** Icon in the back link. Defaults to an arrow; Clans passes a chevron to keep its old look. */
  backIcon?: ReactNode;
  searchLabel: string;
  searchPlaceholder: string;
  search: string;
  onSearchChange: (value: string) => void;
  children: ReactNode;
};

export default function ExploreDirectory({
  title,
  description,
  backTo,
  backLabel,
  backIcon = <ArrowLeft aria-hidden="true" />,
  searchLabel,
  searchPlaceholder,
  search,
  onSearchChange,
  children,
}: ExploreDirectoryProps) {
  return (
    <main className="directory-page">
      <header className="directory-header">
        <Link to={backTo} className="directory-back">
          {backIcon}
          <span>{backLabel}</span>
        </Link>
        <div className="directory-title">
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <label className="directory-search">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchLabel}
          />
        </label>
      </header>
      {children}
    </main>
  );
}
