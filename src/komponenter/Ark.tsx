import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

// Ark som glir opp fra bunnen, for redigering og detaljer.
export function Ark({ tittel, lukk, children }: { tittel: string; lukk: () => void; children: ReactNode }) {
  useEffect(() => {
    const vedTast = (e: KeyboardEvent) => e.key === "Escape" && lukk();
    window.addEventListener("keydown", vedTast);
    const forrige = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", vedTast);
      document.body.style.overflow = forrige;
    };
  }, [lukk]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-tekst/45" onClick={lukk}>
      <div
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-kort"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={tittel}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-kant bg-kort px-4 py-3">
          <h2 className="min-w-0 truncate font-serif text-lg text-skog">{tittel}</h2>
          <button type="button" onClick={lukk} className="rounded-full p-2 text-dempet" aria-label="Lukk">
            <X size={18} />
          </button>
        </div>
        <div className="p-4 pb-8">{children}</div>
      </div>
    </div>
  );
}
