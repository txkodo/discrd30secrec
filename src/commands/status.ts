import { SlashCommandBuilder, ChatInputCommandInteraction, ChannelType } from 'discord.js';
import { globalVoiceManager } from '../voice/voice-manager.js';
import { getBufferStatus } from '../voice/past-recorder.js';
import type { Command } from '../types.js';
import { globalAudioBuffer } from '../voice/audio-buffer.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('ボットの現在の状態と録音状況を表示します'),

  async execute(interaction: ChatInputCommandInteraction) {
    try {
      const guildId = interaction.guild!.id;
      const connection = globalVoiceManager.getConnection(guildId);
      const bufferStatus = getBufferStatus();

      let statusMessage = '📊 **ボット状態レポート**\n\n';

      // 接続状態
      if (connection) {
        statusMessage += '✅ **ボイス接続**: 接続中\n';
        statusMessage += `🔗 **接続状態**: ${connection.state.status}\n`;

        // 現在のボイスチャンネル情報
        const guild = interaction.guild!;
        const botMember = guild.members.me;
        if (botMember?.voice.channel) {
          const voiceChannel = botMember.voice.channel;
          const members = voiceChannel.members.filter(m => !m.user.bot);
          statusMessage += `🎤 **チャンネル**: ${voiceChannel.name}\n`;
          statusMessage += `👥 **ユーザー数**: ${members.size}人\n`;
          statusMessage += `👤 **メンバー**: ${members.map(m => m.displayName).join(', ')}\n`;
        }
      } else {
        statusMessage += '❌ **ボイス接続**: 切断中\n';
      }

      // 録音状況
      statusMessage += '\n📼 **録音状況**:\n';
      statusMessage += `📦 **総チャンク数**: ${bufferStatus.totalChunks}個\n`;
      statusMessage += `👤 **録音中ユーザー数**: ${bufferStatus.users.length}人\n`;

      if (bufferStatus.users.length > 0) {
        statusMessage += '\n📋 **ユーザー別データ**:\n';
        const allRecent = globalAudioBuffer.getAllRecentAudio();
        for (const [userId, chunks] of Object.entries(allRecent)) {
          try {
            const user = await interaction.client.users.fetch(userId);
            statusMessage += `- ${user.displayName}: ${Array.isArray(chunks) ? chunks.length : 0}チャンク\n`;
          } catch {
            statusMessage += `- ユーザー ${userId}: ${Array.isArray(chunks) ? chunks.length : 0}チャンク\n`;
          }
        }
      } else {
        statusMessage += '⚠️ **警告**: 音声データが記録されていません\n';
      }

      // Discord権限チェック
      statusMessage += '\n🔒 **権限状況**:\n';
      const botMember = interaction.guild!.members.me;
      if (botMember) {
        const perms = botMember.permissions;
        statusMessage += `- Connect: ${perms.has('Connect') ? '✅' : '❌'}\n`;
        statusMessage += `- Speak: ${perms.has('Speak') ? '✅' : '❌'}\n`;
        statusMessage += `- Use Voice Activity: ${perms.has('UseVAD') ? '✅' : '❌'}\n`;
      }

      await interaction.reply({
        content: statusMessage,
        ephemeral: true
      });

    } catch (error) {
      console.error('ステータスコマンドエラー:', error);
      await interaction.reply({
        content: '❌ ステータス取得中にエラーが発生しました。',
        ephemeral: true
      });
    }
  }
};

export default command;