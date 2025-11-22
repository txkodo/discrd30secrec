import dotenv from 'dotenv';
dotenv.config();

import { REST, Routes } from 'discord.js';
import { readdirSync } from 'fs';
import { join } from 'path';

const commands = [];

// コマンドの読み込み
const commandsPath = join(process.cwd(), 'src', 'commands');
const commandFiles = readdirSync(commandsPath).filter(file => file.endsWith('.ts') || file.endsWith('.js'));

for (const file of commandFiles) {
  const filePath = join(commandsPath, file);
  const command = await import(filePath);

  if ('data' in command.default && 'execute' in command.default) {
    commands.push(command.default.data.toJSON());
    console.log(`✅ コマンド "${command.default.data.name}" を読み込みました`);
  } else {
    console.log(`❌ ${filePath} のコマンドには必要なプロパティ "data" または "execute" がありません`);
  }
}

// 環境変数の確認
const token = process.env.DISCORD_TOKEN;
const clientId = process.env.DISCORD_CLIENT_ID;
const guildId = process.env.GUILD_ID; // 開発用（省略可）

if (!token) {
  throw new Error('❌ DISCORD_TOKEN が設定されていません！');
}

if (!clientId) {
  throw new Error('❌ DISCORD_CLIENT_ID が設定されていません！');
}

// Discord APIクライアントを作成
const rest = new REST().setToken(token);

try {
  console.log(`🚀 ${commands.length}個のスラッシュコマンドを登録中...`);

  let data: any;

  if (guildId) {
    // ギルド限定（開発用）
    data = await rest.put(
      Routes.applicationGuildCommands(clientId, guildId),
      { body: commands },
    );
    console.log(`✅ ${data.length}個のスラッシュコマンドをギルド ${guildId} に正常に登録しました！`);
  } else {
    // グローバル（本番用）
    data = await rest.put(
      Routes.applicationCommands(clientId),
      { body: commands },
    );
    console.log(`✅ ${data.length}個のスラッシュコマンドをグローバルに正常に登録しました！`);
  }

} catch (error) {
  if (error && typeof error === 'object' && 'rawError' in error) {
    console.dir((error as any).rawError, {depth: null});
  }
  console.error('❌ コマンド登録中にエラーが発生しました:', error);
}