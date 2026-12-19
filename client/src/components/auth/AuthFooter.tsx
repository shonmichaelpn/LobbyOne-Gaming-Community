import { Link } from "react-router-dom";

import GoogleAuthButton from "./GoogleAuthButton";

type AuthFooterProps = {
  prompt: string;
  linkTo: string;
  linkLabel: string;
};

// Everything under the form: the "OR" divider, the Google button and the
// link to the other auth page.
export default function AuthFooter({ prompt, linkTo, linkLabel }: AuthFooterProps) {
  return (
    <>
      <div className="auth-divider">
        <span>OR</span>
      </div>

      <GoogleAuthButton />

      <p className="auth-switch">
        {prompt} <Link to={linkTo}>{linkLabel}</Link>
      </p>
    </>
  );
}
