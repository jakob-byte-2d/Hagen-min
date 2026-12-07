// Blomstmotivet: fem kronblad og et senter. Brukes i medaljonger,
// kartnåler, årsstripen og lasteindikatoren.

interface Props {
  storrelse?: number;
  farge?: string;
  senter?: string;
  kontur?: boolean;
  className?: string;
}

const KRONBLAD = [0, 72, 144, 216, 288];

export function Blomst({
  storrelse = 20,
  farge = "var(--color-mose)",
  senter = "var(--color-oker)",
  kontur = false,
  className,
}: Props) {
  return (
    <svg
      viewBox="0 0 48 48"
      width={storrelse}
      height={storrelse}
      className={className}
      aria-hidden="true"
    >
      {KRONBLAD.map((v) => (
        <ellipse
          key={v}
          cx="24"
          cy="12.5"
          rx="7.5"
          ry="11"
          fill={farge}
          stroke={kontur ? "var(--color-tekst)" : undefined}
          strokeOpacity={kontur ? 0.35 : undefined}
          strokeWidth={kontur ? 1.2 : undefined}
          transform={`rotate(${v} 24 24)`}
        />
      ))}
      <circle cx="24" cy="24" r="5.5" fill={senter} />
    </svg>
  );
}
