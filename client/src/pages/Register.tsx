import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  AtSign,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "../components/navigation/BrandLogo";

import "./Register.css";

const Register = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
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
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          username,
          displayName,
          email,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || "Registration failed"
        );
      }

      // Registration also creates the session,
      // so store the returned user in AuthContext.
      login(data.user);

      navigate("/home");
    } catch (error) {
      console.error("❌ Registration failed:", error);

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
    <main className="register-page">

      {/* Ambient background */}
      <div className="register-orb register-orb-one" />
      <div className="register-orb register-orb-two" />
      <div className="register-grid" />

      {/* Top branding */}
      <header className="register-header">
        <Link to="/" className="register-brand">
          <BrandLogo className="register-brand-mark" />
          LobbyOne
        </Link>

        <Link to="/" className="register-back">
          <ArrowLeft aria-hidden="true" size={15} />
          Back to LobbyOne
        </Link>
      </header>

      {/* Register content */}
      <section className="register-content">

        <div className="register-card">

          <div className="register-heading">
            <p className="register-eyebrow">
              NEW PLAYER
            </p>

            <h1>Create your account</h1>

            <p className="register-subtitle">
              Join LobbyOne and start building your squad.
            </p>
          </div>

          <form
            className="register-form"
            onSubmit={handleSubmit}
          >

            {/* Username */}
            <div className="register-field">
              <label htmlFor="username">
                Username
              </label>

              <div className="register-input-wrap">
                <AtSign className="register-input-icon" aria-hidden="true" size={17} />
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value)
                  }
                  placeholder="yourhandle"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            {/* Display Name */}
            <div className="register-field">
              <label htmlFor="displayName">
                Display Name
              </label>

              <div className="register-input-wrap">
                <User className="register-input-icon" aria-hidden="true" size={17} />
                <input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) =>
                    setDisplayName(e.target.value)
                  }
                  placeholder="How others see you"
                  autoComplete="name"
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div className="register-field">
              <label htmlFor="email">
                Email
              </label>

              <div className="register-input-wrap">
                <Mail className="register-input-icon" aria-hidden="true" size={17} />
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
            <div className="register-field">
              <label htmlFor="password">
                Password
              </label>

              <div className="register-input-wrap register-password">
                <Lock className="register-input-icon" aria-hidden="true" size={17} />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                >
                  {showPassword ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <p className="register-error" role="alert">
                {error}
              </p>
            )}

            {/* Terms */}
            <label className="register-terms">
              <input type="checkbox" required />
              <span className="terms-box" aria-hidden="true" />
              <span>
                I agree to the <Link to="/terms">Terms &amp; Conditions</Link>
              </span>
            </label>

            {/* Submit */}
            <button
              type="submit"
              className="register-submit"
              disabled={isLoading}
            >
              {isLoading && <Loader2 className="register-spinner" aria-hidden="true" size={17} />}
              {isLoading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
            </button>

          </form>

          <div className="register-divider">
            <span>OR</span>
          </div>

          <button
            type="button"
            className="google-register"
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

          {/* Login link */}
          <p className="register-login-link">
            Already have an account?{" "}
            <Link to="/login">
              Log in
            </Link>
          </p>

        </div>
      </section>
    </main>
  );
};
export default Register;
