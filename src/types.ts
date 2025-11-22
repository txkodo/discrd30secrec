import { Collection, SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';

// Discord.js クライアントの型拡張
declare module 'discord.js' {
  interface Client {
    commands: Collection<string, Command>;
  }
}

// コマンドの型定義
export interface Command {
  data: SlashCommandBuilder;
  execute(interaction: ChatInputCommandInteraction): Promise<void>;
}

// 録音データの型定義
export interface RecordingData {
  userId: string;
  guildId: string;
  channelId: string;
  startTime: number;
  duration: number;
  audioBuffer: Buffer[];
}