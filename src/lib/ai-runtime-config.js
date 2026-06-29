/**
 * AI运行时配置管理
 * 配置管理工具
 * 功能说明：
 * 1. 管理Ollama大模型的配置
 * 2. 持久化存储用户选择的模型和主机地址
 * 3. 提供配置的读写接口
 */
import { mkdir, readFile, writeFile } from 'fs/promises';
import path from 'path';

/** 默认Ollama主机地址 *///http协议地址
export const DEFAULT_OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
/** 默认使用的AI模型 */
export const DEFAULT_OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'deepseek-r1:1.5b';

/** 配置文件目录 */
const runtimeConfigDir = path.resolve(process.cwd(), 'data');
/** 配置文件路径 */
const runtimeConfigFile = path.resolve(runtimeConfigDir, 'ai-runtime-config.json');

/*确保 AI 运行时配置目录存在*/
async function ensureConfigDir() {
  await mkdir(runtimeConfigDir, { recursive: true });
}

/*读取当前 AI 运行时配置*/
export async function getAiRuntimeConfig() {
  await ensureConfigDir();

  try {
    const raw = await readFile(runtimeConfigFile, 'utf8');
    const parsed = JSON.parse(raw);

    return {
      host: String(parsed.host || DEFAULT_OLLAMA_HOST),
      selectedModel: String(parsed.selectedModel || DEFAULT_OLLAMA_MODEL),
    };
  } catch {
    return {
      host: DEFAULT_OLLAMA_HOST,
      selectedModel: DEFAULT_OLLAMA_MODEL,
    };
  }
}

/*保存并返回最新 AI 运行时配置*/
export async function setAiRuntimeConfig(nextConfig) {
  const current = await getAiRuntimeConfig();
  const merged = {
    host: String(nextConfig.host || current.host || DEFAULT_OLLAMA_HOST),
    selectedModel: String(nextConfig.selectedModel || current.selectedModel || DEFAULT_OLLAMA_MODEL),
  };

  await ensureConfigDir();
  await writeFile(runtimeConfigFile, JSON.stringify(merged, null, 2), 'utf8');
  return merged;
}
