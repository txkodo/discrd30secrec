import { createWriteStream, createReadStream, } from 'fs';
import { unlink } from 'fs/promises';
import ffmpeg from 'ffmpeg-static';
import { spawn } from 'child_process';
import { join } from 'path';
import { globalAudioBuffer } from './audio-buffer.js';

/**
 * 過去30秒間の音声データからWAVファイルを生成する
 */
export async function createPastRecording(userId: string, durationMs: number = 30000): Promise<Buffer | null> {
  const durationSeconds = Math.floor(durationMs / 1000);

  // 過去30秒間の音声データを取得
  const audioChunks = globalAudioBuffer.getRecentAudio(userId, durationMs);

  console.log(`🎯 ユーザー ${userId}: ${audioChunks.length}チャンク取得`);

  // 一時ファイルのパス
  const tempPcmPath = join(process.cwd(), `fixed_${userId}_${Date.now()}.pcm`);
  const tempWavPath = join(process.cwd(), `fixed_${userId}_${Date.now()}.wav`);

  // 固定サイズPCMファイルに書き込み
  const writeStream = createWriteStream(tempPcmPath);
  for (const chunk of audioChunks) {
    writeStream.write(chunk);
  }
  writeStream.end();

  await new Promise<void>(r => writeStream.on('finish', r))

  console.log(`📼 ユーザー ${userId} の過去${durationMs / 1000}秒間の音声データを結合しました (${audioChunks.length}チャンク)`);

  // FFmpegでPCMからWAVに変換（固定サイズ入力）
  const ffmpegArgs = [
    '-f', 's16le',        // 入力形式: 16-bit リトルエンディアン
    '-ar', '48000',       // サンプルレート: 48kHz
    '-ac', '2',           // チャンネル数: ステレオ
    '-i', tempPcmPath,    // 入力ファイル
    '-acodec', 'pcm_s16le', // 音声コーデック
    '-t', durationSeconds.toString(), // 正確な継続時間
    '-loglevel', 'error', // エラーのみ表示
    tempWavPath,          // 出力ファイル
    '-y'                  // 既存ファイルを上書き
  ];

  console.log(`🔧 FFmpeg実行: ${ffmpeg} ${ffmpegArgs.join(' ')}`);
  const ffmpegProcess = spawn(ffmpeg!, ffmpegArgs, {
    stdio: ['pipe', 'pipe', 'pipe']
  });

  ffmpegProcess.stderr.on('data', (data) => {
    // FFmpegの進捗ログ（必要に応じてコメントアウト）
    // console.log(`FFmpeg: ${data.toString()}`);
  });

  const code = await new Promise<number | null>(r => ffmpegProcess.on('close', r))
  // 一時PCMファイルを削除
  await unlink(tempPcmPath);

  if (code !== 0) {
    return null
  }

  // WAVファイルを読み取り
  const wavStream = createReadStream(tempWavPath);
  const chunks: Buffer[] = [];

  wavStream.on('data', (chunk) => { chunks.push(chunk as Buffer); });

  await new Promise<void>(r => wavStream.on('end', r))

  const wavBuffer = Buffer.concat(chunks);

  // 一時WAVファイルを削除
  await unlink(tempWavPath);

  console.log(`✅ ユーザー ${userId} の過去${durationMs / 1000}秒間の録音WAV変換が完了しました (${wavBuffer.length}バイト)`);
  return wavBuffer
}

/**
 * バッファの状態を確認するユーティリティ関数
 */
export function getBufferStatus(userId?: string): { totalChunks: number; userChunks?: number; users: string[] } {
  const allRecent = globalAudioBuffer.getAllRecentAudio();
  const users = Object.keys(allRecent);
  const totalChunks = globalAudioBuffer.getSize();

  const result: { totalChunks: number; userChunks?: number; users: string[] } = {
    totalChunks,
    users
  };

  if (userId) {
    result.userChunks = globalAudioBuffer.getRecentAudio(userId).length;
  }

  return result;
}