import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

interface ConfirmOptions {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

interface ConfirmState extends ConfirmOptions {
  open: boolean;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ConfirmState | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>((options) => {
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setState({ ...options, open: true });
    });
  }, []);

  const finish = useCallback((value: boolean) => {
    setState((current) => (current ? { ...current, open: false } : current));
    const resolver = resolverRef.current;
    resolverRef.current = null;
    window.setTimeout(() => {
      resolver?.(value);
      setState(null);
    }, 120);
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={Boolean(state?.open)}
        onClose={() => finish(false)}
        title={state?.title ?? "Confirmation"}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => finish(false)}>
              {state?.cancelLabel ?? "Annuler"}
            </Button>
            <Button
              variant={state?.destructive ? "danger" : "primary"}
              onClick={() => finish(true)}
            >
              {state?.confirmLabel ?? "Confirmer"}
            </Button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <span
            className={
              state?.destructive
                ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600"
                : "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
            }
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div className="text-sm leading-6 text-ink-600">{state?.message}</div>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error("useConfirm doit être utilisé dans ConfirmProvider.");
  return context;
}
