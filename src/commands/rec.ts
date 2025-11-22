import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { createPastRecording, getBufferStatus } from '../voice/past-recorder.js';
import { globalVoiceManager } from '../voice/voice-manager.js';
import type { Command } from '../types.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('rec')
    .setDescription('指定したユーザーの過去30秒間の発言を取得してWAVファイルとして送信します')
    .addUserOption(option =>
      option
        .setName('user')
        .setDescription('録音対象のユーザー')
        .setRequired(true)
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const targetUser = interaction.options.getUser('user', true);

    try {
      // ボットがボイスチャンネルに接続しているかチェック
      const connection = globalVoiceManager.getConnection(interaction.guild!.id);
      if (!connection) {
        await interaction.reply({
          content: '❌ ボットがボイスチャンネルに接続していません。まずボットを音声チャンネルに参加させてください。',
          ephemeral: true
        });
        return;
      }

      // すぐにdeferして処理開始（音声データの有無に関わらず必ず録音を作成）
      await interaction.deferReply();

      const bufferStatus = getBufferStatus(targetUser.id);
      console.log(`🎯 ${targetUser.displayName}の録音要求: ${bufferStatus.userChunks}チャンク, 総${bufferStatus.totalChunks}チャンク`);

      // 常に30秒のWAVファイルを作成（無音でも作成）
      const audioFile = await createPastRecording(targetUser.id, 5000);

      if (!audioFile) {
        await interaction.editReply({ content: `📼 ${targetUser.displayName} は過去30秒間の発言していません` });
        return;
      }

      // 通常のWAVファイルを送信
      await interaction.editReply({
        content: `✅ ${targetUser.displayName} の過去30秒間の音声を取得しました！\n` +
          `音声チャンク数: ${bufferStatus.userChunks}個 | ファイルサイズ: ${(audioFile.length / 1024).toFixed(1)}KB`,
        files: [{
          attachment: audioFile,
          name: `past_recording_${targetUser.username}_${Date.now()}.wav`
        }]
      });

    } catch (error) {
      console.error('過去音声取得中にエラーが発生しました:', error);

      // エラーレスポンスを安全に送信
      try {
        if (interaction.deferred) {
          await interaction.editReply('❌ 音声データの処理中にエラーが発生しました。再試行してください。');
        } else if (!interaction.replied) {
          await interaction.reply({
            content: '❌ 音声データの処理中にエラーが発生しました。再試行してください。',
            ephemeral: true
          });
        }
      } catch (replyError) {
        console.error('エラーレスポンス送信に失敗:', replyError);
      }
    }
  }
};

export default command;