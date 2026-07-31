import Channel from "./channel.model.js";
import Server from "../server/server.model.js";
import { isServerOwner } from "../../utils/serverHelpers.js";

const CHANNEL_TYPES = ["text", "voice"];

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

    const server = await Server.findOne({
      _id: serverId,
      isDeleted: false,
    });

    if (!server) {
      return res.status(404).json({
        message: "Server not found",
      });
    }

    if (!name) {
      return res.status(400).json({
        message: "Channel name is required",
      });
    }

    const channelName = name.trim().toLowerCase();

    if (!channelName) {
      return res.status(400).json({
        message: "Channel name cannot be empty",
      });
    }

    const channelType = type || "text";

    if (!CHANNEL_TYPES.includes(channelType)) {
    return res.status(400).json({
        message: "Invalid channel type",
    });
    }

    if (!isServerOwner(server, req.user._id)) {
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
      name: channelName,
      type: channelType,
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

// Get channels by ID //
export const getChannelById = async (req, res) => {
  try {
    const { channelId } = req.params;

    const channel = await Channel.findOne({
      _id: channelId,
      isDeleted: false,
    });

    if (!channel) {
      return res.status(404).json({
        message: "Channel not found",
      });
    }

    const server = await Server.findOne({
      _id: channel.server,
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
        message: "You are not a member of this server"
      });
    }

    res.status(200).json({
      channel,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Update channel info //
export const updateChannel = async (req, res) => {
  try {
    const { channelId } = req.params;
    const { name, type } = req.body;

    const channel = await Channel.findOne({
      _id: channelId,
      isDeleted: false,
    });

    if (!channel) {
      return res.status(404).json({
        message: "Channel not found",
      });
    }

    const server = await Server.findOne({
      _id: channel.server,
      isDeleted: false,
    });

    if (!server) {
      return res.status(404).json({
        message: "Server not found",
      });
    }

    if (!isServerOwner(server, req.user._id)) {
      return res.status(403).json({
        message: "Only the server owner can update channels",
      });
    }

    if (name !== undefined) {
      const channelName = name.trim().toLowerCase();

      if (!channelName) {
        return res.status(400).json({
          message: "Channel name cannot be empty",
        });
      }

      const existingChannel = await Channel.findOne({
        server: server._id,
        name: channelName,
        isDeleted: false,
        _id: { $ne: channelId },
      });

      if (existingChannel) {
        return res.status(400).json({
          message: "Channel name already exists",
        });
      }

      channel.name = channelName;
    }

    if (type !== undefined) {
      if (!CHANNEL_TYPES.includes(type)) {
        return res.status(400).json({
          message: "Invalid channel type",
        });
      }

      channel.type = type;
    }

    await channel.save();

    res.status(200).json({
      message: "Channel updated successfully",
      channel,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Delete channel - soft delete for some time //
export const deleteChannel = async (req, res) => {
  try {
    const { channelId } = req.params;

    const channel = await Channel.findOne({
      _id: channelId,
      isDeleted: false,
    });

    if (!channel) {
      return res.status(404).json({
        message: "Channel not found",
      });
    }

    const server = await Server.findOne({
      _id: channel.server,
      isDeleted: false,
    });

    if (!server) {
      return res.status(404).json({
        message: "Server not found",
      });
    }
 
    const activeChannelCount = await Channel.countDocuments({
      server: server._id,
      isDeleted: false,
    });

    if (activeChannelCount === 1) {
      return res.status(400).json({
        message: "A server must have at least one channel",
      });
    }

    if (!isServerOwner(server, req.user._id)) {
      return res.status(403).json({
        message: "Only the server owner can delete channels",
      });
    }

    channel.isDeleted = true;
    await channel.save();

    server.channels = server.channels.filter(
      (id) => id.toString() !== channel._id.toString()
    );

    await server.save();

    res.status(200).json({
      message: "Channel deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Reorder channels //
export const reorderChannels = async (req, res) => {
  try {
    const { serverId, channels } = req.body;

    if (!serverId || !Array.isArray(channels)) {
      return res.status(400).json({
        message: "Invalid request",
      });
    }

    const server = await Server.findOne({
      _id: serverId,
      isDeleted: false,
    });

    if (!server) {
      return res.status(404).json({
        message: "Server not found",
      });
    }

    if (!isServerOwner(server, req.user._id)) {
      return res.status(403).json({
        message: "Only the server owner can reorder channels",
      });
    }

    for (const item of channels) {
      await Channel.findOneAndUpdate(
        {
          _id: item.id,
          server: serverId,
          isDeleted: false,
        },
        {
          position: item.position,
        }
      );
    }

    const updatedChannels = await Channel.find({
      server: serverId,
      isDeleted: false,
    }).sort({ position: 1 });

    res.status(200).json({
      message: "Channels reordered successfully",
      channels: updatedChannels,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};