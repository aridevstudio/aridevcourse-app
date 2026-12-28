import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  dark?: boolean;
}

export function Breadcrumb({ items, dark = false }: BreadcrumbProps) {
  return (
    <nav aria-label="Navigasi halaman" className="mb-6">
      <ol
        className={`flex flex-wrap items-center gap-1.5 text-sm ${
          dark ? "text-slate-300" : "text-slate-500"
        }`}
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-1.5">
              {index > 0 && (
                <ChevronRight
                  className={`h-3.5 w-3.5 shrink-0 ${
                    dark ? "text-slate-500" : "text-slate-400"
                  }`}
                  aria-hidden="true"
                />
              )}
              {isLast || !item.to ? (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={`font-medium ${
                    dark ? "text-white" : "text-slate-900"
                  }`}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.to}
                  className={`transition-colors hover:underline ${
                    dark ? "hover:text-white" : "hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
