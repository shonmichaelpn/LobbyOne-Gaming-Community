import { useState, type FormEvent } from "react";
import { Loader2, Mail } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";
import { fetchJson } from "@/lib/fetchJson";
import FormField from "./FormField";
import PasswordInput from "./PasswordInput";

function LoginForm() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const { response, data } = await fetchJson<{
        user?: Parameters<typeof login>[0];
        message?: string;
      }>("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) {
        throw new Error(data?.message || "Login failed");
      }
      if (!data?.user) throw new Error("Unexpected login response");

      login(data.user);
      navigate("/home");
    } catch (error) {
      console.error("Login failed:", error);
      setError(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <FormField
        variant="login"
        id="email"
        label="Email"
        icon={Mail}
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="you@example.com"
        autoComplete="email"
        required
      />

      <PasswordInput
        variant="login"
        id="password"
        label="Password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Enter your password"
        autoComplete="current-password"
        required
      />

      {error && <p className="login-error" role="alert">{error}</p>}

      <div className="login-options">
        <label className="remember-me">
          <input type="checkbox" />
          <span className="remember-box" aria-hidden="true" />
          <span>Remember me</span>
        </label>
        <button type="button" className="forgot-password">Forgot password?</button>
      </div>

      <button type="submit" className="login-submit" disabled={isLoading}>
        {isLoading && <Loader2 className="login-spinner" aria-hidden="true" size={17} />}
        {isLoading ? "LOGGING IN..." : "LOGIN"}
      </button>
    </form>
  );
}

export default LoginForm;
