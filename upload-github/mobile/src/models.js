// Modelos pré-prontos (cloud) + OpenRouter Free + destaques
// Catálogo de modelos. Limites e cobrança são definidos pelo provedor da API.
// Modelos free do OpenCode retornam 403 fora do OpenCode; use modelos pagos/Go.

export const FEATURED_MODELS = [
  {
    id: 'deepseek/deepseek-v4.1-flash',
    name: 'DeepSeek V4.1 Flash',
    provider: 'cloud',
    tier: 'featured',
    context: 1000000,
    note: 'DeepSeek V4.1 Flash (destaque). ID real: deepseek-v4.1-flash-free. Os modelos free da OpenCode só funcionam dentro do app OpenCode / Go; chamadas diretas retornam 429. Fonte: huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash.',
    tags: ['featured', 'deepseek', 'flash', 'reasoning'],
    source: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash',
    wireModel: 'deepseek-v4.1-flash-free'
  },
  {
    id: 'tencent/hy4-flash',
    name: 'Hy4 Flash (Tencent Hunyuan)',
    provider: 'cloud',
    tier: 'featured',
    context: 256000,
    note: 'Tencent Hunyuan Hy4-flash (destaque). ID real: hy4-flash-free. Os modelos free da OpenCode só funcionam dentro do app OpenCode / Go; chamadas diretas retornam 429. Fonte: github.com/Tencent-Hunyuan/Hy4-flash.',
    tags: ['featured', 'tencent', 'hunyuan', 'hy4', 'flash'],
    source: 'https://github.com/Tencent-Hunyuan/Hy4-flash',
    wireModel: 'hy4-flash-free'
  }
];

export const CLOUD_MODELS = [
  ...FEATURED_MODELS,
  { id: 'openai/gpt-4.1', name: 'GPT-4.1 (Cloud)', provider: 'cloud', tier: 'pro', context: 1047576, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'gpt'] },
  { id: 'openai/gpt-4.1-mini', name: 'GPT-4.1 Mini (Cloud)', provider: 'cloud', tier: 'fast', context: 1047576, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'gpt'] },
  { id: 'openai/o3-mini', name: 'o3-mini (Cloud)', provider: 'cloud', tier: 'reasoning', context: 200000, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'reasoning'] },
  { id: 'anthropic/claude-3.7-sonnet', name: 'Claude 3.7 Sonnet (Cloud)', provider: 'cloud', tier: 'pro', context: 200000, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'claude'] },
  { id: 'anthropic/claude-3.5-haiku', name: 'Claude 3.5 Haiku (Cloud)', provider: 'cloud', tier: 'fast', context: 200000, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'claude'] },
  { id: 'google/gemini-2.5-pro', name: 'Gemini 2.5 Pro (Cloud)', provider: 'cloud', tier: 'pro', context: 1048576, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'gemini'] },
  { id: 'google/gemini-2.5-flash', name: 'Gemini 2.5 Flash (Cloud)', provider: 'cloud', tier: 'fast', context: 1048576, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'gemini'] },
  { id: 'deepseek/deepseek-chat', name: 'DeepSeek Chat (Cloud)', provider: 'cloud', tier: 'balanced', context: 128000, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'deepseek'] },
  { id: 'deepseek/deepseek-r1', name: 'DeepSeek R1 (Cloud)', provider: 'cloud', tier: 'reasoning', context: 128000, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'deepseek', 'reasoning'] },
  { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B (Cloud)', provider: 'cloud', tier: 'open', context: 131072, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'llama'] },
  { id: 'qwen/qwen-2.5-coder-32b-instruct', name: 'Qwen 2.5 Coder 32B (Cloud)', provider: 'cloud', tier: 'code', context: 131072, note: 'Modelo cloud (configure endpoint e API key no app)', tags: ['cloud', 'qwen', 'code'] },
  { id: 'local/custom-model', name: 'Modelo Local / Custom', provider: 'local', tier: 'local', context: 32768, note: 'Use endpoint local (LM Studio/Ollama/etc.)', tags: ['local'] }
];

// Alias de compatibilidade interna (evita quebra se algum import antigo existir)
export const OPENCODE_MODELS = CLOUD_MODELS;

// Somente modelos GRATUITOS (pricing.prompt = 0) que responderam 200 com ferramentas MCP
// no teste feito com a chave OpenRouter em 09/12/2026. Modelos com 429 foram removidos.
export const OPENROUTER_FREE_MODELS = [
  { id: 'openrouter/nvidia/nemotron-3.5-super-vl:free', name: 'Nemotron 3.5 Super VL', provider: 'openrouter', tier: 'free', context: 1000000, note: 'Grátis (US$ 0). 1M de contexto, visão e tool calling. Testado com 200. Padrão recomendado.', tags: ['openrouter', 'free', 'nvidia', 'visão'] },
  { id: 'openrouter/nvidia/nemotron-3-ultra-550b-a55b:free', name: 'Nemotron 3 Ultra 550B', provider: 'openrouter', tier: 'free', context: 1000000, note: 'Grátis (US$ 0). Modelo grande de raciocínio, 1M de contexto. Testado com 200.', tags: ['openrouter', 'free', 'nvidia', 'raciocínio'] },
  { id: 'openrouter/nvidia/nemotron-3.5-lightning:free', name: 'Nemotron 3.5 Lightning', provider: 'openrouter', tier: 'free', context: 1000000, note: 'Grátis (US$ 0). Rápido, 1M de contexto. Testado com 200.', tags: ['openrouter', 'free', 'nvidia', 'rápido'] },
  { id: 'openrouter/nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', name: 'Nemotron 3 Nano Omni', provider: 'openrouter', tier: 'free', context: 256000, note: 'Grátis (US$ 0). Multimodal com raciocínio. Testado com 200.', tags: ['openrouter', 'free', 'nvidia', 'multimodal'] },
  { id: 'openrouter/recursive/flint-v1.1:free', name: 'Recursive Flint 1.1', provider: 'openrouter', tier: 'free', context: 262144, note: 'Grátis (US$ 0). Focado em código. Testado com 200.', tags: ['openrouter', 'free', 'código'] },
  { id: 'openrouter/openrouter/free', name: 'Roteador Free', provider: 'openrouter', tier: 'free', context: 200000, note: 'Grátis (US$ 0). Escolhe automaticamente um modelo free disponível. Testado com 200.', tags: ['openrouter', 'free', 'auto'] },
  { id: 'openrouter/meta/muse-ember-1.1:free', name: 'Muse Ember 1.1', provider: 'openrouter', tier: 'free', context: 1048576, note: 'Grátis (US$ 0). 1M de contexto, texto/imagem/arquivo/áudio/vídeo.', tags: ['openrouter', 'free', 'meta', 'multimodal'] },
  { id: 'openrouter/google/gemma-4-26b-a4b-it:free', name: 'Gemma 4 26B A4B', provider: 'openrouter', tier: 'free', context: 262144, note: 'Grátis (US$ 0). 262K de contexto, texto/imagem/vídeo.', tags: ['openrouter', 'free', 'google', 'gemma'] },
  { id: 'openrouter/google/gemma-4-31b-it:free', name: 'Gemma 4 31B', provider: 'openrouter', tier: 'free', context: 262144, note: 'Grátis (US$ 0). 262K de contexto, texto/imagem/vídeo.', tags: ['openrouter', 'free', 'google', 'gemma'] }
];

export const ALL_PRESET_MODELS = [...OPENROUTER_FREE_MODELS];

export function getModelById(id) {
  return ALL_PRESET_MODELS.find(m => m.id === id) || null;
}

// Usado para avisar quando o usuário seleciona um modelo que pode cobrar.
export function isFreeModel(model) {
  if (!model) return false;
  if (model.free === true || model.tier === 'free') return true;
  const id = String(model.id || '');
  return /:free$/i.test(id) || /(^|[\s(])free([)\s]|$)/i.test(String(model.name || ''));
}

export function resolveApiModelId(modelId) {
  if (!modelId) return modelId;
  if (modelId.startsWith('openrouter/')) return modelId.slice('openrouter/'.length);
  return modelId;
}

export function isOpenRouterModel(modelId) {
  return typeof modelId === 'string' && modelId.startsWith('openrouter/');
}

export const DEFAULT_MODEL_ID = 'openrouter/nvidia/nemotron-3.5-super-vl:free';
