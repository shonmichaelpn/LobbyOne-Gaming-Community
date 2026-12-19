import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import BrandLogo from "@/components/navigation/BrandLogo";

import "@/styles/auth.css";

type AuthPageVariant = "login" | "register";

type AuthPageFrameProps = {
  variant: AuthPageVariant;
  backLabel: string;
  /** Left-hand panel shown beside the card on wide screens (see AuthShowcase). */
  showcase?: ReactNode;
  children: ReactNode;
};

// The frame both auth pages share: background, header, and the card layout.
export default function AuthPageFrame({ variant, backLabel, showcase, children }: AuthPageFrameProps) {
  return (
    <main className={`auth-page auth-page--${variant}`}>
      <div className="auth-orb auth-orb-one" aria-hidden="true" />
      <div className="auth-orb auth-orb-two" aria-hidden="true" />
      <div className="auth-grid" aria-hidden="true" />

      <header className="auth-header">
        <Link to="/" className="auth-brand">
          <BrandLogo className="auth-brand-mark" />
          LobbyOne
        </Link>
        <Link to="/" className="auth-back">
          <ArrowLeft aria-hidden="true" size={15} />
          {backLabel}
        </Link>
      </header>

      <section className="auth-content">
        <div className="auth-layout">
          {showcase}
          <div className="auth-card">{children}</div>
        </div>
      </section>
    </main>
  );
}
