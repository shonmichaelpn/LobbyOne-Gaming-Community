import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AtSign, Loader2, Mail, User } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { fetchJson } from "@/lib/fetchJson";
import FormField from "./FormField";
import PasswordInput from "./PasswordInput";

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
    <form className="register-form" onSubmit={handleSubmit}>
      <FormField
        variant="register"
        id="username"
        label="Username"
        icon={AtSign}
        type="text"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        placeholder="yourhandle"
        autoComplete="username"
        required
      />

      <FormField
        variant="register"
        id="displayName"
        label="Display Name"
        icon={User}
        type="text"
        value={displayName}
        onChange={(event) => setDisplayName(event.target.value)}
        placeholder="How others see you"
        autoComplete="name"
        required
      />

      <FormField
        variant="register"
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
        variant="register"
        id="password"
        label="Password"
        wrapClassName="register-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="At least 8 characters"
        autoComplete="new-password"
        required
      />

      {error && <p className="register-error" role="alert">{error}</p>}

      <button type="submit" className="register-submit" disabled={isLoading}>
        {isLoading && <Loader2 className="register-spinner" aria-hidden="true" size={17} />}
        {isLoading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}
      </button>
    </form>
  );
}

export default RegisterForm;
