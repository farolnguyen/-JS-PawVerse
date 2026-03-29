import { randomUUID } from 'crypto';
import { config } from '../config/env.js';

const rateMap = new Map();

export function checkRateLimit(clientKey) {
  const now = Date.now();
  const ONE_MIN = 60000;
  const ONE_HOUR = 3600000;
  const MAX_MIN = 5;
  const MAX_HOUR = 30;
  let arr = rateMap.get(clientKey);
  if (!arr) {
    arr = [];
    rateMap.set(clientKey, arr);
  }
  arr = arr.filter((t) => now - t < ONE_HOUR);
  rateMap.set(clientKey, arr);
  const recentMin = arr.filter((t) => now - t < ONE_MIN).length;
  if (recentMin >= MAX_MIN) {
    return 'Bạn đang gửi tin nhắn quá nhanh. Vui lòng đợi 1 phút trước khi gửi tiếp.';
  }
  if (arr.length >= MAX_HOUR) {
    return `Bạn đã đạt giới hạn ${MAX_HOUR} tin nhắn/giờ. Vui lòng thử lại sau.`;
  }
  arr.push(now);
  return null;
}

function parseSSE(raw) {
  let assistant = '';
  const lines = raw.split(/\r?\n/);
  let completed = false;
  for (let i = 0; i < lines.length && !completed; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (line.startsWith('event:')) {
      const ev = line.slice('event:'.length).trim();
      if (ev === 'conversation.chat.completed') completed = true;
    } else if (line.startsWith('data:')) {
      const data = line.slice('data:'.length).trim();
      if (data === '[DONE]') continue;
      try {
        const node = JSON.parse(data);
        if (node.type === 'answer' && node.role === 'assistant' && node.content) {
          assistant += node.content;
        }
      } catch {
        /* ignore line */
      }
    }
  }
  return assistant;
}

export async function sendMessage(userMessage, conversationId) {
  if (!config.coze.apiKey || !config.coze.botId) {
    return 'Chatbot chưa được cấu hình (thiếu COZE_API_KEY hoặc COZE_BOT_ID).';
  }
  const userId = conversationId || `website_user_${randomUUID()}`;
  const body = {
    bot_id: config.coze.botId,
    user_id: userId,
    additional_messages: [
      { role: 'user', content: userMessage, content_type: 'text' },
    ],
    stream: true,
    auto_save_history: false,
  };

  const res = await fetch(config.coze.endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.coze.apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Coze HTTP ${res.status}`);
  }
  const raw = await res.text();
  const assistant = parseSSE(raw);
  if (!assistant.trim()) return 'Không nhận được phản hồi từ chatbot.';
  if (assistant.length % 2 === 0) {
    const half = assistant.length / 2;
    if (assistant.slice(0, half) === assistant.slice(half)) {
      return assistant.slice(0, half);
    }
  }
  return assistant;
}
