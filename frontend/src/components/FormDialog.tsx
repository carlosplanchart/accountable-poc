import * as Dialog from "@radix-ui/react-dialog";
import { useId, type FormEventHandler, type ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { ApiError } from "../api/client";
import styles from "./FormDialog.module.css";

type Props = {
  title: string;
  saving: boolean;
  /** A message about the whole form, not one field. */
  error?: string;
  onSubmit: FormEventHandler;
  onClose: () => void;
  children: ReactNode;
};

/** The frame of every form. Show it to open it; Escape and Cancel close it without saving. */
export function FormDialog({ title, saving, error, onSubmit, onClose, children }: Props) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={styles.dialog}
          aria-describedby={undefined}
          // A stray click outside must not throw away what was typed.
          onInteractOutside={(event) => event.preventDefault()}
        >
          <Dialog.Title className={styles.title}>{title}</Dialog.Title>
          <form
            noValidate
            onSubmit={(event) => {
              // A dialog opened from inside another form must not submit that one too.
              event.stopPropagation();
              onSubmit(event);
            }}
          >
            <div className={styles.fields}>{children}</div>
            {error && (
              <p role="alert" className={styles.problem}>
                {error}
              </p>
            )}
            <div className={styles.actions}>
              <button type="button" className="btn btn-quiet" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                Save
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type FieldProps = {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  /** Half the width, so that two sit side by side. */
  half?: boolean;
  children: (input: {
    id: string;
    "aria-invalid": boolean;
    "aria-required": boolean;
    "aria-describedby"?: string;
  }) => ReactNode;
};

export function Field({ label, required = false, error, hint, half, children }: FieldProps) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={half ? `${styles.field} ${styles.half}` : styles.field}>
      <label htmlFor={id}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden>
            {" "}
            *
          </span>
        )}
      </label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-required": required,
        "aria-describedby": note ? `${id}-note` : undefined,
      })}
      {note && (
        <p id={`${id}-note`} className={error ? styles.fieldError : styles.hint}>
          {note}
        </p>
      )}
    </div>
  );
}

/** Shows what the server refused: by the field if the form has it, or above the buttons. */
export function showServerErrors<T extends FieldValues, C, O>(form: UseFormReturn<T, C, O>, error: unknown) {
  const { fields, message } =
    error instanceof ApiError ? error : new ApiError("Something went wrong. Try again.", 0);
  const known = Object.keys(form.getValues());
  const elsewhere: string[] = [];
  for (const [name, text] of Object.entries(fields)) {
    if (known.includes(name)) form.setError(name as Path<T>, { message: text });
    else elsewhere.push(text);
  }
  if (elsewhere.length || !Object.keys(fields).length) {
    form.setError("root", { message: elsewhere.join(" ") || message });
  }
}
