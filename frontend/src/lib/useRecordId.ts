import { useParams } from "react-router";

/** The id in a record's address. A malformed one becomes 0, which no record has. */
export function useRecordId(): number {
  const { id = "" } = useParams();
  return /^\d+$/.test(id) ? Number(id) : 0;
}
