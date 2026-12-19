import { Server, Shield, Users } from "lucide-react";

import LoginForm from "@/components/forms/LoginForm";
import AuthPageFrame from "@/components/auth/AuthPageFrame";
import AuthShowcase from "@/components/auth/AuthShowcase";
import AuthHeading from "@/components/auth/AuthHeading";
import AuthFooter from "@/components/auth/AuthFooter";

const SHOWCASE_FEATURES = [
  { icon: Server, title: "Your servers", text: "Channels and conversations, right where you left them." },
  { icon: Shield, title: "Your clan", text: "Catch up with your clan chat." },
  { icon: Users, title: "Friends online", text: "See who is around to play." },
];

const Login = () => {
  return (
    <AuthPageFrame
      variant="login"
      backLabel="Back to Home"
      showcase={
        <AuthShowcase
          badge="Good to see you"
          title="Jump back into"
          highlight="the lobby."
          description="Sign in to pick up where you left off."
          features={SHOWCASE_FEATURES}
        />
      }
    >
      <AuthHeading
        eyebrow="PLAYER ACCESS"
        title="Welcome back"
        subtitle="Sign in to continue your gaming journey."
      />

      <LoginForm />

      <AuthFooter prompt="Don't have an account?" linkTo="/register" linkLabel="Sign up now" />
    </AuthPageFrame>
  );
};

export default Login;
