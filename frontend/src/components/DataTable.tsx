import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";
import { useNavigate } from "react-router";
import styles from "./DataTable.module.css";
import { EmptyState } from "./EmptyState";

const PAGE_SIZE = 25;

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic, text: sortFn_text },
});

/** For defining a table's columns. Return undefined for a missing value, and it sorts last. */
export const columnsOf = <T extends object>() => createColumnHelper<typeof features, T>();
// Each column has its own type of value, so the list as a whole can't name one.
export type Columns<T extends object> = ColumnDef<typeof features, T, any>[];

type Props<T extends { id: number; name: string }> = {
  data: T[];
  columns: Columns<T>;
  /** The ids of the columns the search box looks in. */
  searchIn: string[];
  /** The ids of the columns with numbers, which are set in mono and aligned right. */
  numeric?: string[];
  /** What the rows are, such as "contacts". */
  noun: string;
  /** Such as "Add contact". */
  addLabel: string;
  onAdd: () => void;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  hrefOf: (row: T) => string;
  /** Filter chips. Changing `filterKey` goes back to page 1. */
  filters?: ReactNode;
  filterKey?: string;
};

export function DataTable<T extends { id: number; name: string }>(props: Props<T>) {
  const { data, columns, searchIn, numeric = [], noun, filterKey } = props;
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);
  const [pageIndex, setPageIndex] = useState(0);
  const [lastFilter, setLastFilter] = useState(filterKey);
  if (filterKey !== lastFilter) {
    setLastFilter(filterKey);
    setPageIndex(0);
  }

  const table = useTable({
    features,
    data,
    columns,
    state: { sorting, globalFilter: search.trim(), pagination: { pageIndex, pageSize: PAGE_SIZE } },
    onSortingChange: (next) => {
      setSorting(next);
      setPageIndex(0);
    },
    onPaginationChange: () => {},
    onGlobalFilterChange: () => {},
    globalFilterFn: "includesString",
    getColumnCanGlobalFilter: (column) => searchIn.includes(column.id),
    enableSortingRemoval: false,
    enableMultiSort: false,
    // Saving a change must not send the user back to page 1.
    autoResetPageIndex: false,
    getRowId: (row) => String(row.id),
  });

  const total = table.getFilteredRowModel().rows.length;
  const lastPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);
  if (pageIndex > lastPage) setPageIndex(lastPage); // the last row of the last page was deleted
  const first = pageIndex * PAGE_SIZE + 1;

  function openRow(event: MouseEvent, row: T) {
    if ((event.target as HTMLElement).closest("a, button")) return;
    if (window.getSelection()?.toString()) return; // the user is selecting text to copy
    navigate(props.hrefOf(row));
  }

  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.search}>
          <Search size={16} aria-hidden />
          <input
            type="search"
            placeholder={`Search ${noun}`}
            aria-label={`Search ${noun}`}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPageIndex(0);
            }}
          />
        </div>
        {props.filters}
        <button className={`btn btn-primary ${styles.add}`} onClick={props.onAdd}>
          <Plus size={16} strokeWidth={2.2} aria-hidden /> {props.addLabel}
        </button>
      </div>

      <div className={`panel ${styles.panel}`}>
        {total === 0 ? (
          <EmptyState>{search.trim() ? `No ${noun} match "${search.trim()}"` : `No ${noun} yet`}</EmptyState>
        ) : (
          <div className={styles.scroll}>
            <table className={styles.table}>
              <thead>
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id}>
                    {group.headers.map((header) => {
                      const sorted = header.column.getIsSorted();
                      return (
                        <th
                          key={header.id}
                          className={numeric.includes(header.column.id) ? styles.right : undefined}
                          aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : "none"}
                        >
                          <button onClick={() => header.column.toggleSorting(sorted === "asc")}>
                            <table.FlexRender header={header} />
                            {sorted === "asc" && <ArrowUp size={13} aria-hidden />}
                            {sorted === "desc" && <ArrowDown size={13} aria-hidden />}
                          </button>
                        </th>
                      );
                    })}
                    <th>
                      <span className={styles.hidden}>Actions</span>
                    </th>
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} onClick={(event) => openRow(event, row.original)}>
                    {row.getAllCells().map((cell) => (
                      <td
                        key={cell.id}
                        className={numeric.includes(cell.column.id) ? `num ${styles.right}` : undefined}
                      >
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                    <td className={styles.actions}>
                      <button
                        className="icon-btn"
                        aria-label={`Edit ${row.original.name}`}
                        title="Edit"
                        onClick={() => props.onEdit(row.original)}
                      >
                        <Pencil size={15} aria-hidden />
                      </button>
                      <button
                        className="icon-btn icon-btn-danger"
                        aria-label={`Delete ${row.original.name}`}
                        title="Delete"
                        onClick={() => props.onDelete(row.original)}
                      >
                        <Trash2 size={15} aria-hidden />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {total > 0 && (
          <div className={styles.footer}>
            <span className="num">
              {first}–{Math.min(first + PAGE_SIZE - 1, total)} of {total}
            </span>
            <button
              className="icon-btn"
              aria-label="Previous page"
              disabled={pageIndex === 0}
              onClick={() => setPageIndex(pageIndex - 1)}
            >
              <ChevronLeft size={18} aria-hidden />
            </button>
            <button
              className="icon-btn"
              aria-label="Next page"
              disabled={pageIndex >= lastPage}
              onClick={() => setPageIndex(pageIndex + 1)}
            >
              <ChevronRight size={18} aria-hidden />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
