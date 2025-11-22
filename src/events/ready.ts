import { Events, Client } from 'discord.js';
import { getBufferStatus } from '../voice/past-recorder.js';

export default {
  name: Events.ClientReady,
  once: true,
  async execute(client: Client) {
    console.log(`🤖 ${client.user?.tag} としてログインしました！`);
    console.log(`📊 ${client.guilds.cache.size}個のサーバーに参加中`);

    // 定期的なバッファクリーンアップ（メモリ管理）
    setInterval(() => {
      const status = getBufferStatus();
      console.log(`🗂️ バッファ状況: ${status.totalChunks}チャンク, ${status.users.length}ユーザー`);
    }, 5 * 60 * 1000); // 5分ごと

    console.log('✅ ボットの初期化が完了しました！');
  },
};