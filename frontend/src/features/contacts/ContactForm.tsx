import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Contact, Organization } from "../../api/client";
import { useSaveContact } from "../../api/contacts";
import { useOrganizations } from "../../api/organizations";
import { Field, FormDialog, showServerErrors } from "../../components/FormDialog";
import { useToast } from "../../components/Toast";
import { requiredText } from "../../lib/forms";

const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

const schema = z.object({
  name: requiredText("Enter a name."),
  email: z
    .string()
    .trim()
    .refine((email) => email === "" || EMAIL.test(email), "Enter an email address like name@example.com."),
  phone: z.string(),
  job_title: z.string(),
  organization_id: requiredText("Choose an organization."),
  status: z.enum(["lead", "qualified", "customer"]),
});

type Props = {
  contact?: Contact;
  /** For a new contact added from an organization's page. */
  organizationId?: number;
  onClose: () => void;
};

export function ContactForm(props: Props) {
  // The form's starting values need the list, so it opens once that's here.
  const { data: organizations } = useOrganizations();
  return organizations ? <Form {...props} organizations={organizations} /> : null;
}

const startingValues = (contact?: Contact, organizationId?: number): z.infer<typeof schema> => ({
  name: contact?.name ?? "",
  email: contact?.email ?? "",
  phone: contact?.phone ?? "",
  job_title: contact?.job_title ?? "",
  organization_id: String(contact?.organization_id ?? organizationId ?? ""),
  status: contact?.status ?? "lead",
});

function Form({ contact, organizationId, onClose, organizations }: Props & { organizations: Organization[] }) {
  const toast = useToast();
  const save = useSaveContact(contact?.id);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: startingValues(contact, organizationId),
  });
  const { errors } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({ ...values, organization_id: Number(values.organization_id) });
      toast(contact ? "Changes saved" : `${saved.name} added`);
      onClose();
    } catch (error) {
      showServerErrors(form, error);
    }
  });

  return (
    <FormDialog
      title={contact ? "Edit contact" : "Add contact"}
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
          <select {...input} {...form.register("organization_id")}>
            <option value="">Choose one</option>
            {organizations.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Status" half error={errors.status?.message}>
        {(input) => (
          <select {...input} {...form.register("status")}>
            <option value="lead">Lead</option>
            <option value="qualified">Qualified</option>
            <option value="customer">Customer</option>
          </select>
        )}
      </Field>
      <Field label="Job title" error={errors.job_title?.message}>
        {(input) => <input {...input} {...form.register("job_title")} />}
      </Field>
      <Field label="Email" half error={errors.email?.message}>
        {(input) => <input {...input} type="email" {...form.register("email")} />}
      </Field>
      <Field label="Phone" half error={errors.phone?.message}>
        {(input) => <input {...input} type="tel" {...form.register("phone")} />}
      </Field>
    </FormDialog>
  );
}
