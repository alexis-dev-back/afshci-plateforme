import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { EmptyState } from "./EmptyState";
import { Inbox } from "lucide-react";

export interface TableColumn<T extends { id: string }> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
}

interface DataTableProps<T extends { id: string }> {
  columns: Array<TableColumn<T>>;
  rows: T[];
  mobileRender: (row: T) => ReactNode;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  mobileClassName?: string;
}

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  mobileRender,
  loading = false,
  emptyTitle = "Aucun résultat",
  emptyDescription = "Aucun élément ne correspond à vos filtres actuels.",
  emptyAction,
  mobileClassName,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div aria-busy="true" aria-label="Chargement des données">
        <div className="hidden md:block">
          <div className="h-10 border-y border-ink-100 bg-ink-50/60" />
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-6 items-center gap-6 border-b border-ink-100 px-5 py-4"
            >
              <div className="col-span-2 flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-lg bg-ink-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-2.5 w-3/4 animate-pulse rounded bg-ink-100" />
                  <div className="h-2 w-1/2 animate-pulse rounded bg-ink-100" />
                </div>
              </div>
              {Array.from({ length: 4 }).map((__, cellIndex) => (
                <div key={cellIndex} className="h-2.5 animate-pulse rounded bg-ink-100" />
              ))}
            </div>
          ))}
        </div>
        <div className="space-y-3 p-4 md:hidden">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="space-y-3 rounded-xl border border-ink-100 p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-full bg-ink-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-2.5 w-1/2 animate-pulse rounded bg-ink-100" />
                  <div className="h-2 w-1/3 animate-pulse rounded bg-ink-100" />
                </div>
              </div>
              <div className="h-2 w-full animate-pulse rounded bg-ink-100" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        compact
        className="m-5"
      />
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="border-y border-ink-100 bg-ink-50/60">
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={cn(
                    "px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.09em] text-ink-500",
                    column.headerClassName,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {rows.map((row) => (
              <tr key={row.id} className="group transition-colors hover:bg-ink-50/50">
                {columns.map((column) => (
                  <td key={column.key} className={cn("px-5 py-3.5 align-middle", column.className)}>
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={cn("divide-y divide-ink-100 md:hidden", mobileClassName)}>
        {rows.map((row) => (
          <div key={row.id} className="p-4">
            {mobileRender(row)}
          </div>
        ))}
      </div>
    </>
  );
}
