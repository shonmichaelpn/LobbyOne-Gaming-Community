import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { AuthProvider } from "./context/AuthContext";
import { ClanProvider } from "./context/ClanContext";
import { ThemeProvider } from "./context/ThemeContext.tsx";
import { SocketProvider } from "./socket/SocketProvider";

import "./index.css";
import "./styles/themes.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AuthProvider>
      <ThemeProvider>
        <ClanProvider>
          <SocketProvider>
            <App />
          </SocketProvider>
        </ClanProvider>
      </ThemeProvider>
    </AuthProvider>
  </StrictMode>
);