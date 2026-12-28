import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import type { Contact, Deal, Organization, Stage } from "../../api/client";
import { useContacts } from "../../api/contacts";
import { useSaveDeal } from "../../api/deals";
import { useOrganizations } from "../../api/organizations";
import { Field, FormDialog, showServerErrors } from "../../components/FormDialog";
import { useToast } from "../../components/Toast";
import { idOrNull, parseMoney, requiredText } from "../../lib/forms";
import { stageInfo, STAGES } from "../../lib/stages";

const schema = z.object({
  name: requiredText("Enter a name."),
  organization_id: requiredText("Choose an organization."),
  main_contact_id: z.string(),
  stage: z.enum(["new", "qualified", "proposal", "negotiation", "won", "lost"]),
  value: requiredText("Enter a value.").refine(
    (text) => parseMoney(text) !== null,
    "Enter an amount of 0 or more, such as 48500.",
  ),
  probability: z
    .string()
    .trim()
    .refine((text) => /^\d{1,3}$/.test(text) && Number(text) <= 100, "Enter a whole number from 0 to 100."),
  close_date: z.string(),
});

type Props = {
  deal?: Deal;
  /** For a new deal added from an organization's page. */
  organizationId?: number;
  /** For a new deal added from a column on the pipeline. */
  stage?: Stage;
  onClose: () => void;
};

export function DealForm(props: Props) {
  // The form's starting values need the lists, so it opens once they're here.
  const { data: organizations } = useOrganizations();
  const { data: contacts } = useContacts();
  return organizations && contacts ? <Form {...props} organizations={organizations} contacts={contacts} /> : null;
}

const startingValues = (deal: Deal | undefined, stage: Stage, organizationId?: number): z.infer<typeof schema> => ({
  name: deal?.name ?? "",
  organization_id: String(deal?.organization_id ?? organizationId ?? ""),
  main_contact_id: String(deal?.main_contact_id ?? ""),
  stage: deal?.stage ?? stage,
  value: deal ? String(deal.value) : "",
  probability: String(deal?.probability ?? stageInfo(stage).probability),
  close_date: deal?.close_date ?? "",
});

type FormProps = Props & { organizations: Organization[]; contacts: Contact[] };

function Form({ deal, organizationId, stage: startStage = "new", onClose, organizations, contacts }: FormProps) {
  const toast = useToast();
  const save = useSaveDeal(deal?.id);
  // Only a probability typed in here is sent. Otherwise the backend applies its rule (decision 7).
  const [probabilityTyped, setProbabilityTyped] = useState(false);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: startingValues(deal, startStage, organizationId),
  });
  const { errors } = form.formState;
  const [organization, mainContactId] = useWatch({
    control: form.control,
    name: ["organization_id", "main_contact_id"],
  });
  const theirContacts = contacts.filter((contact) => String(contact.organization_id) === organization);

  function followOrganization(chosen: string) {
    const mainContact = contacts.find((c) => String(c.id) === form.getValues("main_contact_id"));
    if (mainContact && String(mainContact.organization_id) !== chosen) form.setValue("main_contact_id", "");
  }

  function followStage(stage: Stage) {
    if (probabilityTyped) return;
    const usual = deal && stage === deal.stage ? deal.probability : stageInfo(stage).probability;
    form.setValue("probability", String(usual), { shouldValidate: form.formState.isSubmitted });
  }

  const submit = form.handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({
        name: values.name,
        organization_id: Number(values.organization_id),
        main_contact_id: idOrNull(values.main_contact_id),
        stage: values.stage,
        value: parseMoney(values.value)!,
        probability: probabilityTyped ? Number(values.probability) : null,
        close_date: values.close_date || null,
      });
      toast(deal ? "Changes saved" : `${saved.name} added`);
      onClose();
    } catch (error) {
      showServerErrors(form, error);
    }
  });

  return (
    <FormDialog
      title={deal ? "Edit deal" : "Add deal"}
      saving={save.isPending}
      error={errors.root?.message}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Name" required error={errors.name?.message}>
        {(input) => <input {...input} {...form.register("name")} />}
      </Field>
      <Field label="Organization" required half error={errors.organization_id?.message}>
        {(input) => (
          <select
            {...input}
            {...form.register("organization_id", { onChange: (e) => followOrganization(e.target.value) })}
          >
            <option value="">Choose one</option>
            {organizations.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Main contact" half error={errors.main_contact_id?.message}>
        {(input) => (
          <select {...input} {...form.register("main_contact_id")} value={mainContactId} disabled={!organization}>
            <option value="">{organization ? "No contact" : "Choose an organization first"}</option>
            {theirContacts.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Stage" required half error={errors.stage?.message}>
        {(input) => (
          <select {...input} {...form.register("stage", { onChange: (e) => followStage(e.target.value) })}>
            {STAGES.map(({ key, name }) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Probability of close (%)" half error={errors.probability?.message}>
        {(input) => (
          <input
            {...input}
            inputMode="numeric"
            {...form.register("probability", { onChange: () => setProbabilityTyped(true) })}
          />
        )}
      </Field>
      <Field label="Value (USD)" required half error={errors.value?.message}>
        {(input) => <input {...input} inputMode="decimal" {...form.register("value")} />}
      </Field>
      <Field label="Close date" half error={errors.close_date?.message}>
        {(input) => <input {...input} type="date" {...form.register("close_date")} />}
      </Field>
    </FormDialog>
  );
}
