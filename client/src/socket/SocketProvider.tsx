import {
  createContext,
  useContext,
  useEffect,
} from "react";

import socket from "./socket";
import { useAuth } from "../context/AuthContext";
import { useClan } from "../context/ClanContext";

const SocketContext = createContext(socket);

export const SocketProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { user } = useAuth();
  const { clan, isLoading: clanLoading } = useClan();

  useEffect(() => {
    if (!user || clanLoading) {
      console.log("🔌 Socket connection postponed:", {
        hasUser: Boolean(user),
        clanLoading,
      });
      return;
    }

    const handleConnect = () => {
      console.log("✅ Socket connected:", socket.id);

      if (clan) {
        socket.emit("clan:join", clan._id);
      }
    };

    const handleConnectError = (error: Error) => {
      console.error(
        "❌ Socket connection error:",
        error.message
      );
    };

    const handleClanJoined = (data: { clanId: string }) => {
      console.log(
        "✅ Joined clan room:",
        data.clanId
      );
    };

    const handleClanError = (data: { message: string }) => {
      console.error(
        "❌ Clan join failed:",
        data.message
      );
    };

    const handleClanMessage = (message: unknown) => {
      console.log(
        "📨 Clan message received:",
        message
      );
    };

    socket.on("clan:joined", handleClanJoined);
    socket.on("clan:error", handleClanError);
    socket.on(
      "clan:message",
      handleClanMessage
    );
    socket.on("connect", handleConnect);
    socket.on(
      "connect_error",
      handleConnectError
    );

    console.log("🔌 Starting socket connection:", {
      connected: socket.connected,
      clan: clan?._id ?? null,
    });

    socket.connect();

    // Calling connect() is a no-op for an existing connection, so handle that
    // state explicitly rather than waiting for a new "connect" event.
    if (socket.connected) {
      handleConnect();
    }

    return () => {
      socket.off(
        "clan:message",
        handleClanMessage
      );
      socket.off(
        "clan:joined",
        handleClanJoined
      );
      socket.off(
        "clan:error",
        handleClanError
      );
      socket.off(
        "connect",
        handleConnect
      );
      socket.off(
        "connect_error",
        handleConnectError
      );

      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, [user, clan, clanLoading]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  return useContext(SocketContext);
};
