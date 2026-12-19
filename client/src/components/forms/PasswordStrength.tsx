// A simple, advisory password meter. It never blocks submitting; the server
// stays the source of truth for what a valid password is.

const LABELS = ["", "Too short", "Fair", "Good", "Strong"] as const;

export function getPasswordStrength(password: string): 0 | 1 | 2 | 3 | 4 {
  if (!password) return 0;
  if (password.length < 8) return 1;

  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) => pattern.test(password)).length;

  if (variety >= 3 && password.length >= 12) return 4;
  if (variety >= 3 || password.length >= 12) return 3;
  return 2;
}

export default function PasswordStrength({ password }: { password: string }) {
  const level = getPasswordStrength(password);

  if (level === 0) return <>Use 8 or more characters.</>;

  return (
    <div className="auth-strength" data-level={level}>
      <div className="auth-strength-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((bar) => (
          <span key={bar} className={`auth-strength-bar${bar <= level ? " is-on" : ""}`} />
        ))}
      </div>
      <span className="auth-strength-label" aria-live="polite">
        {LABELS[level]}
      </span>
    </div>
  );
}
