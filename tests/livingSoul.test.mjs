import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    normalizeLoreEntry,
    resolveLinkedNpcEntry,
    matchLorebookEntries,
    mergeCastSpark,
    mergeRollingNpcProfile,
    parseEpisodeCompileResponse,
    parseCastAndLocationResponse,
} from '../src/core/engines/lorebookEngine.js';
import {
    arbitrateAutoRecall,
    computeStemOverlap,
    extractDistinctiveStems,
} from '../src/core/engines/recallArbiter.js';
import {
    buildNpcPortraitPrompt,
    parseSoulBirthResponse,
    buildFallbackSoulBirthCard,
    buildReciprocalOriginNpcLore,
} from '../src/core/engines/soulBirthEngine.js';
import {
    extractJournalInkIntent,
    parseSoulGrowthResponse,
    mergeDimEcho,
    formatStableSoulAnchors,
} from '../src/core/engines/soulGrowthEngine.js';
import { assembleImagePrompt, buildOobPhotoTagsAsk } from '../src/core/engines/imageDirector.js';

describe('lorebookEngine (The Living Soul)', () => {
    it('normalizes all 4 categories and enforces secondaryKeys AND + sticky/cooldown + recursion', () => {
        const npc = normalizeLoreEntry({
            id: 'npc_kana',
            category: 'npc',
            name: 'Kana',
            keys: ['kana'],
            secondaryKeys: ['rooftop'],
            sticky: 2,
            cooldown: 2,
            content: 'Rival guitarist who meets on the rooftop. Mentions Glass Harbor.',
            npcProfile: { role: 'Rival', coreAppearance: 'silver hair, red jacket', defaultOutfit: 'leather jacket' },
        });
        const loc = normalizeLoreEntry({
            id: 'loc_harbor',
            category: 'location',
            name: 'Glass Harbor',
            keys: ['glass harbor'],
            allowRecursion: true,
            content: 'Mist-wrapped pier lit by neon buoys.',
            locationProfile: { indoor: false, visualAnchors: 'neon buoys, wet wooden pier, harbor fog' },
        });
        assert.equal(npc.category, 'npc');
        assert.equal(loc.category, 'location');

        // Missing secondary key -> should NOT match
        const miss = matchLorebookEntries([npc, loc], [{ role: 'user', content: 'I saw Kana today.' }]);
        assert.equal(miss.matched.length, 0);

        // Both primary + secondary key -> matches npc + 1-hop recursion into Glass Harbor
        const hit = matchLorebookEntries([npc, loc], [{ role: 'user', content: 'Kana waited on the rooftop.' }], {
            timerState: {},
            turnIndex: 1,
        });
        assert.ok(hit.matched.some((e) => e.id === 'npc_kana'));
        assert.ok(hit.matched.some((e) => e.id === 'loc_harbor'));

        // Next turn without keyword -> sticky keeps npc_kana active
        const stickyTurn = matchLorebookEntries([npc, loc], [{ role: 'user', content: 'Nice weather.' }], {
            timerState: hit.nextTimerState,
            turnIndex: 2,
        });
        assert.ok(stickyTurn.matched.some((e) => e.id === 'npc_kana'));
    });

    it('resolves linked NPC entries from live Character Card state', () => {
        const npc = normalizeLoreEntry({
            id: 'npc_sera',
            category: 'npc',
            name: 'Sera',
            keys: ['sera'],
            content: 'Old draft description',
            npcProfile: { coreAppearance: 'old hair', linkedCharacterId: 'char_sera' },
        });
        const resolved = resolveLinkedNpcEntry(npc, [{
            id: 'char_sera',
            name: 'Sera Vance',
            coreAppearance: 'platinum bob, amber eyes',
            defaultOutfits: ['white lab coat'],
            liveLocation: { place: 'Observatory' },
            bond: { currentBeat: 'Researching the signal together.' },
        }]);
        assert.equal(resolved.npcProfile.coreAppearance, 'platinum bob, amber eyes');
        assert.equal(resolved.npcProfile.defaultOutfit, 'white lab coat');
    });

    it('graduates Cast Sparks on 2 sightings and preserves locked appearance on rolling NPC updates', () => {
        const first = mergeCastSpark([], { name: 'Vex', role: 'Broker', coreAppearance: 'green coat, visor' }, { nowMs: 100 });
        assert.equal(first.promoted, null);
        assert.equal(first.sparks.length, 1);
        const second = mergeCastSpark(first.sparks, { name: 'Vex', currentArc: 'Owes a favor', facts: ['Knows the subway tunnels'] }, { nowMs: 200 });
        assert.ok(second.promoted);
        assert.equal(second.promoted.name, 'Vex');
        assert.equal(second.promoted.npcProfile.coreAppearance, 'green coat, visor');

        const existingNpc = normalizeLoreEntry({
            id: 'npc_vex',
            category: 'npc',
            name: 'Vex',
            keys: ['vex'],
            content: 'Information broker.',
            npcProfile: { coreAppearance: 'green coat, visor', defaultOutfit: 'trenchcoat', facts: ['Drinks espresso'] },
        });
        const updated = mergeRollingNpcProfile(existingNpc, {
            coreAppearance: 'purple hair, completely different',
            defaultOutfit: 'pink dress',
            currentArc: 'Traded a keycard',
            facts: ['Carries a brass compass'],
        });
        assert.equal(updated.npcProfile.coreAppearance, 'green coat, visor');
        assert.equal(updated.npcProfile.defaultOutfit, 'trenchcoat');
        assert.equal(updated.npcProfile.currentArc, 'Traded a keycard');
        assert.ok(updated.npcProfile.facts.includes('Carries a brass compass'));
    });

    it('parses episode compile and cast/location responses safely', () => {
        const ep = parseEpisodeCompileResponse('{"should_create":true,"name":"Ep. 4: Lantern Storm","keys":["lantern","storm"],"secondary_keys":[],"content":"They sheltered under the shrine eaves.","cast":["Mika"],"location":"Hilltop Shrine"}');
        assert.equal(ep.shouldCreate, true);
        assert.equal(ep.name, 'Ep. 4: Lantern Storm');
        const cl = parseCastAndLocationResponse('{"npcs":[{"name":"Ren","role":"Barista","coreAppearance":"dark hair, apron"}],"locations":[{"name":"Nocturne Cafe","indoor":true,"visualAnchors":"warm amber bulbs, rain-streaked glass","atmosphere":"cozy midnight"}]}');
        assert.equal(cl.npcs.length, 1);
        assert.equal(cl.locations.length, 1);
        assert.equal(cl.locations[0].indoor, true);
    });
});

describe('recallArbiter', () => {
    it('deduplicates cross-layer items, suppresses active context, keeps rare Journal slot, and enforces 1800-char cap', () => {
        const overlap = computeStemOverlap(extractDistinctiveStems('rooftop guitar promise'), extractDistinctiveStems('rooftop guitar promised song'));
        assert.ok(overlap.sharedCount >= 2 && overlap.jaccard >= 0.4);
        const res = arbitrateAutoRecall({
            loreHits: [{ id: 'l1', text: 'Lantern Festival vow on the riverbank bridge under golden fireworks.' }],
            journalHits: [
                { id: 'j_dup', text: 'Lantern Festival vow on the riverbank bridge under golden fireworks.' },
                { id: 'j_uniq', text: 'I quietly realized I trust them with my unfinished sketchbook songs.' },
            ],
            memoryHits: [
                { id: 'm_ctx', text: 'We just ordered spicy ramen and talked about neon signs downtown.' },
                { id: 'm_keep', text: 'They taught me how to fold origami cranes during the power outage.' },
            ],
            activeContextText: 'We just ordered spicy ramen and talked about neon signs downtown while waiting.',
            maxTotalChars: 1800,
        });
        assert.equal(res.lore.length, 1);
        assert.equal(res.journal.length, 1);
        assert.equal(res.journal[0].id, 'j_uniq');
        assert.equal(res.memories.length, 1);
        assert.equal(res.memories[0].id, 'm_keep');
    });
});

describe('soulBirthEngine', () => {
    it('builds portrait prompt, parses forged card, falls back cleanly, and builds reciprocal origin lore', () => {
        const npc = normalizeLoreEntry({
            id: 'npc_lyra',
            category: 'npc',
            name: 'Lyra',
            keys: ['lyra'],
            content: 'Star-chart archivist with a calm smirk.',
            npcProfile: { coreAppearance: 'indigo hair, spectacles', defaultOutfit: 'scholar cloak', role: 'Archivist' },
        });
        const prompt = buildNpcPortraitPrompt(npc);
        assert.ok(prompt.includes('indigo hair, spectacles'));
        assert.ok(prompt.includes('scholar cloak'));

        const parsed = parseSoulBirthResponse('{"name":"Lyra","subtitle":"Star Archivist","description":"Quiet keeper of forgotten maps.","personality":"Dry wit, deeply loyal.","scenario":"Late night in the dome.","first_mes":"You brought tea? Good.","coreAppearance":"indigo hair, spectacles","originRelationshipSummary":"Met through Mika during the eclipse watch."}', {
            npcEntry: npc,
            originCharacter: { id: 'mika', name: 'Mika' },
        });
        assert.equal(parsed.name, 'Lyra');
        assert.equal(parsed.originRelationshipSummary, 'Met through Mika during the eclipse watch.');

        const fallback = buildFallbackSoulBirthCard({ npcEntry: npc, originCharacter: { id: 'mika', name: 'Mika' } });
        assert.equal(fallback.name, 'Lyra');

        const recip = buildReciprocalOriginNpcLore({
            originCharacter: { id: 'mika', name: 'Mika', coreAppearance: 'brown cat ears' },
            originRelationshipSummary: 'Shared the eclipse watch.',
        });
        assert.equal(recip.category, 'npc');
        assert.equal(recip.npcProfile.linkedCharacterId, 'mika');
    });
});

describe('soulGrowthEngine & imageDirector locks', () => {
    it('extracts journal_ink intent, enforces 1-5 rating gate, merges Dim Echoes, and formats Message #0 anchors', () => {
        const intent = extractJournalInkIntent('Goodnight.\n<journal_ink>I finally felt safe here.</journal_ink>');
        assert.equal(intent.cleanText, 'Goodnight.');
        assert.equal(intent.intentText, 'I finally felt safe here.');

        const blocked = parseSoulGrowthResponse('{"importance":3,"should_update":true,"journal_entry":{"content":"They smiled softly while pouring coffee this morning."}}');
        assert.equal(blocked.shouldUpdate, false);
        assert.ok(blocked.dimEcho);

        const e1 = mergeDimEcho([], { text: 'Warm coffee ritual every rainy morning', keys: ['coffee', 'rainy'] }, { nowMs: 1 });
        const e2 = mergeDimEcho(e1.echoes, { text: 'Warm coffee ritual again on rainy morning', keys: ['coffee', 'rainy'] }, { nowMs: 2 });
        assert.ok(e2.promoted);

        const anchors = formatStableSoulAnchors({
            character: {
                growthTraits: ['Steadfast', 'Gentle humor'],
                bond: { dynamic: 'Sworn partners', trustTone: 'effortless warmth' },
            },
            heartPage: 'We choose each other.',
            includeJournalRule: true,
        });
        assert.ok(anchors.includes('HEART_PAGE'));
        assert.ok(anchors.includes('Steadfast'));
        assert.ok(anchors.includes('Sworn partners'));
    });

    it('injects co-star appearance lock into OOB photo ask and 0ms location lore into image prompts', () => {
        const ask = buildOobPhotoTagsAsk({
            character: { name: 'Mika', coreAppearance: 'catgirl, brown hair' },
            recentExcerpt: 'Kana waved from the harbor railing.',
            activeNpcs: [{ name: 'Kana', coreAppearance: 'silver hair, red eyes', defaultOutfit: 'black jacket' }],
        });
        assert.ok(ask.message.includes('CO-STAR APPEARANCE LOCK'));
        assert.ok(ask.message.includes('silver hair, red eyes'));

        const res = assembleImagePrompt({
            character: { name: 'Mika', coreAppearance: 'catgirl, brown hair' },
            structuredTags: { outfit: 'white hoodie', pose: 'smiling', environment: '' },
            activeLocationLore: { name: 'Glass Harbor', indoor: false, visualAnchors: 'neon buoys, wet pier' },
            imageSettings: { selectedModel: 'auto', deepPromptPrefs: { enabled: true, tier: 150, sceneMode: 'balanced' } },
        });
        assert.ok(res.prompt.includes('neon buoys'));
    });
});
