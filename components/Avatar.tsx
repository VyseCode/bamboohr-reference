type AvatarProps = { name: string; hue?: number; size?: "sm" | "md" | "lg"; className?: string };

const sizes = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-10 w-10 text-xs",
  lg: "h-14 w-14 text-base",
};

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
}

export function Avatar({ name, hue = 150, size = "md", className = "" }: AvatarProps) {
  return (
    <span
      className={`${sizes[size]} ${className} flex shrink-0 items-center justify-center rounded-full font-semibold`}
      style={{ backgroundColor: `hsl(${hue} 32% 90%)`, color: `hsl(${hue} 48% 28%)` }}
      aria-hidden="true"
    >
      {initials(name) || "?"}
    </span>
  );
}
