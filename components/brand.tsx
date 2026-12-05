import Link from "next/link";

type BrandProps = { href?: string; light?: boolean; compact?: boolean };

export function Brand({ href = "/", light = false, compact = false }: BrandProps) {
  return (
    <Link href={href} className={`brand-lockup ${light ? "brand-lockup-light" : ""} ${compact ? "brand-lockup-compact" : ""}`} aria-label="Med plus home">
      <span className="brand-symbol" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 3.8 34 9v10.2c0 8.4-5.7 14.4-14 17-8.3-2.6-14-8.6-14-17V9l14-5.2Z" fill="url(#medplus-brand-gradient)" />
          <path d="M20 11.2v17.6M11.2 20h17.6" stroke="white" strokeWidth="4.1" strokeLinecap="round"/>
          <path d="m10.7 24.2 5.2-5.1 3.2 3.1 8.3-8.1" stroke="#BCE9F2" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity=".95"/>
          <defs><linearGradient id="medplus-brand-gradient" x1="6" y1="4" x2="35" y2="36" gradientUnits="userSpaceOnUse"><stop stopColor="#247DB5"/><stop offset="1" stopColor="#125B91"/></linearGradient></defs>
        </svg>
      </span>
      <span className="brand-word">Med<span className="brand-plus">+</span></span>
    </Link>
  );
}

export function DemoNotice() {
  return <div className="demo-notice" role="note"><span className="demo-notice-dot" />Sample workspace · Fictional patient records</div>;
}
