import { createContext, useContext, useEffect } from "react";
import socket from "./socket";
import { useAuth } from "../context/AuthContext";

const SocketContext = createContext(socket);

export const SocketProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      return;
    }

    const handleConnect = () => {
      console.log("✅ Socket connected:", socket.id);

      socket.emit("clan:join", "6a6c3cc5aa13f2aee6bea395");
    };

    const handleConnectError = (error: Error) => {
      console.error(
        "❌ Socket connection error:",
        error.message
      );
    };

    const handleClanJoined = (data: { clanId: string }) => {
      console.log("✅ Joined clan room:", data.clanId);
    };

    const handleClanError = (data: { message: string }) => {
      console.error("❌ Clan join failed:", data.message);
    };

    const handleClanMessage = (message: unknown) => {
  console.log("📨 Clan message received:", message);
};

    socket.on("clan:joined", handleClanJoined);
    socket.on("clan:error", handleClanError);
    socket.on("clan:message", handleClanMessage);
    socket.on("connect", handleConnect);
    socket.on("connect_error", handleConnectError);

    // User is authenticated, so connect now.
    socket.connect();

    return () => {
      socket.off("clan:message", handleClanMessage);
      socket.off("clan:joined", handleClanJoined);
      socket.off("clan:error", handleClanError);
      socket.off("connect", handleConnect);
      socket.off("connect_error", handleConnectError);

      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, [user]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  return useContext(SocketContext);
};