interface TekunaraLogoProps {
  variant?: "light" | "dark" | "blue";
  showTagline?: boolean;
  iconOnly?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function TekunaraMark({
  variant = "light",
  className = "h-8 w-8",
}: {
  variant?: "light" | "dark" | "blue";
  className?: string;
}) {
  const barColor = variant === "light" ? "#1E3BE0" : "#FFFFFF";
  const cyanColor = "#19C3F0";

  return (
    <svg
      viewBox="0 0 76 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="13" cy="29.5" r="10.8" fill={cyanColor} />
      <path
        d="M2 49.5H24V71.5H10C5.58172 71.5 2 67.9183 2 63.5V49.5Z"
        fill={barColor}
      />
      <rect x="27" y="27" width="22" height="44.5" fill={barColor} />
      <path
        d="M52 4.5H74V63.5C74 67.9183 70.4183 71.5 66 71.5H52V4.5Z"
        fill={barColor}
      />
    </svg>
  );
}

export function TekunaraLogo({
  variant = "light",
  showTagline = false,
  iconOnly = false,
  size = "md",
  className = "",
}: TekunaraLogoProps) {
  const wordmarkColor = variant === "light" ? "text-[#1E3BE0]" : "text-white";
  const taglineColor =
    variant === "light" ? "text-[#111426]" : "text-white/90";

  const sizeMap = {
    sm: {
      mark: "h-7 w-7",
      word: "text-[1.3rem]",
      tagline: "text-[9.5px]",
      gap: "gap-2",
    },
    md: {
      mark: "h-8 w-8 sm:h-9 sm:w-9",
      word: "text-[1.55rem] sm:text-[1.7rem]",
      tagline: "text-[10.5px]",
      gap: "gap-2.5",
    },
    lg: {
      mark: "h-10 w-10 sm:h-11 sm:w-11",
      word: "text-[1.9rem] sm:text-[2.15rem]",
      tagline: "text-xs",
      gap: "gap-3",
    },
  }[size];

  if (iconOnly) {
    return (
      <span className={`inline-flex shrink-0 items-center ${className}`}>
        <TekunaraMark variant={variant} className={sizeMap.mark} />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center ${sizeMap.gap} ${className}`}
    >
      <TekunaraMark variant={variant} className={`${sizeMap.mark} shrink-0`} />
      <span className="flex flex-col leading-none">
        <span
          className={`font-sans font-bold tracking-[-0.03em] lowercase ${sizeMap.word} ${wordmarkColor}`}
        >
          tekunara
        </span>
        {showTagline && (
          <span
            className={`mt-1 font-sans font-medium tracking-[-0.005em] ${sizeMap.tagline} ${taglineColor}`}
          >
            Tekun berlatih, tumbuh berkarya.
          </span>
        )}
      </span>
    </span>
  );
}
