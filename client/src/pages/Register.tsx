import { Link } from "react-router-dom";
import RegisterForm from "@/components/forms/RegisterForm";
import AuthPageFrame from "@/components/auth/AuthPageFrame";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";

import "./Register.css";

const Register = () => {
  return (
    <AuthPageFrame variant="register" backLabel="Back to LobbyOne">
      <div className="register-heading">
        <p className="register-eyebrow">NEW PLAYER</p>
        <h1>Create your account</h1>
        <p className="register-subtitle">Join LobbyOne and start building your squad.</p>
      </div>

      <RegisterForm />

      <div className="register-divider">
        <span>OR</span>
      </div>

      <GoogleAuthButton className="google-register" />

      <p className="register-login-link">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthPageFrame>
  );
};
export default Register;
