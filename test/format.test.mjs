import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReleaseVariants, extractHighlights, graphemeLength } from '../src/format.mjs';

test('extractHighlights strips markdown links and code ticks cleanly', () => {
  const notes = [
    '## Highlights',
    '- Added [OAuth 2.1](https://example.com) discovery for `claude mcp add`',
    '- Cut default tool schema footprint to 39 tools',
    '- Fixed **retry** handling on HTTP 429',
  ].join('\n');
  const bullets = extractHighlights(notes, 3);
  assert.equal(bullets.length, 3);
  assert.equal(bullets[0], 'Added OAuth 2.1 discovery for claude mcp add');
  assert.equal(bullets[2], 'Fixed retry handling on HTTP 429');
});

test('buildReleaseVariants respects Bluesky 300-grapheme and Mastodon 500-char caps', () => {
  const longBullet = 'Shipped '.repeat(60) + 'improvements across every endpoint.';
  const res = buildReleaseVariants({
    repo: 'acme/widget',
    tag: 'v2.4.0',
    title: 'Fast streaming builds',
    notes: `- ${longBullet}\n- Added TypeScript 6 definitions`,
    url: 'https://github.com/acme/widget/releases/tag/v2.4.0',
  });

  assert.ok(graphemeLength(res.bluesky) <= 300, `Bluesky exceeded 300 graphemes: ${graphemeLength(res.bluesky)}`);
  assert.ok(res.mastodon.length <= 500, `Mastodon exceeded 500 chars: ${res.mastodon.length}`);
  assert.ok(res.bluesky.includes('https://github.com/acme/widget/releases/tag/v2.4.0'));
  assert.ok(res.linkedin.includes('What changed:'));
  assert.ok(!res.x.includes('\u2014'));
  assert.ok(!res.linkedin.includes('\u2014'));
});
