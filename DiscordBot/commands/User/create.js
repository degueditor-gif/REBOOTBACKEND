const { MessageEmbed } = require("discord.js");
const User = require("../../../model/user.js");
const functions = require("../../../structs/functions.js");

module.exports = {
    commandInfo: {
        name: "create",
        description: "アカウントを作成",
        options: [
            {
                name: "email",
                description: "メールアドレス",
                required: true,
                type: 3
            },
            {
                name: "password",
                description: "パスワードを入力",
                required: true,
                type: 3
            }
        ],
    },
    execute: async (interaction) => {
        await interaction.deferReply({ ephemeral: true });

        const { options } = interaction;
　　　
        const discordId = interaction.user.id;
        const email = options.get("email").value;
        const inputValue = interaction.options.get('password')?.value;
        // その後、inputValueが undefined でないかを確認して処理を続行します
if (inputValue !== undefined) {
    // 値が正常に取得できた場合の処理
    // ...
} else {
    // オプションが提供されなかった場合の処理（必須オプションならエラーを返すなど）
    await interaction.reply({ content: '必要なオプションを入力してください。', ephemeral: true });
}
        const username = interaction.user.username;

        const existingEmail = await User.findOne({ email: email });
        const existingUser = await User.findOne({ username: username });
        const password = interaction.options.getString('password');

        const emailFilter = /^([a-zA-Z0-9_\.\-])+\@(([a-zA-Z0-9\-])+\.)+([a-zA-Z0-9]{2,4})+$/;
        if (!emailFilter.test(email)) {
            return interaction.editReply({ content: "メールアドレスの形式が無効です!(@が入力されていません。例:yaju@gmail.com)", ephemeral: true });
        }
        if (existingEmail) {
            return interaction.editReply({ content: "このメールアドレスは既に使われています。違うものを使用してください。", ephemeral: true });
        }
        if (existingUser) {
            return interaction.editReply({ content: "あなたはアカウントをすでに所持しています。", ephemeral: true });
        }
        if (password.length >= 128) {
            return interaction.editReply({ content: "パスワードは128文字以内でなければいけません。", ephemeral: true });
        }
        if (password.length < 4) {
            return interaction.editReply({ content: "パスワードは4文字以上でなければいけません。", ephemeral: true });
        }

        await functions.registerUser(discordId, username, email, password).then(resp => {
            let embed = new MessageEmbed()
                .setColor('#FF0000') // 例: 赤
                .setDescription(`KARATE-BACKENDへようこそ。**${username}**, 野獣先輩!`) 
                .setImage("https://media.discordapp.net/attachments/1236926000307241023/1439857026946695260/Reload_bacend.png?ex=6935175a&is=6933c5da&hm=6b466c3e19d5a98b1c22e855a66d6e2f5851810149c297fb189ae5eb90501c1d&=&format=webp&quality=lossless&width=550&height=275"); // image

            interaction.editReply({ embeds: [embed], ephemeral: true });
        });
    }
}