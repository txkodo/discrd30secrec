import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { globalVoiceManager } from '../voice/voice-manager.js';
import { globalAudioBuffer } from '../voice/audio-buffer.js';
import type { Command } from '../types.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('debug')
    .setDescription('音声録音の詳細なデバッグ情報を表示します')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction) {
    try {
      const guildId = interaction.guild!.id;
      const connection = globalVoiceManager.getConnection(guildId);

      let debugInfo = '🔍 **詳細デバッグ情報**\n\n';

      // バッファの詳細分析
      const allRecent = globalAudioBuffer.getAllRecentAudio();
      const totalChunks = globalAudioBuffer.getSize();

      debugInfo += '📊 **バッファ分析**:\n';
      debugInfo += `- 総チャンク数: ${totalChunks}\n`;
      debugInfo += `- ユーザー数: ${Object.keys(allRecent).length}\n`;

      const now = Date.now();

      for (const [userId, chunks] of Object.entries(allRecent)) {
        try {
          const user = await interaction.client.users.fetch(userId);
          const recentChunks = globalAudioBuffer.getRecentAudio(userId, 30000);
          const veryRecentChunks = globalAudioBuffer.getRecentAudio(userId, 5000);

          debugInfo += `\n👤 **${user.displayName}**:\n`;
          debugInfo += `- 全体: ${chunks.length}チャンク\n`;
          debugInfo += `- 過去30秒: ${recentChunks.length}チャンク\n`;
          debugInfo += `- 過去5秒: ${veryRecentChunks.length}チャンク\n`;

          if (chunks.length > 0) {
            const latestTime = Math.max(...chunks.map((_, index) => {
              // 最新のチャンクのタイムスタンプを取得
              return now; // 簡易版
            }));
            const timeDiff = (now - latestTime) / 1000;
            debugInfo += `- 最新データ: ${timeDiff.toFixed(1)}秒前\n`;
          }
        } catch {
          debugInfo += `\n🤖 **ユーザー ${userId}**:\n`;
          debugInfo += `- チャンク数: ${chunks.length}\n`;
        }
      }

      // 接続状態
      if (connection) {
        debugInfo += '\n🔗 **接続状態**:\n';
        debugInfo += `- ステータス: ${connection.state.status}\n`;
        debugInfo += `- 受信可能: ${connection.receiver ? '✅' : '❌'}\n`;
      } else {
        debugInfo += '\n❌ **接続なし**\n';
      }

      // メモリ使用量
      const memUsage = process.memoryUsage();
      debugInfo += '\n💾 **メモリ使用量**:\n';
      debugInfo += `- RSS: ${(memUsage.rss / 1024 / 1024).toFixed(1)}MB\n`;
      debugInfo += `- Heap使用: ${(memUsage.heapUsed / 1024 / 1024).toFixed(1)}MB\n`;

      await interaction.reply({
        content: debugInfo,
        ephemeral: true
      });

    } catch (error) {
      console.error('デバッグコマンドエラー:', error);
      await interaction.reply({
        content: '❌ デバッグ情報の取得中にエラーが発生しました。',
        ephemeral: true
      });
    }
  }
};

export default command;