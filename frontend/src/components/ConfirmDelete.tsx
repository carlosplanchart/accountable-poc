import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { useQuery } from "@tanstack/react-query";
import { api, useDelete, type RecordKind } from "../api/client";
import { plural } from "../lib/dates";
import styles from "./FormDialog.module.css";
import { useToast } from "./Toast";

type Impact = { contacts?: number; deals?: number; activities?: number; deals_unlinked?: number };

type Props = {
  kind: RecordKind;
  id: number;
  name: string;
  onClose: () => void;
  onDeleted?: () => void;
};

/** What the delete will do to linked records, with counts from the backend (R-DEL-1). */
export function impactText(kind: RecordKind, impact: Impact): string {
  const parts = [
    impact.contacts && plural(impact.contacts, "contact"),
    impact.deals && plural(impact.deals, "deal"),
    impact.activities && plural(impact.activities, "activity", "activities"),
  ].filter(Boolean) as string[];
  const sentences: string[] = [];
  if (parts.length) {
    const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
    sentences.push(`This also deletes ${list}${kind === "deals" ? ", including stage changes" : ""}.`);
  }
  if (impact.deals_unlinked) {
    sentences.push(`${plural(impact.deals_unlinked, "deal")} will be kept with no main contact.`);
  }
  return [...sentences, "This can't be undone."].join(" ");
}

export function ConfirmDelete({ kind, id, name, onClose, onDeleted }: Props) {
  const toast = useToast();
  const remove = useDelete(kind);
  const hasImpact = kind !== "activities";
  const impact = useQuery({
    queryKey: [kind, id, "delete-impact"],
    queryFn: () => api<Impact>("GET", `/${kind}/${id}/delete-impact`),
    enabled: hasImpact,
    // The counts have to match what the delete will do now, not what it was before.
    gcTime: 0,
  });

  async function confirm() {
    try {
      await remove.mutateAsync(id);
      toast(`${name} deleted`);
      onClose();
      onDeleted?.();
    } catch (error) {
      toast((error as Error).message, { bad: true });
    }
  }

  const ready = !hasImpact || impact.data !== undefined;
  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={styles.overlay} />
        <AlertDialog.Content className={styles.dialog}>
          <AlertDialog.Title className={styles.title}>Delete {name}?</AlertDialog.Title>
          <AlertDialog.Description className={styles.text}>
            {impact.error?.message ?? (ready ? impactText(kind, impact.data ?? {}) : "Checking what's linked to it")}
          </AlertDialog.Description>
          <div className={styles.actions}>
            <AlertDialog.Cancel className="btn btn-quiet">Cancel</AlertDialog.Cancel>
            <button className="btn btn-danger" disabled={!ready || remove.isPending} onClick={confirm}>
              Delete
            </button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
