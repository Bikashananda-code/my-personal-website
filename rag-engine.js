const fs = require('fs');
const path = require('path');

function normalizeText(text = '') {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectLanguage(text = '') {
  const normalized = normalizeText(text);
  const spanishMarkers = ['como', 'que', 'por que', 'puede', 'ciencia', 'investigacion'];
  const frenchMarkers = ['comment', 'pourquoi', 'peut', 'scientifique', 'recherche'];
  if (spanishMarkers.some((marker) => normalized.includes(marker))) return 'es';
  if (frenchMarkers.some((marker) => normalized.includes(marker))) return 'fr';
  return 'en';
}

function buildKnowledgeIndex(documents = []) {
  return documents.map((doc) => ({
    ...doc,
    tokens: normalizeText(doc.content).split(' ').filter(Boolean),
    normalizedTitle: normalizeText(doc.title || ''),
    normalizedContent: normalizeText(doc.content || '')
  }));
}

function retrieveRelevantDocuments(query, index, limit = 5) {
  const queryTokens = normalizeText(query).split(' ').filter(Boolean);
  const scored = index
    .map((doc) => {
      const contentTokens = new Set(doc.tokens);
      const overlap = queryTokens.filter((token) => contentTokens.has(token)).length;
      const titleBoost = doc.normalizedTitle && normalizeText(query).includes(doc.normalizedTitle) ? 3 : 0;
      const score = overlap * 3 + titleBoost + (doc.language === detectLanguage(query) ? 1 : 0);
      return { ...doc, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit);
}

function readKnowledgeBase(rootDir) {
  const dataDir = path.join(rootDir, 'knowledge');
  if (!fs.existsSync(dataDir)) return [];

  const files = fs.readdirSync(dataDir).filter((file) => file.endsWith('.md'));
  return files.map((file) => {
    const content = fs.readFileSync(path.join(dataDir, file), 'utf8');
    return {
      id: file.replace(/\.md$/, ''),
      title: file.replace(/\.md$/, '').replace(/-/g, ' '),
      language: 'en',
      content
    };
  });
}

function buildAnswer(query, documents, options = {}) {
  const language = detectLanguage(query);
  const topDocs = retrieveRelevantDocuments(query, buildKnowledgeIndex(documents), 3);
  const answer = topDocs.length
    ? `In ${language.toUpperCase()}, I found ${topDocs.length} relevant scientific references. ${topDocs[0].content.slice(0, 250)}...`
    : 'I could not find a strong scientific match. Please share more context or ask in another language.';

  return {
    language,
    answer,
    sources: topDocs.map((doc) => ({ id: doc.id, title: doc.title }))
  };
}

module.exports = {
  detectLanguage,
  buildKnowledgeIndex,
  retrieveRelevantDocuments,
  readKnowledgeBase,
  buildAnswer
};
