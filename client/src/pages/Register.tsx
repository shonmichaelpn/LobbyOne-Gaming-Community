import { MessageSquare, Search, Shield } from "lucide-react";

import RegisterForm from "@/components/forms/RegisterForm";
import AuthPageFrame from "@/components/auth/AuthPageFrame";
import AuthShowcase from "@/components/auth/AuthShowcase";
import AuthHeading from "@/components/auth/AuthHeading";
import AuthFooter from "@/components/auth/AuthFooter";

const SHOWCASE_FEATURES = [
  { icon: Search, title: "Find your server", text: "Browse public servers and jump straight in." },
  { icon: Shield, title: "Join a clan", text: "Team up with players who match your style." },
  { icon: MessageSquare, title: "Chat with friends", text: "Direct messages and clan chat in one place." },
];

const Register = () => {
  return (
    <AuthPageFrame
      variant="register"
      backLabel="Back to LobbyOne"
      showcase={
        <AuthShowcase
          badge="Welcome to LobbyOne"
          title="Build your squad."
          highlight="Start playing together."
          description="Create an account to find servers, join a clan and keep in touch with your friends."
          features={SHOWCASE_FEATURES}
        />
      }
    >
      <AuthHeading
        title="Create your account"
        subtitle="Join LobbyOne and start building your squad."
      />

      <RegisterForm />

      <AuthFooter prompt="Already have an account?" linkTo="/login" linkLabel="Log in" />
    </AuthPageFrame>
  );
};

export default Register;
