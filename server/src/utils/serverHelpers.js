export const isServerOwner = (server, userId) =>
  server.owner.toString() === userId.toString();