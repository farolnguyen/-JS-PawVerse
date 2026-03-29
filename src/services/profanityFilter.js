/**
 * Port of ProfanityFilterService (subset of lists for bundle size; extend as needed).
 */
const SEVERE_VI = [
  'địt',
  'đụ',
  'lồn',
  'cặc',
  'đĩ',
  'chó má',
  'vcl',
  'đmm',
  'cmm',
  'clmm',
];
const SEVERE_EN = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'nigger',
  'rape',
  'cunt',
  'cock',
];
const MILD_VI = ['ngu', 'dốt', 'rác', 'lừa đảo', 'scam'];
const MILD_EN = ['stupid', 'idiot', 'trash', 'hate', 'worst'];

function norm(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function hasWord(text, word) {
  if (word.includes(' ')) return text.includes(word);
  try {
    return new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(text);
  } catch {
    return text.includes(word);
  }
}

export function analyzeContent(text) {
  if (!text?.trim()) return 'NONE';
  const lower = text.toLowerCase();
  const noAcc = norm(text);
  for (const w of SEVERE_VI) {
    if (hasWord(lower, w) || hasWord(noAcc, norm(w))) return 'SEVERE';
  }
  for (const w of SEVERE_EN) {
    if (hasWord(lower, w)) return 'SEVERE';
  }
  for (const w of MILD_VI) {
    if (hasWord(lower, w) || hasWord(noAcc, norm(w))) return 'MILD';
  }
  for (const w of MILD_EN) {
    if (hasWord(lower, w)) return 'MILD';
  }
  return 'NONE';
}
