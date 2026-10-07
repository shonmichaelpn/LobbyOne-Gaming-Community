import { Server } from "socket.io";
import socketAuth from "./socket.auth.js";
import User from "../modules/user/user.model.js";

import { isClanMember } from "../utils/clanHelpers.js";
import ServerModel from "../modules/server/server.model.js";
import Channel from "../modules/channel/channel.model.js";

import {
  sendClanMessage as sendClanMessageService,
} from "../services/clanMessage.service.js";
import {
  sendChannelMessage as sendChannelMessageService,
} from "../services/channelMessage.service.js";

const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL,
      credentials: true,
    },
  });

  io.use(socketAuth);

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();
    const userRoom = `user:${userId}`;

    socket.join(userRoom);
    socket.data.clanIds = new Set();
    socket.data.serverIds = new Set();
    socket.data.channelIds = new Set();

    void User.findByIdAndUpdate(userId, { status: "online" });

    console.log(
      `Socket connected: ${socket.user.username}`
    );

    socket.on("clan:join", async (clanId) => {
      try {
        console.log(
          `${socket.user.username} wants to join clan: ${clanId}`
        );

        const member = await isClanMember(
          clanId,
          socket.user._id
        );

        if (!member) {
          console.log(
            `${socket.user.username} is not a member of clan: ${clanId}`
          );

          return socket.emit("clan:error", {
            message:
              "You are not a member of this clan",
          });
        }

        socket.join(`clan:${clanId}`);
        socket.data.clanIds.add(clanId.toString());

        io.to(`clan:${clanId}`).emit("clan:member:presence", {
          userId,
          status: "online",
        });

        console.log(
          `${socket.user.username} joined clan:${clanId}`
        );

        socket.emit("clan:joined", {
          clanId,
        });
      } catch (error) {
        console.error("Clan join error:", error);

        socket.emit("clan:error", {
          message: "Unable to join clan",
        });
      }
    });

    socket.on("clan:message", async (data) => {
      try {
        const {
          clanId,
          content,
          replyTo,
          attachments,
          mentions,
        } = data;

        const clanMessage =
          await sendClanMessageService({
            clanId,
            senderId: socket.user._id,
            content,
            replyTo,
            attachments,
            mentions,
          });

        io.to(`clan:${clanId}`).emit(
          "clan:message",
          clanMessage
        );
      } catch (error) {
        console.error(
          "Clan message error:",
          error
        );

        socket.emit("clan:error", {
          message:
            error.message ||
            "Unable to send message",
        });
      }
    });

    socket.on("server:join", async ({ serverId, channelId } = {}, acknowledge) => {
      try {
        if (!serverId) {
          const error = { message: "Server ID is required" };
          acknowledge?.({ ok: false, ...error });
          return socket.emit("server:error", error);
        }

        const server = await ServerModel.findOne({
          _id: serverId,
          isDeleted: false,
        });

        if (!server) {
          const error = { message: "Server not found" };
          acknowledge?.({ ok: false, ...error });
          return socket.emit("server:error", error);
        }

        const isMember = server.members.some(
          (memberId) => memberId.toString() === socket.user._id.toString()
        );

        if (!isMember) {
          const error = { message: "You are not a member of this server" };
          acknowledge?.({ ok: false, ...error });
          return socket.emit("server:error", error);
        }

        let channel = null;
        if (channelId) {
          channel = await Channel.findOne({
            _id: channelId,
            server: serverId,
            type: "text",
            isDeleted: false,
          });

          if (!channel) {
            const error = { message: "Text channel not found in this server" };
            acknowledge?.({ ok: false, ...error });
            return socket.emit("server:error", error);
          }
        }

        for (const joinedServerId of [...socket.data.serverIds]) {
          if (joinedServerId !== serverId.toString()) {
            socket.leave(`server:${joinedServerId}`);
            socket.data.serverIds.delete(joinedServerId);
          }
        }

        for (const joinedChannelId of [...socket.data.channelIds]) {
          if (joinedChannelId !== channelId?.toString()) {
            socket.leave(`channel:${joinedChannelId}`);
            socket.data.channelIds.delete(joinedChannelId);
          }
        }

        socket.join(`server:${serverId}`);
        socket.data.serverIds.add(serverId.toString());

        if (channelId) {
          socket.join(`channel:${channelId}`);
          socket.data.channelIds.add(channelId.toString());
        }

        socket.emit("server:joined", { serverId });
        acknowledge?.({ ok: true, serverId, channelId: channel?._id.toString() ?? null });
      } catch (error) {
        console.error("Server join error:", error);
        const response = {
          message: error.message || "Unable to join server",
        };
        acknowledge?.({ ok: false, ...response });
        socket.emit("server:error", response);
      }
    });

    socket.on("server:message", async (data, acknowledge) => {
      try {
        const { serverId, channelId, content, replyTo, attachments, mentions } = data;

        const channelMessage = await sendChannelMessageService({
          serverId,
          channelId,
          senderId: socket.user._id,
          content,
          replyTo,
          attachments,
          mentions,
        });

        socket.to(`channel:${channelId}`).emit("server:message", channelMessage);
        acknowledge?.({ ok: true, channelMessage });
      } catch (error) {
        console.error("Server message error:", error);
        const response = {
          message: error.message || "Unable to send message",
        };
        acknowledge?.({ ok: false, ...response });
        socket.emit("server:error", response);
      }
    });

    socket.on("disconnect", async () => {
      const remainingConnections = io.sockets.adapter.rooms.get(userRoom)?.size ?? 0;

      if (remainingConnections === 0) {
        await User.findByIdAndUpdate(userId, { status: "offline" });

        for (const clanId of socket.data.clanIds) {
          io.to(`clan:${clanId}`).emit("clan:member:presence", {
            userId,
            status: "offline",
          });
        }
      }

      console.log(
        `Socket disconnected: ${socket.user.username}`
      );
    });
  });

  return io;
};

export default initializeSocket;
