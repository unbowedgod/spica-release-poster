#!/usr/bin/env node
// Creates a validated, human-reviewed Spica Post draft whenever a GitHub Release ships.
// Uses the official @spicapost/sdk from npm. Draft-only by default so nothing publishes
// without human sign-off (or pass --publish with explicit approval).

import { appendFileSync } from 'node:fs';
import { SpicaClient } from '@spicapost/sdk';
import { buildReleaseVariants } from './format.mjs';

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const shouldPublish = args.has('--publish');

const repo = process.env.RELEASE_REPO || process.env.GITHUB_REPOSITORY || 'your-org/your-repo';
const tag = process.env.RELEASE_TAG || process.env.GITHUB_REF_NAME || 'v1.0.0';
const title = process.env.RELEASE_TITLE || '';
const notes = process.env.RELEASE_NOTES || '';
const url = process.env.RELEASE_URL || '';
const baseUrl = process.env.SPICA_BASE_URL || undefined;
const apiKey = process.env.SPICA_API_KEY || '';
const explicitAccountIds = (process.env.SPICA_ACCOUNT_IDS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const variants = buildReleaseVariants({ repo, tag, title, notes, url });

if (dryRun) {
  console.log(JSON.stringify({ mode: 'dry-run', variants }, null, 2));
  process.exit(0);
}

if (!apiKey) {
  console.error('Missing SPICA_API_KEY. Create a brand-scoped Bearer key (sp_live_...) at https://app.spicapost.com/developers');
  process.exit(1);
}

const spica = new SpicaClient({ apiKey, ...(baseUrl ? { baseUrl } : {}) });

const accountsRes = await spica.accounts.list();
const allAccounts = Array.isArray(accountsRes?.accounts) ? accountsRes.accounts : [];
const targetAccounts = explicitAccountIds.length > 0
  ? allAccounts.filter((a) => explicitAccountIds.includes(a.id))
  : allAccounts.filter((a) => a.connected !== false);

if (targetAccounts.length === 0) {
  console.error('No connected Spica Post accounts matched. Connect an account or check SPICA_ACCOUNT_IDS.');
  process.exit(1);
}

const draftVariants = targetAccounts.map((acc) => {
  const net = String(acc.network || '').toLowerCase();
  const text = variants[net] || variants.linkedin;
  return { accountId: acc.id, text };
});

const created = await spica.drafts.create({
  title: variants.title,
  variants: draftVariants,
  notes: `Generated from GitHub Release ${repo} ${tag}`,
});

const draftId = created?.draft?.id || created?.id;
const version = created?.draft?.version ?? created?.version ?? 1;
const draftLink = created?.link || created?.draft?.link || 'https://app.spicapost.com/';

let validation = null;
if (draftId) {
  validation = await spica.drafts.validate(draftId, { version });
}

let publishResult = null;
if (shouldPublish && draftId && validation?.ok !== false) {
  publishResult = await spica.drafts.publish(draftId, {
    version,
    idempotencyKey: `gh-release:${repo}:${tag}`,
  });
}

const summary = {
  draftId,
  version,
  draftLink,
  accountsTargeted: targetAccounts.map((a) => `${a.network}:${a.handle || a.id}`),
  validated: validation?.ok ?? null,
  published: Boolean(publishResult),
};

console.log(JSON.stringify(summary, null, 2));

if (process.env.GITHUB_STEP_SUMMARY) {
  const md = [
    `### Spica Post Release Draft (${repo} ${tag})`,
    `- **Draft link:** ${draftLink}`,
    `- **Accounts:** ${summary.accountsTargeted.join(', ')}`,
    `- **Validated:** ${summary.validated}`,
    `- **Mode:** ${shouldPublish ? 'Published' : 'Draft awaiting human approval'}`,
    '',
  ].join('\n');
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);
}
