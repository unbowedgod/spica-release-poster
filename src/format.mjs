// Formats a GitHub Release into clean per-network release copy respecting
// each network's character and grapheme limits (X, Bluesky, Mastodon, LinkedIn).

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

export function graphemeLength(str) {
  return [...segmenter.segment(str)].length;
}

export function extractHighlights(markdown, maxBullets = 3) {
  if (!markdown) return [];
  const lines = String(markdown)
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const bullets = [];
  for (const line of lines) {
    const m = line.match(/^[-*+]\s+(.+)$/);
    if (!m) continue;
    const clean = m[1]
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\u2014/g, ': ')
      .replace(/\s+/g, ' ')
      .trim();
    if (clean.length >= 6) bullets.push(clean);
    if (bullets.length >= maxBullets) break;
  }
  return bullets;
}

function clampGraphemes(text, maxGraphemes) {
  const parts = [...segmenter.segment(text)].map((s) => s.segment);
  if (parts.length <= maxGraphemes) return text;
  return parts.slice(0, Math.max(0, maxGraphemes - 3)).join('').trimEnd() + '...';
}

export function buildReleaseVariants({ repo, tag, title, notes, url }) {
  const heading = title && title.trim() && title.trim() !== tag
    ? `${repo} ${tag}: ${title.trim()}`
    : `${repo} ${tag} is live`;
  const bullets = extractHighlights(notes, 3);
  const linkLine = url ? `\n\nRelease notes: ${url}` : '';

  // Short networks (X: 280 weighted chars with 23-char t.co URLs; Bluesky: 300 graphemes)
  const shortLead = bullets.length > 0
    ? `${heading}\n\n- ${bullets[0]}`
    : heading;

  const blueskyMaxBody = url ? 300 - graphemeLength(linkLine) : 300;
  const blueskyText = `${clampGraphemes(shortLead, blueskyMaxBody)}${linkLine}`;

  // X treats URLs as 23 chars; keep total safe <= 255 chars before link
  const xMaxBody = url ? 240 : 275;
  const xText = `${clampGraphemes(shortLead, xMaxBody)}${linkLine}`;

  // Mastodon (500 chars)
  const mastoBullets = bullets.slice(0, 2).map((b) => `- ${b}`).join('\n');
  const mastoBody = mastoBullets ? `${heading}\n\n${mastoBullets}` : heading;
  const mastodonText = `${clampGraphemes(mastoBody, url ? 495 - linkLine.length : 495)}${linkLine}`;

  // LinkedIn (longer structured release note)
  const liBullets = bullets.map((b) => `- ${b}`).join('\n');
  const linkedinBody = liBullets
    ? `${heading}\n\nWhat changed:\n${liBullets}`
    : `${heading}\n\nJust shipped a new release.`;
  const linkedinText = `${clampGraphemes(linkedinBody, 2800)}${linkLine}`;

  return {
    title: `${repo} ${tag}`,
    x: xText,
    bluesky: blueskyText,
    mastodon: mastodonText,
    linkedin: linkedinText,
  };
}
