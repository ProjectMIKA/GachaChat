import test from 'node:test';
import assert from 'node:assert/strict';
import {
    buildCoreIdentityPrompt,
    deriveDefaultOutfits,
    parseCoreIdentityResponse,
    rescueJsonObject,
    sanitizeCoreAppearanceTags,
    summarizeIdentityReport,
} from '../src/core/engines/identityEngine.js';

const MEOW_XML = [
    '<meow>',
    '  <occupation>Freelance courier and part-time cafe barista.</occupation>',
    '  <schedule day="weekday" period="early_morning">Sleeping in her apartment</schedule>',
    '  <schedule day="weekday" period="morning">Deliveries around downtown</schedule>',
    '  <schedule day="weekday" period="afternoon">Barista shift at the corner cafe</schedule>',
    '  <schedule day="weekday" period="evening">Evening run along the river</schedule>',
    '  <schedule day="weekday" period="night">Relaxing at home with music</schedule>',
    '  <schedule day="weekday" period="late_night">Sleeping in her apartment</schedule>',
    '  <schedule day="weekend" period="morning">Farmers market stroll</schedule>',
    '  <schedule day="weekend" period="afternoon">Training at the park</schedule>',
    '  <schedule day="weekend" period="evening">Arcade with friends</schedule>',
    '  <schedule day="weekend" period="night">Movie night at home</schedule>',
    '  <place day="weekday" period="afternoon">Corner Cafe</place>',
    '  <place day="weekday" period="morning">Downtown District</place>',
    '  <outfit category="work">black polo shirt, apron, denim shorts</outfit>',
    '  <outfit category="casual">oversized hoodie, sneakers</outfit>',
    '  <outfit category="sleep">soft pajama set</outfit>',
    '</meow>',
].join('\n');

const FULL_REPLY = [
    '<think>scanning the card for physical traits...</think>',
    '```json',
    '{',
    '  "coreAppearance": "(1girl:1.2), wolf_ears, fluffy tail, short brown hair, amber eyes, athletic build",',
    '  "soulGemPalette": "Amber",',
    '  "mood": "playful",',
    `  "meowXml": ${JSON.stringify(MEOW_XML)}`,
    '}',
    '```',
].join('\n');

test('buildCoreIdentityPrompt embeds the card fields and the extraction-only law', () => {
    const prompt = buildCoreIdentityPrompt({
        name: 'Luna',
        description: 'A wolf beastkin companion from Lucidia.',
        personality: 'Tomboyish and food-motivated.',
        scenario: 'Traveling the wilds.',
        tags: ['beastkin', 'wolf'],
    });
    assert.match(prompt, /Name: Luna/);
    assert.match(prompt, /wolf beastkin companion/);
    assert.match(prompt, /Tomboyish and food-motivated/);
    assert.match(prompt, /EXTRACTION ONLY/);
    assert.match(prompt, /soulGemPalette/);
    assert.match(prompt, /<meow>/);
    assert.match(prompt, /emerald \| cyan \| pink \| amber \| violet \| ice/);
});

test('parseCoreIdentityResponse extracts appearance, soul gem, mood, M.E.O.W. and wardrobe', () => {
    const res = parseCoreIdentityResponse(FULL_REPLY);
    assert.equal(res.ok, true);
    assert.equal(res.patch.coreAppearance, '1girl, wolf ears, fluffy tail, short brown hair, amber eyes, athletic build');
    assert.equal(res.patch.soulColor, '#FFB000');
    assert.equal(res.patch.soulAccent, '#FF6A00');
    assert.equal(res.patch.mood, 'PLAYFUL');
    assert.equal(res.patch.meowRoutine.places.weekday.afternoon, 'Corner Cafe');
    assert.deepEqual(res.patch.defaultOutfits, [
        'black polo shirt, apron, denim shorts',
        'oversized hoodie, sneakers',
        'soft pajama set',
    ]);
    assert.equal(res.report.meow, true);
    assert.equal(res.report.outfits, 3);
    assert.match(summarizeIdentityReport(res.report, 'Luna'), /appearance locked/);
});

test('parseCoreIdentityResponse fails closed on garbage and empty replies', () => {
    assert.equal(parseCoreIdentityResponse('').ok, false);
    assert.equal(parseCoreIdentityResponse('sorry I cannot do that').ok, false);
    assert.equal(parseCoreIdentityResponse('{broken json').ok, false);
    const noRealData = parseCoreIdentityResponse('{"coreAppearance": "1girl", "meowXml": "not xml"}');
    assert.equal(noRealData.ok, false, 'one lonely tag + junk XML is not an identity lock');
});

test('parseCoreIdentityResponse skips invalid palette / mood but still applies valid appearance', () => {
    const res = parseCoreIdentityResponse(JSON.stringify({
        coreAppearance: '1boy, silver hair, crimson eyes, tall',
        soulGemPalette: 'chartreuse',
        mood: 'SPICY',
    }));
    assert.equal(res.ok, true);
    assert.equal(res.patch.coreAppearance, '1boy, silver hair, crimson eyes, tall');
    assert.equal(res.patch.soulColor, undefined);
    assert.equal(res.patch.mood, undefined);
});

test('rescueJsonObject finds JSON buried in prose and nested braces', () => {
    const raw = 'Sure! Here is the result: {"meowXml": "<meow><occupation>x</occupation></meow>", "mood": "CALM"} hope it helps';
    const obj = rescueJsonObject(raw);
    assert.equal(obj.mood, 'CALM');
    assert.equal(rescueJsonObject('no braces here'), null);
});

test('sanitizeCoreAppearanceTags strips weights, lowercases, dedupes and caps', () => {
    assert.equal(
        sanitizeCoreAppearanceTags('(1girl:1.2), long_red_hair, long red hair, red eyes'),
        '1girl, long red hair, red eyes',
    );
    assert.equal(sanitizeCoreAppearanceTags('onlyone'), '');
    const long = Array.from({ length: 30 }, (_, i) => `trait${i}`).join(', ');
    const capped = sanitizeCoreAppearanceTags(long);
    assert.ok(capped.split(',').length <= 12);
});

test('deriveDefaultOutfits only keeps non-empty outfit categories', () => {
    assert.deepEqual(deriveDefaultOutfits({ outfits: { work: 'suit', casual: '', sleep: 'pajamas' } }), ['suit', 'pajamas']);
    assert.deepEqual(deriveDefaultOutfits(null), []);
});
