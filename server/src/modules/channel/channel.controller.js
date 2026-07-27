import Channel from "./channel.model.js";
import Server from "../server/server.model.js";

export const getServerChannels = async (req, res) => {
  try {
    const { serverId } = req.params;

    const server = await Server.findOne({
      _id: serverId,
      isDeleted: false,
    });

    if (!server) {
      return res.status(404).json({
        message: "Server not found",
      });
    }

    const isMember = server.members.some(
      (member) => member.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not a member of this server",
      });
    }

    const channels = await Channel.find({
      server: serverId,
      isDeleted: false,
    }).sort({ position: 1 });

    res.status(200).json({
      channels,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


export const createChannel = async (req, res) => {
  try {
    const { serverId } = req.params;
    const { name, type } = req.body;

    if (!name) {
      return res.status(400).json({
        message: "Channel name is required",
      });
    }

    const channelName = name.trim().toLowerCase();

    const server = await Server.findOne({
      _id: serverId,
      isDeleted: false,
    });

    const CHANNEL_TYPES = ["text", "voice"];

    if (!CHANNEL_TYPES.includes(type)) {
    return res.status(400).json({
        message: "Invalid channel type",
    });
    }

    if (!server) {
      return res.status(404).json({
        message: "Server not found",
      });
    }

    if (server.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Only the server owner can create channels",
      });
    }

    const existingChannel = await Channel.findOne({
      server: serverId,
      name: channelName,
      isDeleted: false,
    });

    if (existingChannel) {
      return res.status(400).json({
        message: "Channel name already exists",
      });
    }

    const lastChannel = await Channel.findOne({
      server: serverId,
      isDeleted: false,
    }).sort({ position: -1 });

    const position = lastChannel ? lastChannel.position + 1 : 1;

    const channel = await Channel.create({
      server: serverId,
      name,
      type: type || "text",
      position,
    });

    server.channels.push(channel._id);

    await server.save();

    res.status(201).json({
      message: "Channel created successfully",
      channel,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};