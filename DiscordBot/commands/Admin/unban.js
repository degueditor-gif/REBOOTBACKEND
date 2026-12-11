const User = require("../../../model/user.js");
const fs = require("fs");
const config = JSON.parse(fs.readFileSync("./Config/config.json").toString());

module.exports = {
    commandInfo: {
        name: "unban",
        description: "unban a user from the game by their username.",
        options: [
            {
                name: "user",
                description: "the target.",
                required: true,
                type: 6
            }
        ]
    },
    execute: async (interaction) => {
        await interaction.deferReply({ ephemeral: true });
        
        if (!config.moderators.includes(interaction.user.id)) {
            return interaction.editReply({ content: "You do not have moderator permissions.", ephemeral: true });
        }
    
        const selectedUser = interaction.options.getUser('user');
        const selectedUserId = selectedUser?.id;
        const targetUser = await User.findOne({ discordId: selectedUserId });

        if (!targetUser) return interaction.editReply({ content: "that user does not own an account", ephemeral: true });
        else if (!targetUser.banned) return interaction.editReply({ content: "ts user account is already unbanned.", ephemeral: true });
        
        await targetUser.updateOne({ $set: { banned: false } });
        
        interaction.editReply({ content: `unbanned ${targetUser.username}`, ephemeral: true });
    }
}