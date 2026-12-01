const config = require("../config");
const mongoose = require("mongoose");
const User = require("../models/User");

const username = process.argv.find((a) => a.startsWith("--user="))?.split("=")[1];
const role = process.argv.find((a) => a.startsWith("--role="))?.split("=")[1];

async function main() {
    if (!username || !["user", "admin"].includes(role)) {
        console.error('Usage: node scripts/set-role.js --user=<username> --role=<user|admin>');
        process.exit(1);
    }

    await mongoose.connect(config.mongoUri);

    try {
        const user = await User.findOneAndUpdate(
            { username: username.toLowerCase() },
            { role },
            { new: true }
        );
        if (!user) {
            console.error(`No user named "${username}"`);
            process.exitCode = 1;
            return;
        }
        console.log(`${user.username} is now ${user.role}`);
        console.log("They must sign out and back in for the change to take effect.");
    } finally {
        await mongoose.disconnect();
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});