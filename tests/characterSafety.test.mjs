// ✨ CHARACTER SAFETY ENGINE TESTS — macro expansion + protected-soul guard ✨
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { expandCharacterMacros, isProtectedCharacter } from '../src/core/engines/characterSafety.js';

test('expandCharacterMacros replaces {{char}} and {{user}} case-insensitively', () => {
    assert.equal(expandCharacterMacros('So, {{user}}?! {{CHAR}} steps down.', { charName: 'Luna', userName: 'Apollo' }), 'So, Apollo?! Luna steps down.');
    assert.equal(expandCharacterMacros('{{ char }} waves at {{ USER }}', { charName: 'Kana', userName: 'Master' }), 'Kana waves at Master');
});

test('expandCharacterMacros defaults and empty input', () => {
    assert.equal(expandCharacterMacros(''), '');
    assert.equal(expandCharacterMacros(null), '');
    assert.equal(expandCharacterMacros('{{char}} and {{user}}'), 'Companion and Master');
});

test('expandCharacterMacros is $-safe (replacer functions)', () => {
    assert.equal(expandCharacterMacros('{{user}} $& {{char}} $1', { charName: '$&', userName: 'A$1' }), 'A$1 $& $& $1');
});

test('expandCharacterMacros is idempotent', () => {
    const once = expandCharacterMacros('{{char}} met {{user}}', { charName: 'Luna', userName: 'Apollo' });
    assert.equal(expandCharacterMacros(once, { charName: 'Luna', userName: 'Apollo' }), once);
});

test('expandCharacterMacros ignores single-brace placeholders', () => {
    assert.equal(expandCharacterMacros('{user} {char} stay raw', { charName: 'X', userName: 'Y' }), '{user} {char} stay raw');
});

test('isProtectedCharacter: canonical mika id is protected EVERYWHERE', () => {
    assert.equal(isProtectedCharacter({ id: 'mika' }), true);
    assert.equal(isProtectedCharacter({ id: 'mika' }, {}, { hasClineLink: false }), true);
});

test('isProtectedCharacter: builtin and protected flags are protected everywhere', () => {
    assert.equal(isProtectedCharacter({ id: 'char_luna_1', builtin: true }), true);
    assert.equal(isProtectedCharacter({ id: 'char_kana_9', protected: true }), true);
});

test('isProtectedCharacter: normal characters stay deletable without a Cline mount', () => {
    assert.equal(isProtectedCharacter({ id: 'char_luna_1' }), false);
    assert.equal(isProtectedCharacter({ id: 'char_luna_1' }, { clineLinkedCharacterId: 'char_luna_1' }), false);
});

test('isProtectedCharacter: linked-id check stays capability-gated (Den parity)', () => {
    assert.equal(isProtectedCharacter({ id: 'char_kana_9' }, { clineLinkedCharacterId: 'char_kana_9' }, { hasClineLink: true }), true);
    assert.equal(isProtectedCharacter({ id: 'char_kana_9' }, {}, { hasClineLink: true }), false);
});

test('isProtectedCharacter: garbage input never throws', () => {
    assert.equal(isProtectedCharacter(null), false);
    assert.equal(isProtectedCharacter(undefined), false);
    assert.equal(isProtectedCharacter('mika'), false);
});
