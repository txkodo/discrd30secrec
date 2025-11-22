import { Writable } from 'stream';

/**
 * 音声データのタイムスタンプ付きチャンク
 */
interface AudioChunk {
  data: Buffer;
  timestamp: number;
  userId: string;
}

/**
 * 過去30秒間の音声データを保持するリングバッファ
 */
export class AudioBuffer {
  private buffer: AudioChunk[] = [];
  private readonly maxDurationMs: number;

  constructor(maxDurationMs: number = 60000) { // デフォルト60秒（30秒 + バッファ）
    this.maxDurationMs = maxDurationMs;
  }

  /**
   * 音声チャンクを追加
   */
  addChunk(data: Buffer, userId: string): void {
    const chunk: AudioChunk = {
      data: Buffer.from(data), // コピーを作成
      timestamp: Date.now(),
      userId
    };
    this.buffer.push(chunk);
    this.cleanup();
  }

  /**
   * 指定したユーザーの過去30秒間の音声データを取得
   */
  getRecentAudio(userId: string, durationMs?: number): Buffer[] {
    const duration = durationMs || this.maxDurationMs;
    const cutoffTime = Date.now() - duration;

    return this.buffer
      .filter(chunk => chunk.userId === userId && chunk.timestamp >= cutoffTime)
      .sort((a, b) => a.timestamp - b.timestamp)
      .map(chunk => chunk.data);
  }

  /**
   * 全ユーザーの過去30秒間の音声データを取得（ミックス用）
   */
  getAllRecentAudio(durationMs?: number): { [userId: string]: Buffer[] } {
    const duration = durationMs || this.maxDurationMs;
    const cutoffTime = Date.now() - duration;
    const result: { [userId: string]: Buffer[] } = {};

    this.buffer
      .filter(chunk => chunk.timestamp >= cutoffTime)
      .sort((a, b) => a.timestamp - b.timestamp)
      .forEach(chunk => {
        if (!result[chunk.userId]) {
          result[chunk.userId] = [];
        }
        result[chunk.userId]!.push(chunk.data);
      });

    return result;
  }

  /**
   * 古いデータを削除
   */
  private cleanup(): void {
    const cutoffTime = Date.now() - this.maxDurationMs;
    this.buffer = this.buffer.filter(chunk => chunk.timestamp >= cutoffTime);
  }

  /**
   * バッファをクリア
   */
  clear(): void {
    this.buffer = [];
  }

  /**
   * 現在のバッファサイズを取得
   */
  getSize(): number {
    return this.buffer.length;
  }
}

/**
 * グローバルな音声バッファインスタンス
 */
export const globalAudioBuffer = new AudioBuffer();

/**
 * PCM音声データを処理するTransformストリーム
 */
export class PCMProcessor extends Writable {
  private userId: string;
  private audioBuffer: AudioBuffer;
  constructor(userId: string, audioBuffer: AudioBuffer) {
    super();
    this.userId = userId;
    this.audioBuffer = audioBuffer;
  }

  override _write(chunk: Buffer, _encoding: BufferEncoding, callback: Function): void {
    // バッファに音声データを追加（無音でも記録）
    this.audioBuffer.addChunk(chunk, this.userId);
    callback();
  }
}