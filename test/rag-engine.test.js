const test = require('node:test');
const assert = require('node:assert/strict');
const { buildKnowledgeIndex, retrieveRelevantDocuments, detectLanguage } = require('../rag-engine');

test('detects supported languages from queries', () => {
  assert.equal(detectLanguage('How does AI help with drug discovery?'), 'en');
  assert.equal(detectLanguage('¿Cómo puede la IA acelerar el descubrimiento de fármacos?'), 'es');
  assert.equal(detectLanguage('Comment l’IA peut-elle accélérer la découverte de médicaments ?'), 'fr');
});

test('retrieves the most relevant document chunks for a scientific query', () => {
  const documents = [
    {
      id: 'doc-1',
      title: 'AI in healthcare',
      language: 'en',
      content: 'Artificial intelligence accelerates drug discovery by analyzing molecular structures and predicting binding affinity.'
    },
    {
      id: 'doc-2',
      title: 'Climate science',
      language: 'en',
      content: 'Climate models estimate the impact of greenhouse gas emissions on sea level rise and heat extremes.'
    }
  ];

  const index = buildKnowledgeIndex(documents);
  const matches = retrieveRelevantDocuments('How can AI accelerate drug discovery?', index, 3);

  assert.equal(matches[0].id, 'doc-1');
  assert.ok(matches[0].score > matches[1].score);
});
