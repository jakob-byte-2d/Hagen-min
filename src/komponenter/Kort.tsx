import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  className?: string;
}

export function Kort({ children, className = "" }: Props) {
  return (
    <div className={`rounded-2xl border border-kant bg-kort ${className}`}>
      {children}
    </div>
  );
}
