import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

import FormField, { type FormFieldProps } from "./FormField";

type PasswordInputProps = Omit<FormFieldProps, "icon" | "type" | "trailing">;

// A password field that owns its own show/hide state, so the forms no longer
// need a `showPassword` variable each.
function PasswordInput(props: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <FormField
      {...props}
      icon={Lock}
      type={isVisible ? "text" : "password"}
      trailing={
        <button
          type="button"
          className="password-toggle"
          aria-label={isVisible ? "Hide password" : "Show password"}
          aria-pressed={isVisible}
          onClick={() => setIsVisible((visible) => !visible)}
        >
          {isVisible
            ? <EyeOff aria-hidden="true" size={17} />
            : <Eye aria-hidden="true" size={17} />}
        </button>
      }
    />
  );
}

export default PasswordInput;
