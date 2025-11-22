import { SlashCommandBuilder, ChatInputCommandInteraction, VoiceChannel, GuildMember, PermissionFlagsBits } from 'discord.js';
import { globalVoiceManager } from '../voice/voice-manager.js';
import { getBufferStatus } from '../voice/past-recorder.js';
import type { Command } from '../types.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('join')
    .setDescription('ボットをボイスチャンネルに参加させて録音を開始します')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction: ChatInputCommandInteraction) {
    const member = interaction.member as GuildMember;

    // コマンド実行者がボイスチャンネルにいるかチェック
    if (!member.voice.channel) {
      await interaction.reply({
        content: '❌ ボイスチャンネルに参加してからこのコマンドを使用してください。',
        ephemeral: true
      });
      return;
    }

    const voiceChannel = member.voice.channel as VoiceChannel;

    // 既に接続しているかチェック
    const existingConnection = globalVoiceManager.getConnection(interaction.guild!.id);
    if (existingConnection) {
      await interaction.reply({
        content: '❌ ボットは既にこのサーバーのボイスチャンネルに接続しています。',
        ephemeral: true
      });
      return;
    }

    await interaction.deferReply();

    try {
      await globalVoiceManager.joinAndStartRecording(voiceChannel);

      // 接続後の状態を確認
      const bufferStatus = getBufferStatus();

      await interaction.editReply({
        content: `✅ ボイスチャンネル "${voiceChannel.name}" に参加しました！\n` +
          `🎤 現在のユーザー: ${voiceChannel.members.filter(m => !m.user.bot).size}人\n` +
          `📊 録音システムが開始されました。過去30秒の音声が常時バッファされます。`
      });

      console.log(`✅ 手動でボイスチャンネル "${voiceChannel.name}" に接続しました`);

    } catch (error) {
      console.error('手動ボイス接続エラー:', error);
      await interaction.editReply({
        content: '❌ ボイスチャンネルへの接続に失敗しました。権限を確認してください。'
      });
    }
  }
};

export default command;