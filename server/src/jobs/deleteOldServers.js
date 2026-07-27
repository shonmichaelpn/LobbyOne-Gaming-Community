import cron from "node-cron";
import Server from "../modules/server/server.model.js";

cron.schedule("0 0 * * *", async () => {

    const thirtyDaysAgo = new Date();

    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const deletedServers = await Server.find({
        isDeleted: true,
        deletedAt: {
            $lte: thirtyDaysAgo,
        },
    });

    for (const server of deletedServers) {

        // Later:
        // delete channels
        // delete messages
        // delete voice rooms

        await server.deleteOne();
    }

    console.log("Old deleted servers cleaned");

});