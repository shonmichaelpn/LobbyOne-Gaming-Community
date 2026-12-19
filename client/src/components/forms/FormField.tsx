import type { InputHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type FormFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: string;
  /** Hide the visible label (the placeholder carries it); screen readers still get it via aria-label. */
  hideLabel?: boolean;
  icon: LucideIcon;
  /** Small helper text (or a widget such as a strength meter) under the input. */
  hint?: ReactNode;
  /** Extra class on the input wrapper. */
  wrapClassName?: string;
  /** Anything that sits inside the wrapper after the input, e.g. a show/hide button. */
  trailing?: ReactNode;
};

// One labelled input with a leading icon, used by the login and register forms.
function FormField({
  id,
  label,
  hideLabel = false,
  icon: Icon,
  hint,
  wrapClassName,
  trailing,
  ...inputProps
}: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const wrapClasses = ["auth-input-wrap", trailing ? "has-trailing" : "", wrapClassName]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="auth-field">
      {!hideLabel && <label htmlFor={id}>{label}</label>}
      <div className={wrapClasses}>
        <Icon className="auth-input-icon" aria-hidden="true" size={17} />
        <input
          id={id}
          aria-label={hideLabel ? label : undefined}
          aria-describedby={hintId}
          {...inputProps}
        />
        {trailing}
      </div>
      {hint && (
        <div id={hintId} className="auth-hint">
          {hint}
        </div>
      )}
    </div>
  );
}

export default FormField;
