import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortItems,
  formatFileSize,
  formatShortDate,
  getFolderCounts,
  removeFolderFromItems,
  shouldTriggerFirstSaveConfetti,
  validateFolderName,
  validatePassphrasePair,
} from './stashLogic';
import {
  decryptBytes,
  decryptJson,
  encryptBytes,
  encryptJson,
  evaluatePassphraseStrength,
} from './crypto';
import type { Folder, StashItem } from '../types/stash';

const sampleFolders: Folder[] = [
  { id: 'f1', name: 'Ideas', emoji: '💡', color: 'lime', createdAt: 1 },
  { id: 'f2', name: 'Inspo', emoji: '🎧', color: 'lavender', createdAt: 2 },
];

const sampleItems: StashItem[] = [
  {
    id: 'i1',
    kind: 'note',
    title: 'Weekend film list',
    content: 'Watch Past Lives and Aftersun',
    folderId: 'f1',
    createdAt: 1000,
    updatedAt: 2000,
  },
  {
    id: 'i2',
    kind: 'file',
    title: 'Moodboard shot',
    content: 'Soft lavender aesthetic',
    folderId: 'f2',
    file: { name: 'moodboard.png', type: 'image/png', size: 2048 },
    pinned: true,
    createdAt: 1500,
    updatedAt: 1500,
  },
  {
    id: 'i3',
    kind: 'note',
    title: 'Coffee spot',
    content: 'Try oat matcha on 4th st',
    folderId: null,
    createdAt: 3000,
    updatedAt: 3000,
  },
];

test('filterAndSortItems puts pinned first and filters by folder/query/kind', () => {
  const all = filterAndSortItems(sampleItems);
  assert.deepEqual(
    all.map((i) => i.id),
    ['i2', 'i3', 'i1']
  );

  const byFolder = filterAndSortItems(sampleItems, { folderId: 'f1' });
  assert.deepEqual(
    byFolder.map((i) => i.id),
    ['i1']
  );

  const unfiled = filterAndSortItems(sampleItems, { folderId: 'unfiled' });
  assert.deepEqual(
    unfiled.map((i) => i.id),
    ['i3']
  );

  const byQuery = filterAndSortItems(sampleItems, { query: 'matcha' });
  assert.deepEqual(
    byQuery.map((i) => i.id),
    ['i3']
  );

  const byFilename = filterAndSortItems(sampleItems, { query: 'moodboard.png' });
  assert.deepEqual(
    byFilename.map((i) => i.id),
    ['i2']
  );

  const onlyFiles = filterAndSortItems(sampleItems, { kind: 'file' });
  assert.deepEqual(
    onlyFiles.map((i) => i.id),
    ['i2']
  );
});

test('getFolderCounts tallies items accurately', () => {
  const counts = getFolderCounts(sampleItems);
  assert.equal(counts.f1, 1);
  assert.equal(counts.f2, 1);
  assert.equal(counts.missing, undefined);
});

test('removeFolderFromItems either keeps items unfiled or deletes them', () => {
  const unfiled = removeFolderFromItems(sampleItems, 'f1', false);
  assert.equal(unfiled.length, 3);
  assert.equal(unfiled.find((i) => i.id === 'i1')?.folderId, null);

  const deleted = removeFolderFromItems(sampleItems, 'f1', true);
  assert.equal(deleted.length, 2);
  assert.equal(deleted.find((i) => i.id === 'i1'), undefined);
});

test('validateFolderName enforces non-empty, length, and uniqueness', () => {
  assert.equal(validateFolderName('   ', sampleFolders), 'Give your folder a name.');
  assert.equal(validateFolderName('ideas', sampleFolders), 'You already have a folder with that name.');
  assert.equal(validateFolderName('Ideas', sampleFolders, 'f1'), null);
  assert.equal(validateFolderName('Playlists', sampleFolders), null);
  assert.ok(validateFolderName('a'.repeat(25), sampleFolders));
});

test('validatePassphrasePair and strength evaluator work properly', () => {
  assert.ok(validatePassphrasePair('1234', '1234'));
  assert.ok(validatePassphrasePair('secret12', 'secret99'));
  assert.equal(validatePassphrasePair('secret12', 'secret12'), null);

  assert.equal(evaluatePassphraseStrength('').level, 'empty');
  assert.equal(evaluatePassphraseStrength('abc').level, 'weak');
  assert.equal(evaluatePassphraseStrength('matcha22').level, 'okay');
  assert.equal(evaluatePassphraseStrength('Lavender!Moon2026').level, 'strong');
});

test('shouldTriggerFirstSaveConfetti fires strictly once on first save', () => {
  assert.equal(shouldTriggerFirstSaveConfetti(false, 0, 1), true);
  assert.equal(shouldTriggerFirstSaveConfetti(true, 0, 1), false);
  assert.equal(shouldTriggerFirstSaveConfetti(false, 1, 2), false);
  assert.equal(shouldTriggerFirstSaveConfetti(false, 0, 0), false);
});

test('formatting helpers return concise readable strings', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(2.5 * 1024 * 1024), '2.5 MB');

  const now = 1_000_000_000;
  assert.equal(formatShortDate(now - 20_000, now), 'Just now');
  assert.equal(formatShortDate(now - 5 * 60_000, now), '5m ago');
  assert.equal(formatShortDate(now - 3 * 3_600_000, now), '3h ago');
  assert.equal(formatShortDate(now - 2 * 86_400_000, now), '2d ago');
});

test('encryptJson and decryptJson round-trip and reject wrong passphrase', async () => {
  const payload = { note: 'Secret recipe ✨', count: 42 };
  const encrypted = await encryptJson(payload, 'correct-horse-99', 10_000);
  const decrypted = await decryptJson<typeof payload>(encrypted, 'correct-horse-99');
  assert.deepEqual(decrypted, payload);

  await assert.rejects(() => decryptJson(encrypted, 'wrong-passphrase'));
});

test('encryptBytes and decryptBytes round-trip binary data cleanly', async () => {
  const source = new Uint8Array([1, 2, 3, 250, 251, 252, 253, 254, 255]).buffer;
  const encrypted = await encryptBytes(source, 'vault-pass-123', 10_000);
  const decrypted = await decryptBytes(encrypted, 'vault-pass-123');
  assert.deepEqual(new Uint8Array(decrypted), new Uint8Array(source));
});
