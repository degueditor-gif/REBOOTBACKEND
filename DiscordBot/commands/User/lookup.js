const { MessageEmbed } = require("discord.js");
const Users = require("../../../model/user.js");

module.exports = {
    commandInfo: {
        name: "lookup",
        description: "ゲーム内のユーザー名を入力して Discord ユーザーの ID を検索します。",
        options: [
            {
                name: "user",
                description: "対象のユーザーID",
                required: true,
                type: 3
            }
        ]
    },
    execute: async (interaction) => {

    await interaction.deferReply({ ephemeral: true });

    const { options } = interaction;

    const user = await Users.findOne({ username_lower: (options.get("user").value).toLowerCase() }).lean();
    if (!user) return interaction.editReply({ content: "入力したアカウントのユーザー名は存在しません。", ephemeral: true });

    let onlineStatus = global.Clients.some(i => i.accountId == user.accountId);

    let embed = new MessageEmbed()
        .setColor("GREEN")
        .setDescription(`**ユーザー情報:**\n- **Discord User:** <@${user.discordId}>\n- **DiscordID:** ${user.discordId}\n- **ゲーム内でのID:** ${user.username}\n- **BANされているか:** ${user.banned ? "はい" : "いいえ"}\n- **オンライン:** ${onlineStatus ? "はい" : "いいえ"}`)
        .setFooter({
            text: "KARATE",
            iconURL: "https://media.discordapp.net/attachments/1443103090105647135/1446525963998597230/2025-06-02_164502.png?ex=6934f688&is=6933a508&hm=f09bb7725defc9ff5d37bd814aaeaa4614763ff8eb3cf3df16dd98799ba8e4b4&=&format=webp&quality=lossless"
        })

    interaction.editReply({ embeds: [embed], ephemeral: true });
    }
}