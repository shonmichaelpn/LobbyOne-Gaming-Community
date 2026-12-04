import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

import BrandLogo from "@/components/navigation/BrandLogo";

type AuthPageVariant = "login" | "register";

export default function AuthPageFrame({
  variant,
  backLabel,
  children,
}: {
  variant: AuthPageVariant;
  backLabel: string;
  children: ReactNode;
}) {
  return (
    <main className={`${variant}-page`}>
      <div className={`${variant}-orb ${variant}-orb-one`} />
      <div className={`${variant}-orb ${variant}-orb-two`} />
      <div className={`${variant}-grid`} />

      <header className={`${variant}-header`}>
        <Link to="/" className={`${variant}-brand`}>
          <BrandLogo className={`${variant}-brand-mark`} />
          LobbyOne
        </Link>
        <Link to="/" className={`${variant}-back`}>
          <ArrowLeft aria-hidden="true" size={15} />
          {backLabel}
        </Link>
      </header>

      <section className={`${variant}-content`}>
        <div className={`${variant}-card`}>{children}</div>
      </section>
    </main>
  );
}
