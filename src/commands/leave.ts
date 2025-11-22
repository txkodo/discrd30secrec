import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { globalVoiceManager } from '../voice/voice-manager.js';
import type { Command } from '../types.js';
import { getBufferStatus } from '../voice/past-recorder.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('leave')
    .setDescription('ボットをボイスチャンネルから退出させて録音を停止します')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction: ChatInputCommandInteraction) {
    // ボットが接続しているかチェック
    const connection = globalVoiceManager.getConnection(interaction.guild!.id);
    if (!connection) {
      await interaction.reply({
        content: '❌ ボットはボイスチャンネルに接続していません。',
        ephemeral: true
      });
      return;
    }

    try {
      // 切断前にバッファの状況を記録
      const bufferStatus = getBufferStatus();

      globalVoiceManager.disconnect(interaction.guild!.id);

      await interaction.reply({
        content: `✅ ボイスチャンネルから退出しました。\n` +
                `📊 最終統計: ${bufferStatus.totalChunks}チャンク, ${bufferStatus.users.length}ユーザーの音声データ\n` +
                `🗑️ 音声バッファがクリアされました。`
      });

      console.log(`✅ 手動でボイスチャンネルから切断しました`);

    } catch (error) {
      console.error('手動ボイス切断エラー:', error);
      await interaction.reply({
        content: '❌ ボイスチャンネルからの切断中にエラーが発生しました。'
      });
    }
  }
};

export default command;