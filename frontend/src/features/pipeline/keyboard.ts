import type { KeyboardCoordinateGetter } from "@dnd-kit/core";
import { STAGES } from "../../lib/stages";

/** Where the arrow keys take a lifted card: the next column across, or the next place up or down. */
export const boardCoordinates: KeyboardCoordinateGetter = (event, { currentCoordinates, context }) => {
  const { collisionRect: card, droppableRects, droppableContainers } = context;
  if (!card || !event.code.startsWith("Arrow")) return undefined;
  event.preventDefault();

  const middle = card.left + card.width / 2;
  const columns = STAGES.map(({ key }) => droppableRects.get(key));
  const here = columns.findIndex((rect) => rect && rect.left <= middle && middle <= rect.right);

  if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
    const next = columns[here + (event.code === "ArrowRight" ? 1 : -1)];
    return next && { ...currentCoordinates, x: currentCoordinates.x + next.left - card.left };
  }

  const column = columns[here];
  if (!column) return undefined;
  const tops = droppableContainers
    .getEnabled()
    .filter(({ id }) => typeof id === "number")
    .map(({ id }) => droppableRects.get(id))
    .filter((rect) => rect && rect.left >= column.left - 1 && rect.right <= column.right + 1)
    .map((rect) => rect!.top)
    .sort((a, b) => a - b);
  const nearest = tops.reduce(
    (best, top, i) => (Math.abs(top - card.top) < Math.abs(tops[best] - card.top) ? i : best),
    0,
  );
  const top = tops[nearest + (event.code === "ArrowDown" ? 1 : -1)];
  return top === undefined ? undefined : { ...currentCoordinates, y: currentCoordinates.y + top - card.top };
};
