import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateDemoClientTitle,
  translateDemoForClient,
} from '../src/demo/demoTranslator.js';

test('translates auth/JWT tasks without leaking jargon', () => {
  const title = generateDemoClientTitle('Refactor AuthController to use JWT stateless auth payload');
  const summary = translateDemoForClient('Refactor AuthController to use JWT stateless auth payload', 'done');
  assert.equal(title, 'Login Security Update');
  assert.match(summary, /complete and live/i);
  assert.doesNotMatch(summary, /\b(JWT|AuthController|refactor)\b/i);
});

test('translates Redis/caching tasks with status-appropriate wording', () => {
  const todo = translateDemoForClient('Implement Redis caching for user sessions', 'todo');
  const inProgress = translateDemoForClient('Implement Redis caching for user sessions', 'in-progress');
  const done = translateDemoForClient('Implement Redis caching for user sessions', 'done');
  assert.equal(generateDemoClientTitle('Implement Redis caching for user sessions'), 'Speed Optimization');
  assert.match(todo, /scheduled/i);
  assert.match(inProgress, /underway/i);
  assert.match(done, /complete/i);
});

test('handles rate limiting, payments, UI, and CI/CD keywords', () => {
  assert.equal(
    generateDemoClientTitle('Setup rate limiting for the external public API'),
    'Platform Protection Upgrade'
  );
  assert.equal(
    generateDemoClientTitle('Implement Stripe webhook handler for payment events'),
    'Checkout Experience Update'
  );
  assert.equal(
    generateDemoClientTitle('Responsive mobile CSS layout tweaks'),
    'Interface Polish'
  );
  assert.equal(
    generateDemoClientTitle('Setup CI/CD pipeline in GitHub Actions config'),
    'Automated Deployment'
  );
});

test('falls back cleanly for unrecognized or empty task titles', () => {
  const fallbackTitle = generateDemoClientTitle('Refactor implement configure');
  const fallbackSummary = translateDemoForClient('Reticulate internal widgets', 'done');
  assert.equal(fallbackTitle, 'Platform Improvement');
  assert.match(fallbackSummary, /complete and live/i);
});
