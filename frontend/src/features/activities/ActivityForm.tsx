import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useSaveActivity } from "../../api/activities";
import type { Activity, Contact, Deal } from "../../api/client";
import { useContacts } from "../../api/contacts";
import { useDeals } from "../../api/deals";
import { Field, FormDialog, showServerErrors } from "../../components/FormDialog";
import { useToast } from "../../components/Toast";
import { idOrNull, requiredText } from "../../lib/forms";
import styles from "./Timeline.module.css";

const schema = z
  .object({
    type: z.enum(["note", "call", "email"]),
    contact_id: z.string(),
    deal_id: z.string(),
    description: requiredText("Enter a description."),
    occurred_at: requiredText("Enter when it happened."),
    follow_up_date: z.string(),
    follow_up_done: z.boolean(),
  })
  .refine((values) => values.contact_id || values.deal_id, {
    path: ["contact_id"],
    message: "Choose a contact or a deal.",
  });

type Props = {
  activity?: Activity;
  /** The contacts and deals to choose from are this organization's. */
  organizationId: number;
  /** Where a new activity is logged from. */
  contactId?: number;
  dealId?: number;
  onClose: () => void;
};

export function ActivityForm(props: Props) {
  // The form's starting values need the lists, so it opens once they're here.
  const { data: contacts } = useContacts();
  const { data: deals } = useDeals();
  return contacts && deals ? <Form {...props} contacts={contacts} deals={deals} /> : null;
}

type Linked = { contact_id?: number | null; deal_id?: number | null };

const startingValues = (activity: Activity | undefined, linked: Linked): z.infer<typeof schema> => ({
  type: activity && activity.type !== "stage_change" ? activity.type : "note",
  contact_id: String(linked.contact_id ?? ""),
  deal_id: String(linked.deal_id ?? ""),
  description: activity?.description ?? "",
  occurred_at: activity?.occurred_at.slice(0, 16) ?? format(new Date(), "yyyy-MM-dd'T'HH:mm"),
  follow_up_date: activity?.follow_up_date ?? "",
  follow_up_done: activity?.follow_up_done ?? false,
});

type FormProps = Props & { contacts: Contact[]; deals: Deal[] };

function Form({ activity, organizationId, contactId, dealId, onClose, contacts, deals }: FormProps) {
  const toast = useToast();
  const save = useSaveActivity(activity?.id);
  const start = activity ?? { contact_id: contactId, deal_id: dealId };
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: startingValues(activity, start),
  });
  const { errors } = form.formState;
  const followUpDate = useWatch({ control: form.control, name: "follow_up_date" });

  const submit = form.handleSubmit(async (values) => {
    try {
      await save.mutateAsync({
        ...values,
        contact_id: idOrNull(values.contact_id),
        deal_id: idOrNull(values.deal_id),
        follow_up_date: values.follow_up_date || null,
      });
      toast(activity ? "Changes saved" : "Activity logged");
      onClose();
    } catch (error) {
      showServerErrors(form, error);
    }
  });

  return (
    <FormDialog
      title={activity ? "Edit activity" : "Log activity"}
      saving={save.isPending}
      error={errors.root?.message}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Type" required half error={errors.type?.message}>
        {(input) => (
          <select {...input} {...form.register("type")}>
            <option value="note">Note</option>
            <option value="call">Call</option>
            <option value="email">Email</option>
          </select>
        )}
      </Field>
      <Field label="When it happened" required half error={errors.occurred_at?.message}>
        {(input) => <input {...input} type="datetime-local" {...form.register("occurred_at")} />}
      </Field>
      <Field label="Description" required error={errors.description?.message}>
        {(input) => <textarea {...input} {...form.register("description")} />}
      </Field>
      <Field label="Contact" half error={errors.contact_id?.message}>
        {(input) => (
          <select {...input} {...form.register("contact_id", { deps: "deal_id" })}>
            <option value="">No contact</option>
            {contacts
              .filter((c) => c.organization_id === organizationId || c.id === start.contact_id)
              .map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </select>
        )}
      </Field>
      <Field label="Deal" half error={errors.deal_id?.message}>
        {(input) => (
          <select {...input} {...form.register("deal_id", { deps: "contact_id" })}>
            <option value="">No deal</option>
            {deals
              .filter((d) => d.organization_id === organizationId || d.id === start.deal_id)
              .map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </select>
        )}
      </Field>
      <Field label="Follow up on" half error={errors.follow_up_date?.message}>
        {(input) => <input {...input} type="date" {...form.register("follow_up_date")} />}
      </Field>
      {activity && followUpDate && (
        <label className={styles.doneBox}>
          <input type="checkbox" {...form.register("follow_up_done")} /> Follow-up done
        </label>
      )}
    </FormDialog>
  );
}
