import Link from "next/link";

type BrandProps = {
  href?: string;
  light?: boolean;
  compact?: boolean;
};

export function Brand({ href = "/", light = false, compact = false }: BrandProps) {
  return (
    <Link href={href} className={`brand-lockup ${light ? "brand-lockup-light" : ""} ${compact ? "brand-lockup-compact" : ""}`} aria-label="Med plus home">
      <span className="brand-symbol" aria-hidden="true">
        <span className="brand-symbol-line brand-symbol-line-one" />
        <span className="brand-symbol-line brand-symbol-line-two" />
      </span>
      <span className="brand-word">Med<span className="brand-plus">+</span></span>
    </Link>
  );
}

export function DemoNotice() {
  return (
    <div className="demo-notice" role="note">
      <span className="demo-notice-dot" />
      Demonstration workspace · Fictional records · Local browser data
    </div>
  );
}
