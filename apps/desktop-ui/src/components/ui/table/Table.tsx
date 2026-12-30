import type { ReactNode } from "react";

type TableProps = {
  headers: string[];
  children: ReactNode;
  compact?: boolean;
};

function Table({ headers, children, compact = false }: TableProps) {
  return (
    <div className="kg-table-wrap">
      <table className={`kg-table ${compact ? "kg-table-compact" : ""}`}>
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header}>{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export default Table;
