import type { Filter } from "./boardState";

type Props = { filter: Filter; late: number; onChange: (filter: Filter) => void };

export function PipelineFilters({ filter, late, onChange }: Props) {
  const chips: [Filter, string][] = [
    ["all", "All deals"],
    ["late", `Late only · ${late}`],
    ["month", "Closing this month"],
  ];
  return (
    <div className="chips" role="group" aria-label="Filter deals">
      {chips.map(([key, name]) => (
        <button key={key} className="chip" aria-pressed={filter === key} onClick={() => onChange(key)}>
          {name}
        </button>
      ))}
    </div>
  );
}
