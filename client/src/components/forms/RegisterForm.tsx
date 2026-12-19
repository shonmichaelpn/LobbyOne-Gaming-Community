import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, AtSign, CircleAlert, Loader2, Mail, User } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { fetchJson } from "@/lib/fetchJson";
import FormField from "./FormField";
import PasswordInput from "./PasswordInput";
import PasswordStrength from "./PasswordStrength";

function RegisterForm() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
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
      }>("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, displayName, email, password }),
      });
      if (!response.ok) {
        throw new Error(data?.message || "Registration failed");
      }
      if (!data?.user) throw new Error("Unexpected registration response");

      login(data.user);
      navigate("/home");
    } catch (error) {
      console.error("Registration failed:", error);
      setError(error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit}>
      <FormField
        id="username"
        label="Username"
        hideLabel
        icon={AtSign}
        type="text"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        placeholder="Username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
      />

      <FormField
        id="displayName"
        label="Display Name"
        hideLabel
        icon={User}
        type="text"
        value={displayName}
        onChange={(event) => setDisplayName(event.target.value)}
        placeholder="Display Name"
        autoComplete="name"
        required
      />

      <FormField
        id="email"
        label="Email"
        hideLabel
        icon={Mail}
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="Email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
      />

      <PasswordInput
        id="password"
        label="Password"
        hideLabel
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Password"
        autoComplete="new-password"
        hint={<PasswordStrength password={password} />}
        required
      />

      {error && (
        <p className="auth-error" role="alert">
          <CircleAlert aria-hidden="true" size={16} />
          <span>{error}</span>
        </p>
      )}

      <button type="submit" className="auth-submit" disabled={isLoading}>
        {isLoading ? (
          <Loader2 className="auth-spinner" aria-hidden="true" size={17} />
        ) : null}
        {isLoading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
        {!isLoading && <ArrowRight aria-hidden="true" size={16} />}
      </button>
    </form>
  );
}

export default RegisterForm;
