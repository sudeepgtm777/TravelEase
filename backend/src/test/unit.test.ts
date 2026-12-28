import './setup';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getChatbotReply } from '../services/chatbot.service';
import { FALLBACK_REPLY, REPLIES } from '../services/chatbotReplies';
import { passwordResetEmail } from '../services/emailTemplates';
import {
  extractTourFeatures,
  jaccardSimilarity,
} from '../services/recommendation.service';
import { buildFilter } from '../utils/listQuery';

test('jaccardSimilarity', () => {
  assert.equal(jaccardSimilarity(new Set(), new Set()), 0);
  assert.equal(jaccardSimilarity(new Set([1, 2]), new Set([2, 3])), 1 / 3);
  assert.equal(jaccardSimilarity(new Set([1]), new Set([1])), 1);
});

test('extractTourFeatures', () => {
  const features = extractTourFeatures({
    name: 'Pokhara Lake Walk',
    summary: 'A cultural stroll',
    difficulty: 'easy',
    duration: 4,
    maxGroupSize: 15,
    price: 2000,
    ratingsAverage: 4.2,
    startLocation: {
      type: 'Point',
      coordinates: [83.9, 28.2],
      description: 'Pokhara, Nepal',
    },
  });
  assert.deepEqual([...features].sort(), [
    'difficulty:easy',
    'duration:medium',
    'group:medium',
    'location:pokhara, nepal',
    'price:moderate',
    'rating:good',
    'region:pokhara',
    'type:cultural',
    'type:lake',
  ]);
});

test('chatbot replies', () => {
  assert.equal(getChatbotReply('Hello'), REPLIES.hello);
  assert.equal(
    getChatbotReply('What is the weather in Pokhara?'),
    REPLIES['pokhara weather'],
  );
  assert.equal(getChatbotReply('tell me about rara'), REPLIES.rara);
  assert.equal(getChatbotReply('constructor'), FALLBACK_REPLY);
});

test('buildFilter keeps known fields and range operators only', () => {
  const options = {
    filters: { price: 'number', difficulty: 'string' },
  } as const;
  assert.deepEqual(
    buildFilter(
      {
        price: { gte: '500', $where: '1', ne: '0' },
        difficulty: ['easy', 'medium'],
        password: 'x',
        sort: 'price',
      },
      options,
    ),
    { price: { $gte: '500' }, difficulty: { $in: ['easy', 'medium'] } },
  );
  assert.deepEqual(buildFilter({ difficulty: { $ne: 'easy' } }, options), {});
});

test('emails escape user input', () => {
  const { html, text } = passwordResetEmail(
    '<b>Sita</b>',
    'https://site.example/reset-password/abc',
  );
  assert.ok(html.includes('&lt;b&gt;Sita&lt;&#x2F;b&gt;'));
  assert.ok(html.includes('href="https://site.example/reset-password/abc"'));
  assert.ok(text.includes('https://site.example/reset-password/abc'));
});
