const { MessageEmbed } = require("discord.js");
const User = require("../../../model/user.js");
const bcrypt = require("bcrypt");
const functions = require("../../../structs/functions.js");

module.exports = {
    commandInfo: {
        name: "パスワードを変更",
        description: "パスワードを変更します",
        options: [
            {
                name: "パスワード",
                description: "新しいパスワードを入力",
                required: true,
                type: 3
            }
        ]
    },
    execute: async (interaction) => {
        await interaction.deferReply({ ephemeral: true });

        const user = await User.findOne({ discordId: interaction.user.id });
        if (!user) return interaction.editReply({ content: "アカウントが登録されていません!", ephemeral: true });

        const plainPassword = interaction.options.get("パスワード").value;

        if (plainPassword.length >= 128) {
            return interaction.editReply({ content: "パスワードは128文字未満でなければなりません。", ephemeral: true });
        }
        if (plainPassword.length < 4) {
            return interaction.editReply({ content: "パスワードは4文字以上でなければなりません。", ephemeral: true });
        }

        const hashedPassword = await bcrypt.hash(plainPassword, 10);
        await user.updateOne({ $set: { password: hashedPassword } });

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

        const embed = new MessageEmbed()
            .setTitle("パスワードを変更しました")
            .setDescription("パスワードが変更されました")
            .setColor("GREEN")
            .setFooter({
                text: "KARATE-BACKEND",
                iconURL: "https://i.imgur.com/LQQAGXB.png",
            })
            .setTimestamp();

        await interaction.editReply({ embeds: [embed], ephemeral: true });
    }
};
