import type { LucideIcon } from "lucide-react";

type ShowcaseFeature = {
  icon: LucideIcon;
  title: string;
  text: string;
};

type AuthShowcaseProps = {
  badge: string;
  title: string;
  /** The part of the headline drawn in the theme gradient, on its own line. */
  highlight: string;
  description: string;
  features: ShowcaseFeature[];
};

// The left panel on the login and register pages. Hidden on narrow screens.
export default function AuthShowcase({ badge, title, highlight, description, features }: AuthShowcaseProps) {
  return (
    <aside className="auth-showcase">
      <div className="auth-showcase-intro">
        <span className="auth-showcase-badge">{badge}</span>
        <h2>
          {title} <span className="auth-gradient-text">{highlight}</span>
        </h2>
        <p className="auth-showcase-description">{description}</p>
      </div>

      <ul className="auth-features">
        {features.map(({ icon: Icon, title: featureTitle, text }) => (
          <li className="auth-feature" key={featureTitle}>
            <span className="auth-feature-icon">
              <Icon aria-hidden="true" size={20} />
            </span>
            <div>
              <strong>{featureTitle}</strong>
              <span>{text}</span>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
