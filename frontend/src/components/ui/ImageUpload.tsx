import { useRef, useState, type DragEvent } from "react";
import { ImagePlus, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { fileToOptimizedDataUrl } from "@/lib/format";
import { useToast } from "@/context/ToastContext";

interface ImageUploadProps {
  value?: string;
  onChange: (value: string) => void;
  label?: string;
  hint?: string;
  aspect?: "wide" | "square" | "logo";
  className?: string;
  forLogo?: boolean;
}

export function ImageUpload({
  value,
  onChange,
  label,
  hint = "JPG, PNG ou WebP — 8 Mo maximum.",
  aspect = "wide",
  className,
  forLogo = false,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const toast = useToast();

  async function handleFile(file?: File | null) {
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await fileToOptimizedDataUrl(file, {
        forLogo,
        maxSize: forLogo ? 600 : 1600,
      });
      onChange(dataUrl);
    } catch (error) {
      toast.error(
        "Import impossible",
        error instanceof Error ? error.message : "Le fichier n'a pas pu être importé.",
      );
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      {label ? <p className="text-[13px] font-medium text-ink-700">{label}</p> : null}
      <div
        role="button"
        tabIndex={0}
        aria-label={value ? "Changer l'image" : "Ajouter une image"}
        onClick={() => !busy && inputRef.current?.click()}
        onKeyDown={(event) => {
          if ((event.key === "Enter" || event.key === " ") && !busy) {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "group relative flex cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed bg-ink-50/60 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300",
          dragging
            ? "border-brand-400 bg-brand-50"
            : "border-ink-300 hover:border-brand-300 hover:bg-ink-50",
          aspect === "wide" && "aspect-[16/7]",
          aspect === "square" && "aspect-square",
          aspect === "logo" && "h-24 w-24",
          value && "border-solid border-ink-200 bg-white",
        )}
      >
        {value ? (
          <>
            <img src={value} alt="Aperçu" className="h-full w-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-brand-950/55 opacity-0 transition group-hover:opacity-100">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-medium text-ink-800 shadow-sm">
                <RefreshCw className="h-3 w-3" /> Remplacer
              </span>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  onChange("");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-medium text-red-600 shadow-sm transition hover:bg-red-50"
              >
                <Trash2 className="h-3 w-3" /> Retirer
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center px-4 py-5 text-center">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink-400 shadow-sm">
              <ImagePlus className="h-4 w-4" />
            </span>
            <span className="mt-2 text-xs font-medium text-ink-600">
              Cliquez ou déposez une image
            </span>
            <span className="mt-0.5 hidden text-[10px] text-ink-400 sm:block">{hint}</span>
          </div>
        )}
        {busy ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/75">
            <Loader2 className="h-5 w-5 animate-spin text-brand-700" />
          </div>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml"
        className="sr-only"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />
      {value && hint ? <p className="text-[11px] text-ink-400">{hint}</p> : null}
    </div>
  );
}
