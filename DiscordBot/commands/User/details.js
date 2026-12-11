const { MessageEmbed } = require("discord.js");
const User = require("../../../model/user.js");
const Profiles = require('../../../model/profiles.js');

module.exports = {
    commandInfo: {
        name: "details",
        description: "あなたのアカウント情報を提示"
    },
    execute: async (interaction) => {
        await interaction.deferReply({ ephemeral: true });

        const user = await User.findOne({ discordId: interaction.user.id }).lean();
        const vbucksamount = await Profiles.findOne({ accountId: user?.accountId });
        const currency = vbucksamount?.profiles.common_core.items["Currency:MtxPurchased"].quantity;
        if (!user) return interaction.editReply({ content: "アカウントが登録されていません!", ephemeral: true });

        let onlineStatus = global.Clients.some(i => i.accountId == user.accountId);

        let embed = new MessageEmbed()
        .setColor("GREEN")
        .setDescription("これらがあなたのアカウント情報です")
        .setFields(
            { name: 'ID:', value: user.username },
            { name: 'メールアドレス:', value: `${user.email}` },
            { name: "オンライン:", value: `${onlineStatus ? "はい" : "いいえ"}` },
            { name: "BANされているか:", value: `${user.banned ? "はい" : "いいえ"}` },
            { name: 'V-bucks:', value: `${currency} v-bucks` },
            { name: "account id:", value: user.accountId })
        .setTimestamp()
        .setThumbnail(interaction.user.avatarURL())
        .setFooter({
            text: "KARATE",
            iconURL: "https://pbs.twimg.com/media/G7DNC5BagAAfZRn?format=png&name=240x240"
        })

        interaction.editReply({ embeds: [embed], ephemeral: true });
    }
}