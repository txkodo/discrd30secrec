import { Events, VoiceState } from 'discord.js';
import { globalVoiceManager } from '../voice/voice-manager.js';

export default {
  name: Events.VoiceStateUpdate,
  async execute(oldState: VoiceState, newState: VoiceState) {
    // ボット自身の状態変更は無視
    if (newState.member?.user.bot) return;

    const guildId = newState.guild.id;

    // ボイス状態の変更をマネージャーに通知
    globalVoiceManager.handleVoiceStateUpdate(oldState, newState);

    // ボットがまだ接続していない場合、ユーザーが参加したチャンネルに自動接続
    if (!oldState.channel && newState.channel) {
      const connection = globalVoiceManager.getConnection(guildId);

      if (!connection) {
        console.log(`🚀 ユーザー ${newState.member?.displayName} がボイスチャンネルに参加したため、自動接続を開始します`);

        try {
          await globalVoiceManager.joinAndStartRecording(newState.channel);
        } catch (error) {
          console.error('自動ボイス接続エラー:', error);
        }
      }
    }

    // チャンネルが空になった場合の処理
    if (newState.channel) {
      const nonBotMembers = newState.channel.members.filter(member => !member.user.bot);

      if (nonBotMembers.size === 0) {
        console.log(`📤 チャンネル "${newState.channel.name}" が空になったため、5分後に切断予定`);

        // 5分後にチャンネルがまだ空なら切断
        setTimeout(() => {
          const currentChannel = newState.client.channels.cache.get(newState.channelId!);
          if (currentChannel && 'members' in currentChannel) {
            const currentNonBotMembers = currentChannel.members.filter(member => !member.user.bot);

            if (currentNonBotMembers.size === 0) {
              console.log(`⏹️ チャンネル "${newState.channel?.name}" から切断します（空のため）`);
              globalVoiceManager.disconnect(guildId);
            }
          }
        }, 5 * 60 * 1000); // 5分
      }
    }
  },
};