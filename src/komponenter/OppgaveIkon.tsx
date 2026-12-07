import { Bug, Droplets, Leaf, Scissors, Snowflake, Sprout, type LucideIcon } from "lucide-react";
import type { TypeId } from "../lib/oppgavetyper";
import { Blomst } from "./Blomst";

const IKONER: Record<Exclude<TypeId, "stell">, LucideIcon> = {
  beskjaering: Scissors,
  gjodsling: Sprout,
  vanning: Droplets,
  vinter: Snowflake,
  plantevern: Bug,
  annet: Leaf,
};

export function OppgaveIkon({ type, storrelse = 14, className = "" }: { type: TypeId; storrelse?: number; className?: string }) {
  if (type === "stell") return <Blomst storrelse={storrelse} className={`shrink-0 ${className}`} />;
  const Ikon = IKONER[type];
  return <Ikon size={storrelse} className={`shrink-0 text-mose ${className}`} />;
}
