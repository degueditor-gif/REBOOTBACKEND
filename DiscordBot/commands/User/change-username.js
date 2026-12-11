const { MessageEmbed } = require("discord.js");
const User = require("../../../model/user.js");
const Badwords = require("bad-words");
const functions = require("../../../structs/functions.js");

const badwords = new Badwords();

module.exports = {
    commandInfo: {
        name: "change-username",
        description: "IDを変更します",
        options: [
            {
                name: "username",
                description: "新しいID",
                required: true,
                type: 3
            }
        ]
    },
    execute: async (interaction) => {
        await interaction.deferReply({ ephemeral: true });

        const user = await User.findOne({ discordId: interaction.user.id });
        if (!user)
            return interaction.editReply({ content: "", ephemeral: true });

        const username = interaction.options.getString('username');
        if (badwords.isProfane(username)) {
            return interaction.editReply({ content: "無効なユーザー名です。ユーザー名に不適切な言葉を含めることはできません。" });
        }

        const existingUser = await User.findOne({ username: username });
        if (existingUser) {
            return interaction.editReply({ content: "ユーザー名は既に存在します。別のものを選んでください。", ephemeral: true });
        }
        if (username.length >= 25) {
            return interaction.editReply({ content: "ユーザー名は25文字未満でなければなりません。", ephemeral: true });
        }
        if (username.length < 3) {
            return interaction.editReply({ content: "ユーザー名は3文字以上でなければなりません", ephemeral: true });
        }
        
        await user.updateOne({ $set: { username: username, username_lower: username.toLowerCase() } });

        const refreshTokenIndex = global.refreshTokens.findIndex(i => i.accountId == user.accountId);
        if (refreshTokenIndex != -1) global.refreshTokens.splice(refreshTokenIndex, 1);

        const accessTokenIndex = global.accessTokens.findIndex(i => i.accountId == user.accountId);
        if (accessTokenIndex != -1) {
            global.accessTokens.splice(accessTokenIndex, 1);

            const xmppClient = global.Clients.find(client => client.accountId == user.accountId);
            if (xmppClient) xmppClient.client.close();
        }

        if (accessTokenIndex != -1 || refreshTokenIndex != -1) {
            await functions.UpdateTokens();
        }

        console.log(`username changed: Discord User ${interaction.user.tag} (ID: ${interaction.user.id}) changed their username to "${username}"`);

        const embed = new MessageEmbed()
            .setTitle("ユーザーネームが変更されました")
            .setDescription(`あなたのアカウントはこのIDに変更されました **${username}**.`)
            .setColor("GREEN")
            .setFooter({
                text: "KARATE-BACKEND",
                iconURL: "https://pbs.twimg.com/media/G7dqr6yb0AMg4_R?format=png&name=360x360",
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [embed], ephemeral: true });
    }
};