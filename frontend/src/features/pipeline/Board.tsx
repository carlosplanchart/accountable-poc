import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  pointerWithin,
  PointerSensor,
  rectIntersection,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Plus } from "lucide-react";
import { useRef, type Dispatch } from "react";
import { useNavigate } from "react-router";
import type { Deal, Stage } from "../../api/client";
import { todayIso } from "../../lib/dates";
import { stageInfo, STAGES } from "../../lib/stages";
import { columnTotals, stageOf, visibleIds, type BoardAction, type BoardState, type Filter } from "./boardState";
import styles from "./Board.module.css";
import { DealCard } from "./DealCard";
import { boardCoordinates } from "./keyboard";
import { StageHeader } from "./StageHeader";

type Props = {
  state: BoardState;
  dispatch: Dispatch<BoardAction>;
  onDrop: (last?: BoardAction & { type: "place" }) => void;
  filter: Filter;
  onAdd: (stage: Stage) => void;
};

// A column's drop area is known by its stage, and a card by the deal's id.
const isStage = (id: UniqueIdentifier): id is Stage => typeof id === "string";

/** dnd-kit's pattern for several sortable lists: https://docs.dndkit.com/presets/sortable */
export function Board({ state, dispatch, onDrop, filter, onAdd }: Props) {
  const today = todayIso();
  const visible = (stage: Stage) => visibleIds(state, stage, filter, today);
  const lastOver = useRef<UniqueIdentifier | null>(null);
  const sensors = useSensors(
    // A few pixels of movement start a drag, so that a click still opens the deal.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: boardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  /** First the column the card is over, then the nearest card in it. */
  const collisions: CollisionDetection = (args) => {
    const columns = args.droppableContainers.filter(({ id }) => isStage(id));
    const within = pointerWithin({ ...args, droppableContainers: columns });
    const [column] = within.length ? within : rectIntersection({ ...args, droppableContainers: columns });
    if (column) {
      const ids = visible(column.id as Stage);
      const cards = args.droppableContainers.filter(({ id }) => ids.includes(id as number));
      const [card] = closestCenter({ ...args, droppableContainers: cards });
      lastOver.current = card?.id ?? column.id;
    }
    // Between columns or outside the board, it stays over what it was over last.
    return lastOver.current === null ? [] : [{ id: lastOver.current }];
  };

  /** Over another column: the card moves into it. Within a column, dnd-kit shifts the cards itself. */
  function dragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const id = active.id as number;
    const stage = isStage(over.id) ? over.id : stageOf(state, over.id as number);
    if (stage === stageOf(state, id)) return;
    if (isStage(over.id)) return dispatch({ type: "place", id, stage });
    const card = active.rect.current.translated;
    const after = card !== null && card.top + card.height / 2 > over.rect.top + over.rect.height;
    dispatch({ type: "place", id, stage, next: { id: over.id as number, after } });
  }

  function dragEnd({ active, over }: DragEndEvent) {
    lastOver.current = null;
    const id = active.id as number;
    if (over && over.id !== id && !isStage(over.id)) {
      const stage = stageOf(state, id);
      const ids = visible(stage);
      // Moving down a column lands after the card it's over, and moving up lands before it.
      const after = ids.indexOf(over.id as number) > ids.indexOf(id);
      onDrop({ type: "place", id, stage, next: { id: over.id as number, after } });
    } else {
      onDrop();
    }
  }

  const nameOf = (id: UniqueIdentifier) => state.deals[id as number]?.name ?? "The deal";
  const where = (id: UniqueIdentifier) => stageInfo(isStage(id) ? id : stageOf(state, id as number)).name;
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${nameOf(active.id)} is over ${where(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) => (over ? `${nameOf(active.id)} was dropped in ${where(over.id)}.` : undefined),
    onDragCancel: ({ active }) => `${nameOf(active.id)} is back where it was.`,
  };

  const lifted = state.dragging && state.deals[state.dragging.id];
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            "Press Enter to open the deal. To move it, press Space, use the arrow keys, and press Space again. Escape puts it back.",
        },
      }}
      onDragStart={({ active }) => dispatch({ type: "lift", id: active.id as number })}
      onDragOver={dragOver}
      onDragEnd={dragEnd}
      onDragCancel={() => {
        lastOver.current = null;
        dispatch({ type: "cancel" });
      }}
    >
      <div className={styles.scroll}>
        <div className={styles.board}>
          <div className={styles.heads}>
            {STAGES.map((stage) => (
              <StageHeader key={stage.key} stage={stage} totals={columnTotals(state, stage.key)} />
            ))}
          </div>
          <div className={styles.columns}>
            {STAGES.map(({ key, name }) => (
              <Column key={key} stage={key} name={name} ids={visible(key)} deals={state.deals} onAdd={onAdd} />
            ))}
          </div>
        </div>
      </div>
      <DragOverlay dropAnimation={{ duration: 160, easing: "ease-out" }}>
        {lifted ? <DealCard deal={lifted} lifted /> : null}
      </DragOverlay>
    </DndContext>
  );
}

type ColumnProps = {
  stage: Stage;
  name: string;
  ids: number[];
  deals: BoardState["deals"];
  onAdd: (stage: Stage) => void;
};

function Column({ stage, name, ids, deals, onAdd }: ColumnProps) {
  const { setNodeRef } = useDroppable({ id: stage });
  return (
    <section ref={setNodeRef} className={styles.column} aria-label={name}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        {ids.map((id) => (
          <SortableCard key={id} deal={deals[id]} />
        ))}
      </SortableContext>
      <button className={styles.add} onClick={() => onAdd(stage)}>
        <Plus size={14} aria-hidden /> Add deal
      </button>
    </section>
  );
}

function SortableCard({ deal }: { deal: Deal }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  const open = () => navigate(`/deals/${deal.id}`);
  return (
    <div
      ref={setNodeRef}
      className={isDragging ? `${styles.slot} ${styles.landing}` : styles.slot}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      role="button"
      tabIndex={0}
      aria-roledescription="deal card"
      {...listeners}
      onClick={open}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !isDragging) open();
        else listeners?.onKeyDown?.(event);
      }}
    >
      <DealCard deal={deal} />
    </div>
  );
}
