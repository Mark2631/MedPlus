import Link from "next/link";

type BrandProps = { href?: string; light?: boolean; compact?: boolean };

export function Brand({ href = "/", light = false, compact = false }: BrandProps) {
  return (
    <Link href={href} className={`brand-lockup ${light ? "brand-lockup-light" : ""} ${compact ? "brand-lockup-compact" : ""}`} aria-label="Med plus home">
      <span className="brand-symbol" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 4.5v23M4.5 16h23" stroke="white" strokeWidth="3.2" strokeLinecap="round"/>
          <path d="M7.2 7.2 24.8 24.8M24.8 7.2 7.2 24.8" stroke="white" strokeWidth="1.2" strokeLinecap="round" opacity=".28"/>
          <circle cx="16" cy="16" r="4.1" fill="#9FC0FF" stroke="white" strokeWidth="1.5"/>
        </svg>
      </span>
      <span className="brand-word">Med<span className="brand-plus">+</span></span>
    </Link>
  );
}

export function DemoNotice() {
  return <div className="demo-notice" role="note"><span className="demo-notice-dot" />Sample workspace · Fictional patient records</div>;
}
