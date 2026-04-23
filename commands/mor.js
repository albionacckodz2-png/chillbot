const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mor')
        .setDescription('Aplica o emoji MOR (🔁) ao usuário e envia confirmação.')
        .addUserOption(option => 
            option.setName('usuario')
                .setDescription('O usuário para aplicar o MOR')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('tipo')
                .setDescription('O tipo de MOR aplicado (ex: Fire, Quebra Reinos)')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames),

    async execute(interaction) {
        await interaction.deferReply({ ephemeral: true });

        const user = interaction.options.getUser('usuario');
        const morType = interaction.options.getString('tipo');
        const guild = interaction.guild;

        try {
            const member = await guild.members.fetch(user.id);
            if (!member) {
                return interaction.editReply({ content: 'Usuário não encontrado neste servidor.' });
            }

            // Update Nickname
            const currentName = member.nickname || user.username;
            const emoji = config.emoji;
            
            let newNickname = currentName;
            if (!currentName.includes(emoji)) {
                newNickname = `${currentName} ${emoji}`;
            }

            if (newNickname.length > 32) {
                newNickname = newNickname.substring(0, 32 - (emoji.length + 1)) + ` ${emoji}`;
            }

            await member.setNickname(newNickname);

            // Send Confirmation to the designated channel
            const confirmationChannel = guild.channels.cache.get(config.confirmationChannelId);
            
            if (confirmationChannel) {
                await confirmationChannel.send(`${user} ${emoji} ${morType}`);
            }

            await interaction.editReply({ 
                content: `✅ MOR aplicado com sucesso para **${user.tag}** (${morType})!`
            });

        } catch (error) {
            console.error(error);
            let errorMessage = '❌ Ocorreu um erro ao tentar aplicar o MOR.';
            
            if (error.code === 50013) {
                errorMessage = '❌ Eu não tenho permissão para alterar o apelido deste usuário. Verifique se o meu cargo está acima do dele.';
            }

            // Usar editReply já que usamos deferReply no início
            try {
                await interaction.editReply({ content: errorMessage });
            } catch (replyError) {
                console.error('Erro ao enviar resposta de erro:', replyError);
            }
        }
    },
};
