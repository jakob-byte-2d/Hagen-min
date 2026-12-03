import { Blomst } from "../komponenter/Blomst";
import { Kort } from "../komponenter/Kort";

// Midlertidig innhold i fanene til de bygges i steg 3–5.

interface Props {
  tittel: string;
  tekst: string;
}

export function UnderBygging({ tittel, tekst }: Props) {
  return (
    <Kort className="p-6 text-center">
      <Blomst storrelse={36} className="mx-auto" />
      <h2 className="mt-3 font-serif text-xl text-skog">{tittel}</h2>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-dempet">{tekst}</p>
    </Kort>
  );
}
