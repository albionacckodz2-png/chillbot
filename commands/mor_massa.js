const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const config = require('../config');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('mor_massa')
        .setDescription('Aplica MORs em massa através de uma lista (Ex: @User Tipo).')
        .addStringOption(option =>
            option.setName('lista')
                .setDescription('Cole a lista (Cada linha: @Usuário Tipo)')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames),

    async execute(interaction) {
        await interaction.deferReply({ ephemeral: true });

        const listaInput = interaction.options.getString('lista');
        const guild = interaction.guild;
        const emoji = config.emoji;

        // Regex global para pegar cada <@menção> e o texto que vem depois dela até a próxima menção
        const regex = /<@!?(\d+)>\s*([^<]*)/g;
        let match;
        
        const confirmationChannel = guild.channels.cache.get(config.confirmationChannelId);
        let successCount = 0;
        let failCount = 0;
        let erros = [];

        const matches = [...listaInput.matchAll(regex)];

        if (matches.length === 0) {
            return interaction.editReply('❌ Nenhuma menção válida encontrada na lista.');
        }

        for (const match of matches) {
            const userId = match[1];
            // Limpar o tipo para não repetir o emoji se ele já estiver no texto colado
            let morType = match[2].trim().replace(new RegExp(emoji, 'g'), '').trim() || "N/A";

            try {
                const member = await guild.members.fetch(userId);
                
                // Atualizar Apelido
                const currentName = member.nickname || member.user.username;
                let newNickname = currentName;
                if (!currentName.includes(emoji)) {
                    newNickname = `${currentName} ${emoji}`;
                }

                if (newNickname.length > 32) {
                    newNickname = newNickname.substring(0, 32 - (emoji.length + 1)) + ` ${emoji}`;
                }

                await member.setNickname(newNickname);
                
                // Enviar confirmação no canal de logs (Uma por usuário para ficar organizado)
                if (confirmationChannel) {
                    await confirmationChannel.send(`${member.user} ${emoji} ${morType}`);
                }

                successCount++;
            } catch (error) {
                failCount++;
                console.error(`Erro no usuário ${userId}:`, error.message);
            }
        }

        await interaction.editReply(`✅ Processamento concluído!\n- Sucesso: **${successCount}**\n- Erro: **${failCount}**`);
    },
};
