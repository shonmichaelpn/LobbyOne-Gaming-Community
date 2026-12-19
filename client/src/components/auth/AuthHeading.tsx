type AuthHeadingProps = {
  eyebrow?: string;
  title: string;
  subtitle: string;
};

// The title block at the top of the auth card.
export default function AuthHeading({ eyebrow, title, subtitle }: AuthHeadingProps) {
  return (
    <div className="auth-heading">
      {eyebrow && <p className="auth-eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      <p className="auth-subtitle">{subtitle}</p>
    </div>
  );
}
