import { nanoid } from "nanoid";
import Server from "./server.model.js";
import Channel from "../channel/channel.model.js";

export const createServer = async (req, res) => {
  try {
    const { name, description, isPublic } = req.body;

    if (!name) {
      return res.status(400).json({
        message: "Server name is required",
      });
    }

    let inviteCode;
    do {
        inviteCode = nanoid(10);
    } while (await Server.exists({ inviteCode }));

    const server = await Server.create({
      name,
      description,
      isPublic,
      owner: req.user._id,
      members: [req.user._id],
      inviteCode,
    });

    const channels = await Channel.insertMany([
      {
        server: server._id,
        name: "announcements",
        type: "text",
        position: 1,
      },
      {
        server: server._id,
        name: "general",
        type: "text",
        position: 2,
      },
    ]);

    server.channels = channels.map(channel => channel._id);

    await server.save();

    res.status(201).json({
      message: "Server created successfully",
      server,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Get Light/Basic Server Info //

export const getMyServers = async (req, res) => {
  try {
    const servers = await Server.find({
      members: req.user._id,
      isDeleted: false,
    })
      .select("name description icon inviteCode owner isPublic")
      .sort({ createdAt: -1 });

    res.status(200).json(servers);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Fetch Full Server Info //
export const getServerById = async (req, res) => {
  try {
    const { serverId } = req.params;

    const server = await Server.findOne({
        _id: serverId,
        isDeleted: false,
    })
      .populate("owner", "username displayName avatar")
      .populate("members", "username displayName avatar status");

    if (!server) {
      return res.status(404).json({
        message: "Server not found",
      });
    }

    const isMember = server.members.some(
      (member) => member._id.toString() === req.user._id.toString()
    );

    if (!server.isPublic && !isMember) {
      return res.status(403).json({
        message: "You are not a member of this server",
      });
    }

    res.status(200).json({
        server: {
            _id: server._id,
            name: server.name,
            description: server.description,
            icon: server.icon,
            banner: server.banner,
            owner: server.owner,
            members: server.members,
            memberCount: server.members.length,
            isPublic: server.isPublic,
            inviteCode: server.inviteCode,
        },
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


// Update Server --> Only Owner //
export const updateServer = async (req, res) => {
  try {
    const { serverId } = req.params;

    const {
      name,
      description,
      icon,
      banner,
      isPublic,
    } = req.body;

    const server = await Server.findOne({
        _id: serverId,
        isDeleted: false,
    });

    if (!server) {
      return res.status(404).json({
        message: "Server not found",
      });
    }

    if (server.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Only the server owner can update this server",
      });
    }

    const allowedUpdates = [
        "name",
        "description",
        "icon",
        "banner",
        "isPublic",
    ];

    allowedUpdates.forEach((field) => {
        if (req.body[field] !== undefined) {
            server[field] = req.body[field];
        }
    });

    await server.save();

    res.status(200).json({
      message: "Server updated successfully",
      server,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


// Delete a Server --> Trash 30 days //
export const deleteServer = async (req, res) => {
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

    if (server.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Only the server owner can delete this server",
      });
    }

    server.isDeleted = true;
    server.deletedAt = new Date();

    await server.save();

    res.status(200).json({
      message: "Server deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};


// Restore Server //
export const restoreServer = async (req, res) => {
    try {
        const { serverId } = req.params;

        const server = await Server.findById(serverId);

        if (!server) {
            return res.status(404).json({
                message: "Server not found",
            });
        }

        if (server.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                message: "Only the owner can restore this server",
            });
        }

        if (!server.isDeleted) {
            return res.status(400).json({
                message: "Server is not in trash",
            });
        }

        server.isDeleted = false;
        server.deletedAt = null;

        await server.save();

        res.status(200).json({
            message: "Server restored successfully",
            server,
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};

// View Trash //
export const getTrashServers = async (req, res) => {
    try {

        const servers = await Server.find({
            owner: req.user._id,
            isDeleted: true,
        });

        res.status(200).json({
          servers,
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};


// Join Server Through Invitation Code //
export const joinServer = async (req, res) => {
  try {
    const { inviteCode } = req.params;

    const server = await Server.findOne({
      inviteCode,
      isDeleted: false,
    });

    if (!server) {
      return res.status(404).json({
        message: "Invalid invite code",
      });
    }

    const isMember = server.members.some(
      (member) => member.toString() === req.user._id.toString()
    );

    if (isMember) {
      return res.status(400).json({
        message: "You are already a member of this server",
      });
    }

    server.members.push(req.user._id);

    await server.save();

    res.status(200).json({
      message: "Joined server successfully",
      server,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Leave Server //
export const leaveServer = async (req, res) => {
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

    if (server.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message:
          "Server owner cannot leave. Transfer ownership or delete the server.",
      });
    }

    const isMember = server.members.some(
      (member) => member.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(400).json({
        message: "You are not a member of this server",
      });
    }

    server.members = server.members.filter(
      (member) => member.toString() !== req.user._id.toString()
    );

    await server.save();

    res.status(200).json({
      message: "Left server successfully",
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// Generate New Invite Link //
export const regenerateInvite = async (req, res) => {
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

        if (server.owner.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                message: "Only the owner can regenerate the invite code",
            });
        }

        let inviteCode;

        do {
            inviteCode = nanoid(10);
        } while (await Server.exists({ inviteCode }));

        server.inviteCode = inviteCode;

        await server.save();

        res.status(200).json({
            message: "Invite code regenerated successfully",
            inviteCode,
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
};