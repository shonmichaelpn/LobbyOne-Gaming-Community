import type { InputHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type FormVariant = "login" | "register";

export type FormFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Picks the CSS prefix: "login" -> login-field, "register" -> register-field. */
  variant: FormVariant;
  /** Extra class on the input wrapper (Register's password field needs one). */
  wrapClassName?: string;
  /** Anything that sits inside the wrapper after the input, e.g. a show/hide button. */
  trailing?: ReactNode;
};

// One labelled input with a leading icon. Login and Register used to repeat
// this markup for every field; the only difference was the CSS prefix.
function FormField({
  id,
  label,
  icon: Icon,
  variant,
  wrapClassName,
  trailing,
  ...inputProps
}: FormFieldProps) {
  const wrapClasses = [`${variant}-input-wrap`, wrapClassName].filter(Boolean).join(" ");

  return (
    <div className={`${variant}-field`}>
      <label htmlFor={id}>{label}</label>
      <div className={wrapClasses}>
        <Icon className={`${variant}-input-icon`} aria-hidden="true" size={17} />
        <input id={id} {...inputProps} />
        {trailing}
      </div>
    </div>
  );
}

export default FormField;
