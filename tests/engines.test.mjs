import test from 'node:test';
import assert from 'node:assert/strict';
import {
    OOB_TRACE_KIND_LABELS,
    PROMPTING_STYLES,
    assembleImagePrompt,
    buildDeepFillTags,
    buildOobPhotoTagsAsk,
    buildOobPhotoTagsPrompt,
    createProseStreamFilter,
    extractPhotoEnvelope,
    parseOobPhotoTagsResponse,
    parseOobSceneBuildResponse,
    resolveSceneUndressState,
    scrubAssistantReply,
} from '../src/core/engines/imageDirector.js';
import { createDefaultSettings } from '../src/core/engines/cartridges.js';
import {
    buildGroupParticipantSystemPrompt,
    buildPooledGroupSystemPrompt,
    calculateGroupTurnCadence,
    parseGroupBatchXml,
    pickNextGroupSpeakers,
    recallGroupMemories,
} from '../src/core/engines/groupChatEngine.js';
import {
    estimatePayloadAudit,
    parseFirstPersonMemoryResponse,
    resolveAnchoredStartIndex,
    shouldCompactThread,
} from '../src/core/engines/compactorEngine.js';
import {
    buildSoulGraph,
    createBlankCharacter,
    deduplicateMemories,
    matchLorebook,
    parseSillyTavernCardBytes,
    recallMemories,
} from '../src/core/engines/soulEngine.js';

test('imageDirector supports all 4 styles and scrubs banned tags', () => {
    const char = { name: 'Lyra', coreAppearance: 'silver hair, amber eyes' };
    const dan = assembleImagePrompt({
        character: char,
        sceneTags: 'smile, drooling, phone, neon alley',
        wearing: 'black jacket',
        location: 'arcade',
        imageSettings: { selectedModel: 'sdxl', promptingStylePrefs: { sdxl: PROMPTING_STYLES.DANBOORU }, bannedTags: ['drooling', 'phone'] },
    });
    assert.ok(dan.prompt.includes('silver hair'));
    assert.ok(!dan.prompt.includes('drooling'));
    assert.ok(!dan.prompt.includes('phone'));

    const hyb = assembleImagePrompt({
        character: char,
        sceneTags: 'She leans against a glowing vending machine at night.',
        imageSettings: { selectedModel: 'pc', promptingStylePrefs: { pc: PROMPTING_STYLES.HYBRID_PERCHANCE } },
    });
    assert.ok(hyb.prompt.startsWith('She leans against'));

    const env = extractPhotoEnvelope('Hold on! <send_image>smiling at the counter</send_image>');
    assert.equal(env.wantsPhoto, true);
    assert.equal(env.hint, 'smiling at the counter');
});

test('groupChatEngine honors @mentions and scales participant detail', () => {
    const participants = [
        { id: 'a', name: 'Nova', description: 'Calm navigator' },
        { id: 'b', name: 'Vex', description: 'Chaotic hacker' },
    ];
    const picked = pickNextGroupSpeakers({ group: { flow: 'dynamic' }, userText: 'Hey @Vex what happened?', participants });
    assert.equal(picked[0].id, 'b');
    const prompt = buildGroupParticipantSystemPrompt({ group: { name: 'Lounge' }, speaker: participants[1], participants });
    assert.ok(prompt.includes('Vex (YOU)'));
});

test('compactorEngine preserves KV-cache anchored chunks', () => {
    const msgs = Array.from({ length: 40 }, (_, i) => ({ role: i % 2 === 0 ? 'user' : 'assistant', content: `Message ${i}` }));
    const a1 = resolveAnchoredStartIndex(msgs, { maxMessages: 30, anchoredWindowEnabled: true, existingAnchor: 0 });
    assert.ok(a1 > 0 && a1 < 30);
    const cmp = shouldCompactThread(msgs, { softFloor: 16, hardCeiling: 36, anchoredStart: 0 });
    assert.equal(cmp.shouldCompact, true);
    const audit = estimatePayloadAudit({ systemPrompt: 'sys', messages: msgs, anchoredStart: a1, hardCeiling: 36 });
    assert.equal(audit.anchoredStart, a1);
    assert.ok(audit.totalTokens > 0);
});

test('soulEngine builds 6-pillar graph with orbiting shards, resonance edges & alternate greetings', () => {
    const c = createBlankCharacter({ name: 'Astra', mood: 'WARM', alternate_greetings: ['Alt hi!'] });
    assert.deepEqual(c.alternate_greetings, ['Alt hi!']);
    const graph = buildSoulGraph({
        character: c,
        memories: [{ id: '1', text: 'Shared ramen in rain', keywords: ['ramen'] }],
        lorebook: [{ id: 'l1', keys: ['ramen'], content: 'Midnight noodle stall' }],
    });
    assert.equal(graph.pillars.length, 6);
    assert.ok(graph.center && graph.center.x === 500 && graph.center.y === 360);
    assert.ok(graph.nodes.length >= 6);
    assert.ok(graph.edges.some((e) => e.kind === 'shard'));
    assert.ok(graph.edges.some((e) => e.kind === 'resonance' && e.keyword === 'ramen'));
    const ded = deduplicateMemories([{ text: 'Hello world!' }, { text: 'hello world' }]);
    assert.equal(ded.removed, 1);
    const hits = matchLorebook([{ keys: ['ramen'], content: 'Noodle stall' }], 'Want some ramen tonight?');
    assert.equal(hits.length, 1);
    const bytes = new TextEncoder().encode(JSON.stringify({
        data: {
            name: 'CardGirl',
            description: 'Test bio',
            alternate_greetings: ['Second hello'],
            character_book: { entries: [{ keys: ['moon'], content: 'Moon lore' }] },
        },
    }));
    const parsed = parseSillyTavernCardBytes(bytes, 'card.json');
    assert.equal(parsed.character.name, 'CardGirl');
    assert.deepEqual(parsed.character.alternate_greetings, ['Second hello']);
    assert.equal(parsed.lorebook.length, 1);
});

test('scrubber salvages <System_Event> image receipts, preserves <3, and filters split stream tags', () => {
    const env = extractPhotoEnvelope('Check this out <3\n<System_Event> Shared an image depicting: catgirl, forest camp, sunlight</System_Event>');
    assert.equal(env.wantsPhoto, true);
    assert.equal(env.salvagedFromHallucination, true);
    assert.ok(env.hint.includes('forest camp'));
    assert.ok(!env.cleanText.includes('System_Event'));
    assert.ok(env.cleanText.includes('<3'));

    // Empty Tag Law still blocks salvage on empty closed <image_prompt></image_prompt>
    const empty = extractPhotoEnvelope('Hi <image_prompt></image_prompt><send_image>false</send_image><System_Event> Shared an image depicting: beach</System_Event>');
    assert.equal(empty.wantsPhoto, false);
    assert.equal(empty.hint, '');
    assert.equal(empty.cleanText, 'Hi');

    const scrubbed = scrubAssistantReply('Hi 2 < 5 <foo>bar</foo> [Memory: loves matcha]\nselfie, cozy_room, warm_lamp');
    assert.ok(scrubbed.clean.includes('2 < 5'));
    assert.ok(!scrubbed.clean.includes('foo'));
    assert.ok(!scrubbed.clean.includes('cozy_room'));
    assert.equal(scrubbed.memory, 'loves matcha');

    const filter = createProseStreamFilter();
    const streamed = [filter.push('Hey <3 '), filter.push('<Sys'), filter.push('tem_Event>secret</Sys'), filter.push('tem_Event>ok'), filter.flush()].join('');
    assert.equal(streamed, 'Hey <3 ok');

    const rawFilter = createProseStreamFilter({ rawStream: true });
    assert.equal(rawFilter.push('<think>x</think><reply>ok</reply>') + rawFilter.flush(), '<reply>ok</reply>');
});

test('recallMemories enforces strict relevance gate, cooldown, and skip-on-filler memory parsing', () => {
    const mems = [
        { id: '1', text: 'Master loves midnight ramen shops.', keywords: ['ramen', 'noodles'], pinned: true },
        { id: '2', text: 'We raced on a sunny park trail.', keywords: ['trail', 'race'] },
    ];
    assert.equal(recallMemories(mems, 'just chatting casually about the archive folder', 3).length, 0);
    assert.equal(recallMemories(mems, 'want some ramen tonight?', 0).length, 0);
    assert.equal(recallMemories(mems, 'want some ramen tonight?', 3).length, 1);
    assert.equal(recallMemories(mems, 'want some ramen tonight?', 3, { excludeTexts: ['Master loves midnight ramen shops.'] }).length, 0);
    assert.equal(recallMemories(mems, 'want ramen noodles tonight?', 3, { excludeTexts: ['Master loves midnight ramen shops.'] }).length, 1);

    assert.deepEqual(parseFirstPersonMemoryResponse('{"skip": true}'), { skipped: true });
    assert.deepEqual(parseFirstPersonMemoryResponse('{"memory": "NONE"}'), { skipped: true });
});

test('pooled group engine builds XML prompts, parses progressive replies, paces overlap & filters recall', () => {
    const participants = [
        { id: 'mika', name: 'Mika', tags: ['playful'], personality: 'Chaotic catgirl' },
        { id: 'hana', name: 'Hana', tags: ['dandere', 'shy'], personality: 'Quiet baker' },
    ];
    const { systemPrompt } = buildPooledGroupSystemPrompt({ group: { name: 'Lounge' }, participants, styleMode: 'dynamic_rp' });
    assert.match(systemPrompt, /BANTER_CHAIN/);
    assert.match(systemPrompt, /NO <System_Event>/);

    const parsed = parseGroupBatchXml(
        '<reply><speaker>Mika</speaker><message>*waves* Matcha time!</message><send_image>false</send_image></reply><reply><speaker>Hana</speaker><message>[Replying to Mika: "Matcha time!"] *blushes* Coming!</message><send_image>false</send_image></reply>',
        { styleMode: 'dynamic_rp', participants },
    );
    assert.equal(parsed.length, 2);
    assert.deepEqual(parsed[1].replyTo, { target: 'Mika', quote: 'Matcha time!' });

    const now = 1_800_000_000_000;
    const timed = calculateGroupTurnCadence(parsed, participants, { isUserInteraction: true, flowMult: 1.5, cumulativeTime: now, nowMs: now, randomFn: () => 0.1 });
    assert.ok(timed[1].startTypingTime < timed[0].sendTime);
    assert.ok(timed[1].sendTime >= timed[0].sendTime);

    const memMap = { mika: [{ id: '1', text: 'Master loves midnight ramen.', keywords: ['ramen'] }] };
    assert.equal(recallGroupMemories({ participants, recentTexts: ['nothing relevant'], memoriesByChar: memMap }).recalledList.length, 0);
    assert.equal(recallGroupMemories({ participants, recentTexts: ['want ramen?'], memoriesByChar: memMap }).recalledList.length, 1);
});

test('memory boundary trimming and active-context recall suppression match Den v0.40.4', () => {
    const longMem = 'Master teased me about our forest camp hike and we laughed while roasting marshmallows beside the campfire. My tail curled as the stars came out over the pines and we promised to return next autumn for stargazing and hot cocoa together. Even when the breeze turned chilly I stayed warm beside him watching the glowing embers fade into night.';
    assert.ok(longMem.length > 340);
    const parsed = parseFirstPersonMemoryResponse(JSON.stringify({ text: longMem, keywords: ['campfire', 'stars'] }));
    assert.equal(parsed.text, longMem);

    const huge = `${'word '.repeat(220)}end.`;
    const parsedHuge = parseFirstPersonMemoryResponse(JSON.stringify({ text: huge, keywords: ['word'] }));
    assert.ok(parsedHuge.text.length <= 801);
    assert.ok(parsedHuge.text.endsWith('…') || parsedHuge.text.endsWith('.'));

    const mems = [
        { id: '1', text: longMem, keywords: ['campfire', 'stars'], timestamp: 2_000_000 },
        { id: '2', text: 'We played arcade basketball in Shinjuku last winter.', keywords: ['arcade', 'basketball'], timestamp: 500_000 },
    ];
    // Suppressed by activeWindowStartTs
    assert.equal(recallMemories(mems, 'campfire stars', 3, { activeWindowStartTs: 1_500_000 }).length, 0);
    // Suppressed by contextMemories (even with strong multi-keyword hit)
    assert.equal(recallMemories(mems, 'campfire stars', 3, { contextMemories: [`( Mika )\n»${longMem}«`] }).length, 0);
    // Suppressed by activeContextText overlap >= 60%
    assert.equal(recallMemories(mems, 'campfire stars', 3, { activeContextText: longMem }).length, 0);
    // Older unrelated-to-window memory still recalls
    const hit = recallMemories(mems, 'remember arcade basketball?', 3, {
        activeWindowStartTs: 1_500_000,
        contextMemories: [longMem],
    });
    assert.equal(hit.length, 1);
    assert.equal(hit[0].id, '2');
});

test('imageDirector enforces nude undress override and anatomy modulation across DANBOORU/FLUX/HYBRID', () => {
    const char = { name: 'Mika', coreAppearance: '1girl, catgirl, silver bell collar' };
    assert.equal(resolveSceneUndressState({ recentText: 'I strip completely nude', explicitMode: 2 }).isNude, true);
    assert.equal(resolveSceneUndressState({ recentText: 'I strip completely nude', explicitMode: 0 }).isNude, false);

    const dirPrompt = buildOobPhotoTagsPrompt({
        character: char,
        recentMessages: [{ role: 'assistant', content: 'I strip completely nude in the forest camp.' }],
        wearing: 'black cropped tee, black shorts',
        explicitMode: 2,
        dynamicExplicit: true,
        style: PROMPTING_STYLES.FLUX,
    });
    assert.match(dirPrompt, /COMPLETELY NUDE/);
    assert.ok(!dirPrompt.includes('black cropped tee'));

    for (const style of [PROMPTING_STYLES.DANBOORU, PROMPTING_STYLES.FLUX, PROMPTING_STYLES.HYBRID_PERCHANCE]) {
        const res = assembleImagePrompt({
            character: char,
            sceneTags: 'smiling in a black cropped tee and black shorts at forest camp',
            wearing: 'black cropped tee, black shorts',
            recentText: 'completely nude in the forest camp',
            explicitMode: 2,
            dynamicExplicit: true,
            imageSettings: { promptingStylePrefs: { auto: style } },
        });
        assert.equal(res.undressState, 'nude');
        assert.ok(!/black cropped tee|black shorts/i.test(res.prompt), `${style} leaked outerwear: ${res.prompt}`);
        assert.ok(!/wearing nude/i.test(res.prompt), `${style} emitted 'wearing nude'`);
        assert.match(res.prompt, /\bnude\b/i);
        assert.match(res.danbooruPrompt, /\bnipples\b/i);
        assert.match(res.danbooruPrompt, /\bpussy\b/i);
    }

    // Default toggle is ON, disabling suppresses anatomy tags while keeping nude
    assert.equal(createDefaultSettings().enableExplicitAnatomy, true);
    const noAnat = assembleImagePrompt({
        character: char,
        sceneTags: 'smiling, lying, forest camp, sunlight',
        recentText: 'completely nude',
        explicitMode: 2,
        enableExplicitAnatomy: false,
    });
    assert.match(noAnat.danbooruPrompt, /\bnude\b/i);
    assert.ok(!/\bnipples\b|\bpussy\b/i.test(noAnat.danbooruPrompt));

    // Anatomy is interwoven after pose and BEFORE environment/lighting (never dumped at the tail!)
    const woven = assembleImagePrompt({
        character: char,
        sceneTags: 'smiling, lying, forest camp, sunlight',
        recentText: 'completely nude',
        explicitMode: 2,
        enableExplicitAnatomy: true,
    });
    const tokens = woven.danbooruPrompt.split(', ');
    assert.ok(tokens.indexOf('nipples') > tokens.indexOf('lying'));
    assert.ok(tokens.indexOf('nipples') < tokens.indexOf('forest camp'));
    assert.ok(tokens.indexOf('pussy') < tokens.indexOf('sunlight'));

    // OOB_TRACE_KIND_LABELS supports both snake_case and camelCase Den trace kinds
    assert.equal(OOB_TRACE_KIND_LABELS.sceneBuild, 'SET DRESSER');
    assert.equal(OOB_TRACE_KIND_LABELS.photoTags, 'PHOTO TAG PASS');
    assert.equal(OOB_TRACE_KIND_LABELS.locationReconcile, 'GEOFENCE JUDGE');
    assert.equal(OOB_TRACE_KIND_LABELS.memoryExtract, 'MEMORY EXTRACT');
});

test('GachaSwipe parity: structured photoTags validator, exclusive Deep Fill, Indoor Time Law, wardrobe override & full Hybrid Perchance', () => {
    // Reject skew-only numeric hijack and junk 1-char strings
    assert.equal(parseOobPhotoTagsResponse('{"outfit":1,"pose":1,"env":1,"deep":1}'), null);
    assert.equal(parseOobPhotoTagsResponse('{"outfit":"1","pose":"1","env":"1"}'), null);
    assert.equal(parseOobPhotoTagsResponse('{"flux_prompt":"short"}'), null);

    const parsed = parseOobPhotoTagsResponse(JSON.stringify({
        outfit: 'soaked purple top, black shorts',
        pose_and_expression: 'kneeling in grass, smirk, brown eyes',
        environment: 'forest clearing, campsite',
        deep: { camera: 'three-quarter view', lighting: 'dappled sunlight', ambience: 'misty', mood: 'warm colors' },
        skew: { outfit: 1.1, pose: 1.6, env: 1.0, deep: 1.0 },
        presence: 'together',
        flux_prompt: 'A vivid anime illustration of a catgirl kneeling in damp grass at a forest campsite.',
    }));
    assert.ok(parsed);
    assert.equal(parsed.outfit, 'soaked purple top, black shorts');
    assert.ok(!parsed.pose.includes('brown eyes'));
    assert.equal(parsed.presence, 'together');

    // Exclusive groups prevent stacked contradictory weather, palette, and camera tags
    const weatherSet = new Set(['rain', 'snowing', 'cherry blossoms', 'falling leaves', 'fireflies', 'steam']);
    const paletteSet = new Set(['warm colors', 'muted colors', 'cool colors', 'vivid colors', 'pastel colors', 'dark colors', 'contrasting colors']);
    const cameraSet = new Set(['wide shot', 'close-up', 'front view', 'three-quarter view', 'over-the-shoulder shot', 'from above', 'from below', 'dutch angle', 'dynamic angle', 'foreshortening', 'portrait', 'upper body focus', 'cowboy shot', 'selfie', 'cinematic composition', 'looking back']);
    for (const seed of ['mika', 'luna', 'forest camp', 'rooftop rain']) {
        const fills = buildDeepFillTags(
            { tier: 512, deep: 12, deepRemaining: 12, sceneMode: 'smart' },
            ['1girl', 'catgirl', 'hoodie', 'forest', 'campsite'],
            seed,
        );
        assert.ok(fills.filter((t) => weatherSet.has(t)).length <= 1, `weather stack: ${fills.join(', ')}`);
        assert.ok(fills.filter((t) => paletteSet.has(t)).length <= 1, `palette stack: ${fills.join(', ')}`);
        assert.ok(fills.filter((t) => cameraSet.has(t)).length <= 1, `camera stack: ${fills.join(', ')}`);
    }

    // Set Dresser enforces Indoor Time Law (no outdoor time/weather indoors)
    const indoorScene = parseOobSceneBuildResponse(JSON.stringify({
        venue: 'cozy bedroom',
        props: 'bed, desk lamp',
        time_of_day: 'night sky',
        weather: 'rain, snowing',
        lighting: 'warm lamp lighting',
        atmosphere: 'cozy',
        palette: 'warm colors',
    }));
    assert.ok(indoorScene);
    assert.deepEqual(indoorScene.time, []);
    assert.deepEqual(indoorScene.weather, []);

    // Structured photoTags overrides M.E.O.W. default wearing and HYBRID_PERCHANCE anchors FULL tags
    const char = { name: 'Mika', coreAppearance: '1girl, catgirl, silver bell collar' };
    const ask = buildOobPhotoTagsAsk({
        character: char,
        recentMessages: [{ role: 'assistant', content: 'I kneel in the wet grass beside the campfire.' }],
        wearing: 'oversized white hoodie, black shorts',
        location: 'Forest Camp',
        budgets: { tier: 512, outfit: 6, pose: 10, env: 10, deep: 12 },
        wantDeep: true,
        wantSkew: true,
        wantFlux: true,
    });
    assert.ok(ask.jsonSchema?.properties?.outfit);
    assert.ok(ask.jsonSchema?.properties?.pose_and_expression);
    assert.ok(ask.jsonSchema?.properties?.deep);
    assert.ok(ask.jsonSchema?.properties?.flux_prompt);

    const hybrid = assembleImagePrompt({
        character: char,
        structuredTags: { outfit: 'soaked purple top', pose: 'kneeling, smirk', environment: 'forest clearing' },
        deepTags: { camera: 'three-quarter view', lighting: 'dappled sunlight' },
        wearing: 'oversized white hoodie, black shorts',
        location: 'Forest Camp',
        fluxProse: 'A vivid anime illustration of a catgirl kneeling in damp grass beside a glowing forest campsite.',
        imageSettings: {
            selectedModel: 'perchance-cloud',
            promptingStylePrefs: { 'perchance-cloud': PROMPTING_STYLES.HYBRID_PERCHANCE },
            deepPromptPrefs: { 'perchance-cloud': { enabled: true, budget: 512, style: 'dynamic', sceneMode: 'smart' } },
        },
    });
    assert.ok(!hybrid.prompt.includes('oversized white hoodie'), 'authored outfit must override M.E.O.W. default');
    assert.ok(hybrid.prompt.includes('soaked purple top'));
    assert.ok(hybrid.prompt.includes('\n\n'));
    const anchorHalf = hybrid.prompt.split('\n\n')[1];
    assert.ok(anchorHalf.includes('kneeling'), 'HYBRID_PERCHANCE anchors must include pose/action');
    assert.ok(anchorHalf.includes('forest clearing'), 'HYBRID_PERCHANCE anchors must include environment');
});
