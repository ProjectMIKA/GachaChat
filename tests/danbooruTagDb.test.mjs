import test from 'node:test';
import assert from 'node:assert/strict';
import {
    getBuiltInDanbooruStats,
    dedupeTagList,
    dedupePromptCsv,
    searchBuiltInDanbooruTags,
    canonicalizeBuiltInTag,
} from '../src/core/engines/danbooruTagDb.js';
import {
    queryUnifiedTagSuggestions,
    canonicalizePromptTagList,
    clearLaylaTagCache,
} from '../src/core/engines/laylaTagDb.js';

test('built-in Danbooru DB holds >= 15,000 curated general/meta tags including explicit & SFW', () => {
    const stats = getBuiltInDanbooruStats();
    assert.ok(stats.totalTags >= 15000, `expected >=15000 tags, got ${stats.totalTags}`);
    const sfw = searchBuiltInDanbooruTags('long_hair', { limit: 5 });
    assert.ok(sfw.some((r) => r.norm === 'long_hair'));
    const exp = searchBuiltInDanbooruTags('nipples', { limit: 5 });
    assert.ok(exp.some((r) => r.norm === 'nipples'));
    const aliasHit = searchBuiltInDanbooruTags('catgirl', { limit: 5 });
    assert.ok(aliasHit.length > 0, 'catgirl alias should resolve');
});

test('dedupeTagList / dedupePromptCsv collapses space/underscore/case duplicates', () => {
    const deduped = dedupeTagList('long hair, long_hair, BLUE EYES, blue-eyes, smile');
    assert.equal(deduped.length, 3);
    assert.equal(dedupePromptCsv('long hair, long_hair, smile, smile'), 'long hair, smile');
});

test('Layla user CSV tags take strict top priority with zero duplicates', async () => {
    clearLaylaTagCache();
    const mockLayla = {
        images: {
            async suggestTags(_dict, _q) {
                return [
                    { replacement_tag: 'custom_lora_tag', match_type: 'fuzzy', post_count: 50 },
                    { replacement_tag: 'long_hair', match_type: 'alias', post_count: 999999 },
                ];
            },
        },
    };
    const hits = await queryUnifiedTagSuggestions({
        query: 'long',
        laylaClient: mockLayla,
        useLaylaTagDb: true,
        laylaDictionary: 'my_custom.csv',
        existingText: 'blue eyes, long',
        limit: 6,
    });
    assert.equal(hits[0].source, 'layla');
    assert.equal(hits[0].tag, 'custom_lora_tag');
    const norms = hits.map((h) => h.norm);
    assert.equal(new Set(norms).size, norms.length, 'must never double tags');
});

test('canonicalizeBuiltInTag and canonicalizePromptTagList bypass FLUX and deduplicate snapped aliases', async () => {
    const exact = canonicalizeBuiltInTag('long hair', { useUnderscores: true });
    assert.equal(exact.tag, 'long_hair');
    const creative = canonicalizeBuiltInTag('holding glowing crystal lantern');
    assert.equal(creative.changed, false, 'must not destroy creative multi-word phrases');

    const fluxRes = await canonicalizePromptTagList({
        tags: 'A woman smiling warmly under glowing lanterns.',
        promptingStyle: 'flux',
        enabled: true,
    });
    assert.equal(fluxRes.bypassed, true);
    assert.equal(fluxRes.replacements.length, 0);

    const danRes = await canonicalizePromptTagList({
        tags: 'catgirl, cat ears, long hair, long_hair',
        promptingStyle: 'danbooru',
        enabled: true,
    });
    const norms = danRes.tags.map((t) => t.toLowerCase().replace(/[\s\-_]+/g, '_'));
    assert.equal(new Set(norms).size, norms.length, 'canonicalized output must never double tags');
});
