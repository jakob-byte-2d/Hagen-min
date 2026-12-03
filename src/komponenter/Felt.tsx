import type { InputHTMLAttributes, ReactNode } from "react";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "className"> {
  etikett: string;
  verdi: string;
  sett: (v: string) => void;
  hjelp?: ReactNode;
}

export function Etikett({ children }: { children: ReactNode }) {
  return <span className="mb-1 block text-xs font-medium tracking-widest text-dempet uppercase">{children}</span>;
}

// Tekstfelt med etikett. Skriftstørrelse 16 px, så iPhone ikke zoomer inn.
export function Felt({ etikett, verdi, sett, hjelp, ...resten }: Props) {
  return (
    <label className="block">
      <Etikett>{etikett}</Etikett>
      <input
        {...resten}
        value={verdi}
        onChange={(e) => sett(e.target.value)}
        className="w-full rounded-xl border border-kant bg-white px-3 py-2.5 text-base text-tekst outline-none focus:border-mose"
      />
      {hjelp && <span className="mt-1 block text-xs text-dempet">{hjelp}</span>}
    </label>
  );
}

export function Feilmelding({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <div role="alert" className="rounded-xl bg-varsel-lys px-3 py-2 text-sm text-varsel">
      {children}
    </div>
  );
}
