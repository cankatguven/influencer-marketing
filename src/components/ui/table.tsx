import { cn } from "@/lib/cn";
import type { ComponentPropsWithRef,ReactNode } from "react";

export function TableContainer({
  className,
  ...props
}: ComponentPropsWithRef<"div">) {
  return <div className={cn("overflow-x-auto", className)} {...props} />;
}
export function Table({ className, ...props }: ComponentPropsWithRef<"table">) {
  return <table className={cn("data-table", className)} {...props} />;
}
export function TableHead(props: ComponentPropsWithRef<"thead">) {
  return <thead {...props} />;
}
export function TableBody(props: ComponentPropsWithRef<"tbody">) {
  return <tbody {...props} />;
}
export function TableRow(props: ComponentPropsWithRef<"tr">) {
  return <tr {...props} />;
}
export function TableHeader({
  scope = "col",
  ...props
}: ComponentPropsWithRef<"th">) {
  return <th scope={scope} {...props} />;
}
export function TableCell(props: ComponentPropsWithRef<"td">) {
  return <td {...props} />;
}

export type Column<T> = {
  id: string;
  header: ReactNode;
  cell: (row: T) => ReactNode;
  className?: string;
};
/** For regular row-based data. Use Table primitives when a layout needs custom rows. */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  caption,
  empty = "No results yet.",
  className,
}: {
  rows: readonly T[];
  columns: readonly Column<T>[];
  rowKey: (row: T) => string;
  caption: string;
  empty?: ReactNode;
  className?: string;
}) {
  return (
    <TableContainer>
      <Table className={className}>
        <caption className="sr-only">{caption}</caption>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableHeader key={column.id} className={column.className}>
                {column.header}
              </TableHeader>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length ? (
            rows.map((row) => (
              <TableRow key={rowKey(row)}>
                {columns.map((column) => (
                  <TableCell key={column.id} className={column.className}>
                    {column.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell
                colSpan={columns.length}
                className="py-10 text-center text-muted"
              >
                {empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
