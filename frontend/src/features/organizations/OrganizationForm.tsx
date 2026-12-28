import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Organization } from "../../api/client";
import { useSaveOrganization } from "../../api/organizations";
import { Field, FormDialog, showServerErrors } from "../../components/FormDialog";
import { useToast } from "../../components/Toast";
import { requiredText } from "../../lib/forms";

const schema = z.object({
  name: requiredText("Enter a name."),
  website: z.string(),
  industry: z.string(),
  notes: z.string(),
});

const startingValues = (organization?: Organization): z.infer<typeof schema> => ({
  name: organization?.name ?? "",
  website: organization?.website ?? "",
  industry: organization?.industry ?? "",
  notes: organization?.notes ?? "",
});

export function OrganizationForm({ organization, onClose }: { organization?: Organization; onClose: () => void }) {
  const toast = useToast();
  const save = useSaveOrganization(organization?.id);
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: startingValues(organization),
  });
  const { errors } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync(values);
      toast(organization ? "Changes saved" : `${saved.name} added`);
      onClose();
    } catch (error) {
      showServerErrors(form, error);
    }
  });

  return (
    <FormDialog
      title={organization ? "Edit organization" : "Add organization"}
      saving={save.isPending}
      error={errors.root?.message}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field label="Name" required error={errors.name?.message}>
        {(input) => <input {...input} {...form.register("name")} />}
      </Field>
      <Field label="Website" half error={errors.website?.message}>
        {(input) => <input {...input} placeholder="example.com" {...form.register("website")} />}
      </Field>
      <Field label="Industry" half error={errors.industry?.message}>
        {(input) => <input {...input} {...form.register("industry")} />}
      </Field>
      <Field label="Notes" error={errors.notes?.message}>
        {(input) => <textarea {...input} {...form.register("notes")} />}
      </Field>
    </FormDialog>
  );
}
