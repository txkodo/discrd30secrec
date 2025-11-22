import {
  VoiceConnection,
  joinVoiceChannel,
  EndBehaviorType,
  VoiceConnectionStatus,
  entersState
} from '@discordjs/voice';
import { VoiceChannel, VoiceState } from 'discord.js';
import * as prism from 'prism-media';
import { globalAudioBuffer, PCMProcessor } from './audio-buffer.js';
import { pipeline } from 'stream/promises';

/**
 * ボイスチャンネルの音声を常時録音するマネージャー
 */
export class VoiceManager {
  private connections: Map<string, VoiceConnection> = new Map();

  /**
   * 指定したボイスチャンネルに接続して常時録音を開始
   */
  async joinAndStartRecording(voiceChannel: VoiceChannel): Promise<VoiceConnection | null> {
    try {
      const connection = joinVoiceChannel({
        channelId: voiceChannel.id,
        guildId: voiceChannel.guild.id,
        adapterCreator: voiceChannel.guild.voiceAdapterCreator,
        selfDeaf: false,
        selfMute: true,
      });

      // 接続の準備を待つ
      await entersState(connection, VoiceConnectionStatus.Ready, 30_000);

      this.connections.set(voiceChannel.guild.id, connection);

      console.log(`🔊 ギルド ${voiceChannel.guild.name} のボイスチャンネル "${voiceChannel.name}" に接続しました`);

      // レシーバーの準備を確認
      console.log(`📡 レシーバーの準備中...`);

      // 少し待ってからユーザーの録音を開始（接続が完全に安定してから）
      setTimeout(() => {
        console.log(`🎯 チャンネル内のユーザーの録音を開始します...`);

        // 既にチャンネルにいるユーザーの録音を開始
        for (const [userId, member] of voiceChannel.members) {
          if (!member.user.bot) {
            console.log(`📥 ユーザー ${member.displayName} (${userId}) の録音準備`);
            this.startUserRecording(connection, userId, voiceChannel.guild.id);
          }
        }

        console.log(`✅ ${voiceChannel.members.filter(m => !m.user.bot).size}人のユーザー録音を設定完了`);
      }, 2000); // 2秒待機

      // 接続エラー時の処理
      connection.on('error', (error) => {
        console.error(`ボイス接続エラー (${voiceChannel.guild.name}):`, error);
      });

      connection.on(VoiceConnectionStatus.Disconnected, () => {
        console.log(`🔇 ギルド ${voiceChannel.guild.name} から切断されました`);
        this.cleanup(voiceChannel.guild.id);
      });

      return connection;

    } catch (error) {
      console.error(`ボイスチャンネル接続エラー:`, error);
      return null;
    }
  }

  /**
   * 特定のユーザーの録音を開始
   */
  async startUserRecording(connection: VoiceConnection, userId: string, _guildId: string): Promise<void> {
    try {
      const receiver = connection.receiver;

      console.log(`🎯 ユーザー ${userId} の録音セットアップを開始...`);

      // 音声ストリームを取得（常時録音）
      const audioStream = receiver.subscribe(userId, {
        end: {
          behavior: EndBehaviorType.Manual,
        },
      });

      // Opusデコーダー
      const decoder = new prism.opus.Decoder({
        frameSize: 960,
        channels: 2,
        rate: 48000,
      });

      decoder.on("pause", () => decoder.resume())
      audioStream.on("pause", () => audioStream.resume())

      // PCMプロセッサー（バッファに保存）
      const pcmProcessor = new PCMProcessor(userId, globalAudioBuffer);

      console.log(`✅ ユーザー ${userId} の常時録音ストリームを設定しました`);

      // ストリームを接続
      await pipeline(
        audioStream,
        decoder,
        pcmProcessor
      )
    } catch (error) {
      console.error(`❌ ユーザー録音開始エラー (${userId}):`, error);
    }
  }

  /**
   * 特定のユーザーの録音を停止
   */
  stopUserRecording(userId: string, _guildId: string): void {
    console.log(`⏹️ ユーザー ${userId} の常時録音を停止しました`);
  }

  /**
   * ボイス状態の変更を処理
   */
  handleVoiceStateUpdate(oldState: VoiceState, newState: VoiceState): void {
    const guildId = newState.guild.id;
    const connection = this.connections.get(guildId);
    const userId = newState.id;

    if (!connection || newState.member?.user.bot) return;

    // ユーザーがボイスチャンネルに参加した
    if (!oldState.channel && newState.channel) {
      console.log(`👋 ユーザー ${newState.member?.displayName} がボイスチャンネルに参加しました`);
      this.startUserRecording(connection, userId, guildId);
    }
    // ユーザーがボイスチャンネルから退出した
    else if (oldState.channel && !newState.channel) {
      console.log(`👋 ユーザー ${newState.member?.displayName} がボイスチャンネルから退出しました`);
      this.stopUserRecording(userId, guildId);
    }
    // ミュート状態の変更（必要に応じて処理）
    else if (oldState.selfMute !== newState.selfMute) {
      if (newState.selfMute) {
        console.log(`🔇 ユーザー ${newState.member?.displayName} がミュートしました`);
      } else {
        console.log(`🔊 ユーザー ${newState.member?.displayName} がミュート解除しました`);
      }
    }
  }

  /**
   * 指定したギルドの接続を取得
   */
  getConnection(guildId: string): VoiceConnection | undefined {
    return this.connections.get(guildId);
  }

  /**
   * 指定したギルドから切断
   */
  disconnect(guildId: string): void {
    const connection = this.connections.get(guildId);
    if (connection) {
      connection.destroy();
      this.cleanup(guildId);
    }
  }

  /**
   * ギルドのリソースをクリーンアップ
   */
  private cleanup(guildId: string): void {
    this.connections.delete(guildId);
    console.log(`🧹 ギルド ${guildId} のリソースをクリーンアップしました`);
  }

  /**
   * 全ての接続を切断
   */
  disconnectAll(): void {
    for (const guildId of this.connections.keys()) {
      this.disconnect(guildId);
    }
    globalAudioBuffer.clear();
  }
}

// グローバルインスタンス
export const globalVoiceManager = new VoiceManager();