import dotenv from 'dotenv';
dotenv.config();

import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { readdirSync } from 'fs';
import { join } from 'path';

// Discord クライアントの作成
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
  ]
});

// コマンドコレクションの作成
client.commands = new Collection();

// コマンドの読み込み
const commandsPath = join(process.cwd(), 'src', 'commands');
try {
  const commandFiles = readdirSync(commandsPath).filter(file => file.endsWith('.ts') || file.endsWith('.js'));

  for (const file of commandFiles) {
    const filePath = join(commandsPath, file);
    const command = await import(filePath);

    if ('data' in command.default && 'execute' in command.default) {
      client.commands.set(command.default.data.name, command.default);
      console.log(`✅ コマンド "${command.default.data.name}" を読み込みました`);
    } else {
      console.log(`❌ ${filePath} のコマンドには必要なプロパティ "data" または "execute" がありません`);
    }
  }
} catch (error) {
  console.log('📁 コマンドディレクトリが見つかりません。後で作成されます。');
}

// イベントの読み込み
const eventsPath = join(process.cwd(), 'src', 'events');
try {
  const eventFiles = readdirSync(eventsPath).filter(file => file.endsWith('.ts') || file.endsWith('.js'));

  for (const file of eventFiles) {
    const filePath = join(eventsPath, file);
    const event = await import(filePath);

    if (event.default.once) {
      client.once(event.default.name, (...args) => event.default.execute(...args));
    } else {
      client.on(event.default.name, (...args) => event.default.execute(...args));
    }
    console.log(`🎯 イベント "${event.default.name}" を読み込みました`);
  }
} catch (error) {
  console.log('📁 イベントディレクトリが見つかりません。後で作成されます。');
}

// ボットの準備完了イベント
client.once('clientReady', () => {
  console.log(`🤖 ${client.user?.tag} としてログインしました！`);
});

// インタラクション処理
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);

  if (!command) {
    console.error(`❌ コマンド "${interaction.commandName}" が見つかりません`);
    return;
  }

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error('コマンド実行中にエラーが発生しました:', error);
    const reply = { content: 'コマンドの実行中にエラーが発生しました。', ephemeral: true };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(reply);
    } else {
      await interaction.reply(reply);
    }
  }
});

// 環境変数の確認
if (!process.env.DISCORD_TOKEN) {
  console.error('❌ DISCORD_TOKEN が設定されていません！');
  process.exit(1);
}

// ボットの起動
client.login(process.env.DISCORD_TOKEN);