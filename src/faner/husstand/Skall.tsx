import type { ReactNode } from "react";
import { Blomst } from "../../komponenter/Blomst";

// Ramme for skjermene før man er inne i hagen: innlogging og husstand.
export function Skall({ children, undertittel }: { children: ReactNode; undertittel?: string }) {
  return (
    <div className="min-h-dvh w-full">
      <div className="mx-auto max-w-md px-3 pt-10 pb-10">
        <div className="mb-6 text-center">
          <Blomst storrelse={44} className="mx-auto" />
          <h1 className="mt-3 font-serif text-3xl leading-none tracking-tight text-skog">Hagen min</h1>
          {undertittel && <p className="mt-2 text-sm text-dempet">{undertittel}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
