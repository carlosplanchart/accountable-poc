import * as RadixToast from "@radix-ui/react-toast";
import { X } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import styles from "./Toast.module.css";

type Message = { id: number; text: string; bad: boolean };
type Show = (text: string, options?: { bad?: boolean }) => void;

const ToastContext = createContext<Show>(() => {});

/** Shows a short message in the corner for a few seconds. */
export const useToast = () => useContext(ToastContext);

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const show = useCallback<Show>((text, { bad = false } = {}) => {
    setMessages((all) => [...all.slice(-2), { id: nextId++, text, bad }]);
  }, []);
  const close = (id: number) => setMessages((all) => all.filter((m) => m.id !== id));

  return (
    <ToastContext value={show}>
      <RadixToast.Provider duration={4000}>
        {children}
        {messages.map(({ id, text, bad }) => (
          <RadixToast.Root
            key={id}
            className={bad ? `${styles.toast} ${styles.bad}` : styles.toast}
            duration={bad ? 8000 : undefined}
            onOpenChange={(open) => !open && close(id)}
          >
            <RadixToast.Description>{text}</RadixToast.Description>
            <RadixToast.Close aria-label="Close">
              <X size={14} aria-hidden />
            </RadixToast.Close>
          </RadixToast.Root>
        ))}
        <RadixToast.Viewport className={styles.viewport} />
      </RadixToast.Provider>
    </ToastContext>
  );
}
