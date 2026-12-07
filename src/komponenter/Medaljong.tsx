import { Blomst } from "./Blomst";

// Blomstmotivet i plantens farge – plantens «ansikt» i lister og kort.
export function Medaljong({ farge, storrelse = "h-14 w-14", blomst = 26 }: { farge: string; storrelse?: string; blomst?: number }) {
  return (
    <div className={`${storrelse} flex shrink-0 items-center justify-center rounded-xl bg-papir`}>
      <Blomst storrelse={blomst} farge={farge} kontur />
    </div>
  );
}
