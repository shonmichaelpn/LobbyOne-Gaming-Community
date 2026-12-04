import { Link } from "react-router-dom";
import LoginForm from "@/components/forms/LoginForm";
import AuthPageFrame from "@/components/auth/AuthPageFrame";
import GoogleAuthButton from "@/components/auth/GoogleAuthButton";

import "./Login.css";

const Login = () => {
  return (
    <AuthPageFrame variant="login" backLabel="Back to Home">
      <div className="login-heading">
        <p className="login-eyebrow">PLAYER ACCESS</p>
        <h1>Welcome back</h1>
        <p className="login-subtitle">Sign in to continue your gaming journey.</p>
      </div>

      <LoginForm />

      <div className="login-divider">
        <span>OR</span>
      </div>
      <GoogleAuthButton className="google-login" />
      <p className="login-register">
        Don't have an account? <Link to="/register">Sign up now</Link>
      </p>
    </AuthPageFrame>
  );
};
export default Login;