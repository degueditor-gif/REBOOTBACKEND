const { Client, Intents, MessageEmbed } = require("discord.js");
const client = new Client({ intents: [Intents.FLAGS.GUILDS, Intents.FLAGS.GUILD_MESSAGES, Intents.FLAGS.GUILD_MEMBERS, Intents.FLAGS.GUILD_BANS] });
const fs = require("fs");
const path = require("path");
const config = JSON.parse(fs.readFileSync("./Config/config.json").toString());
const log = require("../structs/log.js");
const functions = require("../structs/functions.js");
const Users = require("../model/user.js");
const Arena = require("../model/arena.js");

client.once("ready", () => {
    log.bot("Botが勃起");

    if (config.discord.bEnableInGamePlayerCount) {
        function updateBotStatus() {
            if (global.Clients && Array.isArray(global.Clients)) {
                client.user.setActivity(`${global.Clients.length} players`, { type: "WATCHING" });
            }
        }

        updateBotStatus();
        setInterval(updateBotStatus, 10000);
    }

    let commands = client.application.commands;

    const loadCommands = (dir) => {
        fs.readdirSync(dir).forEach(file => {
            const filePath = path.join(dir, file);
            if (fs.lstatSync(filePath).isDirectory()) {
                loadCommands(filePath);
            } else if (file.endsWith(".js")) {
                const command = require(filePath);
                commands.create(command.commandInfo);
            }
        });
    };

    loadCommands(path.join(__dirname, "commands"));

    // Initialize hype leaderboard auto-refresh
    global.hypeLeaderboardMessage = global.hypeLeaderboardMessage || null;

    // Function to update hype leaderboard
    async function updateHypeLeaderboard() {
        if (!global.hypeLeaderboardMessage || !global.hypeLeaderboardMessage.messageId) {
            log.debug("ハイプリーダーボード: メッセージが保存されていません、更新をスキップします");
            return;
        }

        try {
            log.debug(`Hype leaderboard: Attempting to update message ${global.hypeLeaderboardMessage.messageId} in channel ${global.hypeLeaderboardMessage.channelId}`);
            
            const channel = await client.channels.fetch(global.hypeLeaderboardMessage.channelId);
            if (!channel) {
                log.error("Hype leaderboard: Channel not found, clearing stored message");
                global.hypeLeaderboardMessage = null;
                return;
            }

            const message = await channel.messages.fetch(global.hypeLeaderboardMessage.messageId);
            if (!message) {
                log.error("Hype leaderboard: Message not found, clearing stored message");
                global.hypeLeaderboardMessage = null;
                return;
            }

            // Use the shared function from the command file
            const hypeLeaderboardCommand = require(path.join(__dirname, "commands/Admin/hypeleaderboard.js"));
            const embed = await hypeLeaderboardCommand.buildLeaderboardEmbed();

            await message.edit({ embeds: [embed] });
            console.log("Arena leaderboard updated");
            log.bot("Hype leaderboard updated successfully");
        } catch (error) {
            log.error(`Error updating hype leaderboard: ${error.message}`);
            if (error.stack) {
                log.error(`Stack trace: ${error.stack}`);
            }
            // Clear the stored message if it no longer exists
            if (error.code === 10008 || error.code === 10003) { // Unknown Message or Unknown Channel
                log.error("Hype leaderboard: Message or channel no longer exists, clearing stored message");
                global.hypeLeaderboardMessage = null;
            }
        }
    }

    // Update hype leaderboard every 1 minute (60000 ms)
    setInterval(updateHypeLeaderboard, 60000);
    log.bot("ハイプリーダーボードの自動更新を有効化（1分ごとに更新）");
});

client.on("interactionCreate", async interaction => {
    if (!interaction.isApplicationCommand()) return;

    const executeCommand = (dir, commandName) => {
        const commandPath = path.join(dir, commandName + ".js");
        if (fs.existsSync(commandPath)) {
            require(commandPath).execute(interaction);
            return true;
        }
        const subdirectories = fs.readdirSync(dir).filter(subdir => fs.lstatSync(path.join(dir, subdir)).isDirectory());
        for (const subdir of subdirectories) {
            if (executeCommand(path.join(dir, subdir), commandName)) {
                return true;
            }
        }
        return false;
    };

    executeCommand(path.join(__dirname, "commands"), interaction.commandName);
});

client.on("guildBanAdd", async (ban) => {
    if (!config.bEnableCrossBans) 
        return;

    const memberBan = await ban.fetch();

    if (memberBan.user.bot)
        return;

    const userData = await Users.findOne({ discordId: memberBan.user.id });

    if (userData && userData.banned !== true) {
        await userData.updateOne({ $set: { banned: true } });

        let refreshToken = global.refreshTokens.findIndex(i => i.accountId == userData.accountId);

        if (refreshToken != -1)
            global.refreshTokens.splice(refreshToken, 1);
        let accessToken = global.accessTokens.findIndex(i => i.accountId == userData.accountId);

        if (accessToken != -1) {
            global.accessTokens.splice(accessToken, 1);
            let xmppClient = global.Clients.find(client => client.accountId == userData.accountId);
            if (xmppClient)
                xmppClient.client.close();
        }

        if (accessToken != -1 || refreshToken != -1) {
            await functions.UpdateTokens();
        }

        log.debug(`user ${memberBan.user.username} (ID: ${memberBan.user.id}) was banned on the discord and also in the game (Cross Ban active).`);
    }
});

client.on("guildBanRemove", async (ban) => {
    if (!config.bEnableCrossBans) 
        return;

    if (ban.user.bot)
        return;

    const userData = await Users.findOne({ discordId: ban.user.id });
    
    if (userData && userData.banned === true) {
        await userData.updateOne({ $set: { banned: false } });

        log.debug(`User ${ban.user.username} (ID: ${ban.user.id}) is now unbanned.`);
    }
});

//AntiCrash System
client.on("error", (err) => {
    console.log("Discord API Error:", err);
});
  
process.on("unhandledRejection", (reason, p) => {
    console.log("Unhandled promise rejection:", reason, p);
});
  
process.on("uncaughtException", (err, origin) => {
    console.log("Uncaught Exception:", err, origin);
});
  
process.on("uncaughtExceptionMonitor", (err, origin) => {
    console.log("Uncaught Exception Monitor:", err, origin);
});

client.login(config.discord.bot_token);