import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "../components/navigation/BrandLogo";

import "./Login.css";

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    setError("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || "Login failed"
        );
      }

      login(data.user);

      navigate("/home");
    } catch (error) {
      console.error("❌ Login failed:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="login-page">

      {/* Ambient background */}
      <div className="login-orb login-orb-one" />
      <div className="login-orb login-orb-two" />
      <div className="login-grid" />

      {/* Top branding */}
      <header className="login-header">
        <Link to="/" className="login-brand">
          <BrandLogo className="login-brand-mark" />
          LobbyOne
        </Link>

        <Link to="/" className="login-back">
          <ArrowLeft aria-hidden="true" size={15} />
          Back to Home
        </Link>
      </header>

      {/* Login content */}
      <section className="login-content">

        <div className="login-card">

          <div className="login-heading">
            <p className="login-eyebrow">
              PLAYER ACCESS
            </p>

            <h1>Welcome back</h1>

            <p className="login-subtitle">
              Sign in to continue your gaming journey.
            </p>
          </div>

          <form
            className="login-form"
            onSubmit={handleSubmit}
          >

            {/* Email */}
            <div className="login-field">
              <label htmlFor="email">
                Email
              </label>

              <div className="login-input-wrap">
                <Mail className="login-input-icon" aria-hidden="true" size={17} />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div className="login-field">
              <label htmlFor="password">
                Password
              </label>

              <div className="login-input-wrap">
                <Lock className="login-input-icon" aria-hidden="true" size={17} />
                <input
                  id="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() =>
                    setShowPassword(
                      (previous) => !previous
                    )
                  }
                >
                  {showPassword ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}

            {/* Options */}
            <div className="login-options">
              <label className="remember-me">
                <input type="checkbox" />
                <span className="remember-box" aria-hidden="true" />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="forgot-password"
              >
                Forgot password?
              </button>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="login-submit"
              disabled={isLoading}
            >
              {isLoading && <Loader2 className="login-spinner" aria-hidden="true" size={17} />}
              {isLoading ? "LOGGING IN..." : "LOGIN"}
            </button>

          </form>

          {/* Divider */}
          <div className="login-divider">
            <span>OR</span>
          </div>

          {/* Google */}
          <button
            type="button"
            className="google-login"
            disabled
            title="Coming soon"
          >
            <svg className="google-icon" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.4-.4-3.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.6 6.1 29.6 4 24 4 16.3 4 9.6 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.5 0 10.4-1.9 14.3-5.1l-6.6-5.6C29.6 35.1 26.9 36 24 36c-5.3 0-9.7-3.1-11.3-7.9l-6.6 5.1C9.5 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.3 5.7l6.6 5.6C40.8 36.6 44 30.9 44 24c0-1.2-.1-2.4-.4-3.5z" />
            </svg>
            Continue with Google
          </button>

          {/* Register */}
          <p className="login-register">
            Don't have an account?{" "}
            <Link to="/register">
              Sign up now
            </Link>
          </p>

        </div>
      </section>
    </main>
  );
};
export default Login;