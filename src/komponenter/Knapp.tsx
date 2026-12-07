import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primar" | "sekundar" | "fare";
  disabled?: boolean;
  className?: string;
}

const STILER = {
  primar: "border-skog bg-skog text-papir",
  sekundar: "border-kant bg-transparent text-skog",
  fare: "border-varsel-kant bg-transparent text-varsel",
};

export function Knapp({ children, onClick, type = "button", variant = "primar", disabled, className = "" }: Props) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${
        disabled ? "opacity-40" : "active:opacity-75"
      } ${STILER[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
