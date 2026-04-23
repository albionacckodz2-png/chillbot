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

        // Regex global para pegar <@ID> OU @Nome, e o texto que vem depois até o próximo @ ou <
        const regex = /(?:<@!?(\d+)>|@([^\s<@]+))\s*([^<@]*)/g;
        
        const confirmationChannel = guild.channels.cache.get(config.confirmationChannelId);
        let successCount = 0;
        let failCount = 0;
        let listaErros = [];

        const matches = [...listaInput.matchAll(regex)];

        if (matches.length === 0) {
            return interaction.editReply('❌ Nenhuma menção válida encontrada na lista. Certifique-se de usar `@Usuário Tipo`.');
        }

        for (const match of matches) {
            const userId = match[1];
            const userName = match[2];
            // O tipo/role é o terceiro grupo, limpando espaços e o emoji se já existir
            let morType = match[3].trim().replace(new RegExp(emoji, 'g'), '').trim() || "N/A";

            try {
                let member;

                if (userId) {
                    // Se temos o ID (formato <@123>), busca direta
                    member = await guild.members.fetch(userId).catch(() => null);
                } else if (userName) {
                    // Se temos apenas o nome (formato @Nome), busca por query
                    const members = await guild.members.fetch({ query: userName, limit: 1 });
                    member = members.first();
                }

                if (!member) {
                    failCount++;
                    listaErros.push(`Não encontrado: ${userId || userName}`);
                    continue;
                }
                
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
                
                // Enviar confirmação no canal de logs
                if (confirmationChannel) {
                    await confirmationChannel.send(`${member.user} ${emoji} ${morType}`);
                }

                successCount++;
            } catch (error) {
                failCount++;
                console.error(`Erro no usuário ${userId || userName}:`, error.message);
                listaErros.push(`${userId || userName}: ${error.message}`);
            }
        }

        let replyMsg = `✅ Processamento concluído!\n- Sucesso: **${successCount}**\n- Erro: **${failCount}**`;
        if (listaErros.length > 0) {
            replyMsg += `\n\n**Detalhes dos erros:**\n${listaErros.map(e => `• ${e}`).join('\n')}`;
        }

        await interaction.editReply(replyMsg);
    },
};
