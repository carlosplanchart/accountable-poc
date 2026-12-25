import { Plus } from "lucide-react";
import { useState } from "react";
import type { Stage } from "../../api/client";
import { Waiting } from "../../components/EmptyState";
import { plural } from "../../lib/dates";
import { usd } from "../../lib/money";
import { DealForm } from "../deals/DealForm";
import { boardTotals, lateCount, type Filter } from "./boardState";
import { Board } from "./Board";
import styles from "./Board.module.css";
import { PipelineFilters } from "./PipelineFilters";
import { useBoard } from "./useBoard";

export function PipelinePage() {
  const { state, dispatch, drop, loaded, error } = useBoard();
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState<Stage | null>(null);
  const totals = boardTotals(state);
  return (
    <>
      <title>Pipeline · Accountable</title>
      <header className={styles.header}>
        <div>
          <div className="eyebrow">Sales</div>
          <h1>Pipeline</h1>
          <p className={styles.tagline}>Drag a card to move a deal on. Figures update as you drop it.</p>
        </div>
        {loaded && (
          <div className={styles.totals}>
            <Total label={`Open pipeline · ${plural(totals.count, "deal")}`} value={usd(totals.value)} />
            <Total label="Expected revenue" value={usd(totals.expected)} green />
            <button className="btn btn-primary" onClick={() => setAdding("new")}>
              <Plus size={16} strokeWidth={2.2} aria-hidden /> Add deal
            </button>
          </div>
        )}
      </header>
      {loaded ? (
        <>
          <PipelineFilters filter={filter} late={lateCount(state)} onChange={setFilter} />
          <Board state={state} dispatch={dispatch} onDrop={drop} filter={filter} onAdd={setAdding} />
        </>
      ) : (
        <Waiting error={error} />
      )}
      {adding && <DealForm stage={adding} onClose={() => setAdding(null)} />}
    </>
  );
}

function Total({ label, value, green }: { label: string; value: string; green?: boolean }) {
  return (
    <div role="group" aria-label={label.split(" · ")[0]}>
      <div className={styles.totalLabel}>{label}</div>
      <div
        key={value}
        className={`${styles.totalValue} ${styles.changed}`}
        style={green ? { color: "var(--sea-text)" } : undefined}
      >
        {value}
      </div>
    </div>
  );
}
