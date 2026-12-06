import { site } from "@/content/site";

export function Avatar({ size, className = "" }: { size: number; className?: string }) {
  const style = { width: size, height: size };
  if (site.avatar) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={site.avatar} alt="" style={style} className={`inline-block shrink-0 rounded-full object-cover ${className}`} />;
  }
  return (
    <span
      aria-hidden
      style={{ ...style, fontSize: size * 0.45 }}
      className={`inline-flex items-center justify-center rounded-full bg-accent font-display font-bold text-on-accent ${className}`}
    >
      {site.name.charAt(0)}
    </span>
  );
}
