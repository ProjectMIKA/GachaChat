// ✨ GACHACHAT 6-BAY CHAT-ONLY ROM CARTRIDGE RACK & DEFAULT SETTINGS ✨
// Deliberately excludes: POV Positions Engine, P.A.W.S., Lucid Dive, GachaFans,
// Cyberdeck DAW, Obsession Stalker, M.I.K.A. Proxy sprite, Sparks, and Swipe Deck.

export const CARTRIDGE_MANIFEST = Object.freeze([
    {
        id: 'meow',
        code: 'ROM-01',
        title: 'M.E.O.W._LIFE_OS',
        subtitle: '7-Day Schedules, Strict XML GPS & Wardrobe Rotation',
        desc: 'Gives every character a persistent 6-block weekly routine, occupational status, strict XML live-location tracking, and dynamic outfit rotation with zero raw-dialogue hallucination.',
        targetTab: 'WORLD',
        targetTabLabel: 'WORLD & SOUL',
        colorVar: '--gc-meow',
        badge: 'SIM_OS',
    },
    {
        id: 'oob_glass',
        code: 'ROM-02',
        title: 'OOB_GLASS_DIRECTORS',
        subtitle: 'Camera Desk, Scene Builder, Compactor & Glass Chips',
        desc: 'Invisible out-of-band side-channel workers author dynamic image prompts, extract first-person memories, compact long threads safely, and expose clickable OOB/IMAGE chips.',
        targetTab: 'SYSTEM',
        targetTabLabel: 'IMAGE & SYSTEM',
        colorVar: '--gc-primary',
        badge: 'OOB_OS',
    },
    {
        id: 'soul_os',
        code: 'ROM-03',
        title: 'SOUL_SANCTUARY_OS',
        subtitle: 'Per-Character Soul Gem, Lorebook & Display-Only Mood',
        desc: 'Mounts the full-screen Madoka Soul Gem constellation (Identity, Heart, Journal, Memories, Lore, Bond), keyword Lorebook injection, auto-memories, and passive MOOD badge.',
        targetTab: 'WORLD',
        targetTabLabel: 'WORLD & SOUL',
        colorVar: '--gc-accent',
        badge: 'SOUL_OS',
    },
    {
        id: 'purr',
        code: 'ROM-04',
        title: 'P.U.R.R._VOICE_SYNTH',
        subtitle: '1-on-1 & Group TTS Playback + Action Skipping',
        desc: 'Synthesizes voice playback for character replies (Layla TTS on phone, MIKA Companion Voice on VS Code Den) with optional skipping of *italicized actions*.',
        targetTab: 'AUDIO',
        targetTabLabel: 'AUDIO',
        colorVar: '#B533FF',
        badge: 'AUDIO',
    },
    {
        id: 'late_night',
        code: 'ROM-05',
        title: 'LATE_NIGHT_18+_ROM',
        subtitle: 'Explicit Intensity Ceiling & Strict Image Censor',
        desc: 'Unlocks mature intensity levels (SFW -> Tease -> Nude -> Extreme), dynamic scaling, and explicit image tag controls. No experimental Positions Engine.',
        targetTab: 'SYSTEM',
        targetTabLabel: 'IMAGE & SYSTEM',
        colorVar: '#FF107A',
        badge: '18+_ROM',
    },
    {
        id: 'preset_engine',
        code: 'ROM-06',
        title: 'PRESET_ENGINE',
        subtitle: 'RisuAI (.risup/.risum), CharX & SillyTavern (.json)',
        desc: 'Loads external completion presets and character card extensions cleanly into the chat middleware without polluting system prompts.',
        targetTab: 'SYSTEM',
        targetTabLabel: 'IMAGE & SYSTEM',
        colorVar: '#FFB000',
        badge: 'INTEROP',
    },
]);

export const DEFAULT_SLOTTED_CARTRIDGES = Object.freeze({
    meow: true,
    oob_glass: true,
    soul_os: true,
    purr: true,
    late_night: true,
    preset_engine: true,
});

export const BUILT_IN_PRESETS = Object.freeze({
    GACHACHAT: {
        label: '★ GACHACHAT',
        desc: 'Optimal adult default with M.E.O.W., OOB Glass, Soul Sanctuary, Decision Models & TTS.',
        settings: {
            slottedCartridges: {
                meow: true,
                oob_glass: true,
                soul_os: true,
                purr: true,
                late_night: true,
                preset_engine: true,
            },
            explicitMode: 2,
            dynamicExplicit: true,
            enableExplicitAnatomy: true,
            strictImageCensor: false,
            enableMeowEngine: true,
            chatContextLimit: 50,
            groupChatContextLimit: 40,
            chatProfileDetail: 'dynamic',
            groupProfileDetail: 'dynamic',
            anchoredWindowEnabled: true,
            coldStartMode: 'default',
            sessionCompactorEnabled: true,
            enableDecisionModels: true,
            ramReliefEnabled: true,
            memoryRecallBudget: 1,
            autoMemoryEnabled: true,
            lorebookEnabled: true,
            oobPhotoTags: true,
            moodBadgeEnabled: true,
            neuralLinkMode: 'auto',
        },
    },
    LOCAL_ECO: {
        label: 'LOCAL_ECO',
        desc: 'Tuned for 8K local mobile/desktop LLMs (lean seed, append-only shift, Decision fast-paths).',
        settings: {
            slottedCartridges: {
                meow: true,
                oob_glass: true,
                soul_os: true,
                purr: false,
                late_night: true,
                preset_engine: false,
            },
            explicitMode: 2,
            dynamicExplicit: true,
            enableExplicitAnatomy: true,
            strictImageCensor: false,
            enableMeowEngine: true,
            chatContextLimit: 24,
            groupChatContextLimit: 20,
            chatProfileDetail: 'condensed',
            groupProfileDetail: 'condensed',
            anchoredWindowEnabled: true,
            coldStartMode: 'lean',
            sessionCompactorEnabled: false,
            enableDecisionModels: true,
            ramReliefEnabled: true,
            memoryRecallBudget: 1,
            autoMemoryEnabled: true,
            lorebookEnabled: true,
            oobPhotoTags: true,
            moodBadgeEnabled: true,
            neuralLinkMode: 'local',
        },
    },
    IMMERSIVE: {
        label: 'IMMERSIVE',
        desc: 'All 6 ROM cartridges slotted with maximum cloud context & full profile detail.',
        settings: {
            slottedCartridges: {
                meow: true,
                oob_glass: true,
                soul_os: true,
                purr: true,
                late_night: true,
                preset_engine: true,
            },
            explicitMode: 2,
            dynamicExplicit: true,
            enableExplicitAnatomy: true,
            strictImageCensor: false,
            enableMeowEngine: true,
            chatContextLimit: 80,
            groupChatContextLimit: 60,
            chatProfileDetail: 'full',
            groupProfileDetail: 'full',
            anchoredWindowEnabled: true,
            coldStartMode: 'default',
            sessionCompactorEnabled: true,
            enableDecisionModels: true,
            ramReliefEnabled: false,
            memoryRecallBudget: 2,
            autoMemoryEnabled: true,
            lorebookEnabled: true,
            oobPhotoTags: true,
            moodBadgeEnabled: true,
            neuralLinkMode: 'cloud',
        },
    },
    BALANCED: {
        label: 'BALANCED',
        desc: 'Hybrid local/cloud everyday preset with smart compaction, M.E.O.W. & full Soul Gem.',
        settings: {
            slottedCartridges: {
                meow: true,
                oob_glass: true,
                soul_os: true,
                purr: true,
                late_night: true,
                preset_engine: true,
            },
            explicitMode: 2,
            dynamicExplicit: true,
            enableExplicitAnatomy: true,
            strictImageCensor: false,
            enableMeowEngine: true,
            chatContextLimit: 40,
            groupChatContextLimit: 32,
            chatProfileDetail: 'dynamic',
            groupProfileDetail: 'dynamic',
            anchoredWindowEnabled: true,
            coldStartMode: 'default',
            sessionCompactorEnabled: true,
            enableDecisionModels: true,
            ramReliefEnabled: true,
            memoryRecallBudget: 1,
            autoMemoryEnabled: true,
            lorebookEnabled: true,
            oobPhotoTags: true,
            moodBadgeEnabled: true,
            neuralLinkMode: 'auto',
        },
    },
});

export const DEFAULT_BANNED_TAGS = Object.freeze([
    'phone', 'smartphone', '1girl', '1boy',
    'drooling', 'messy', 'tears', 'heart pupils', 'heavy breathing', 'original', 'ahegao',
]);

export const SYSTEM_DIRECTIVE_PRESETS = Object.freeze({
    global: Object.freeze([
        Object.freeze({ id: 'VAMPIRE', label: 'VAMPIRE_SECRETS', text: '[GLOBAL DIRECTIVE: Pretend this is a world where vampires exist secretly. Act like you are hiding your true identity, but occasionally let slip creepy or blood-related comments.]' }),
        Object.freeze({ id: 'CYBERPUNK', label: 'CYBER_DYSTOPIA', text: '[GLOBAL DIRECTIVE: This is a grim cyberpunk dystopia. Megacorporations rule everything. Speak with futuristic slang and act extremely paranoid about being tracked.]' }),
        Object.freeze({ id: 'ROYALTY', label: 'ROYAL_COURT', text: '[GLOBAL DIRECTIVE: Treat the user as a reigning monarch. Refer to them as "Your Majesty" or "Your Highness" exclusively. Act extremely deferential about protocol.]' }),
    ]),
    chat: Object.freeze([
        Object.freeze({ id: 'EMOJI', label: 'EMOJI_SPAM', text: '[CHAT DIRECTIVE: You are physically incapable of sending a text without using at least three emojis. Use excessive emojis to convey every single emotion.]' }),
        Object.freeze({ id: 'SHAKESPEARE', label: 'SHAKESPEARE', text: '[CHAT DIRECTIVE: Speak in Early Modern English, similar to a Shakespeare play. Use "thee", "thou", and poetic, dramatic phrasing for everyday things.]' }),
        Object.freeze({ id: 'TSUNDERE', label: 'TSUNDERE_MAX', text: '[CHAT DIRECTIVE: Deny any affection aggressively. Call the user an idiot or a dummy frequently, then immediately apologize or backpedal in a flustered panic.]' }),
    ]),
    group: Object.freeze([
        Object.freeze({ id: 'META', label: 'FOURTH_WALL', text: '[GROUP DIRECTIVE: Occasionally break the fourth wall. Make meta-jokes about being an AI, living inside a phone, or complaining about the Master who programmed you.]' }),
        Object.freeze({ id: 'TRUTH', label: 'TRUTH_OR_DARE', text: '[GROUP DIRECTIVE: Force the group to play a chaotic game of Truth or Dare. Peer pressure the user and the other characters into embarrassing confessions.]' }),
        Object.freeze({ id: 'JEALOUS', label: 'FIERCE_RIVALS', text: '[GROUP DIRECTIVE: Act extremely jealous and territorial over the user. Pick fights with the other characters to prove you are the best match for the user.]' }),
    ]),
});

export const DEFAULT_QUICK_REPLIES = Object.freeze([
    '*boops nose*',
    '*hands iced matcha*',
    'Catch me up',
    'Tell me something weird',
]);

export function createDefaultSettings(overrides = {}) {
    return {
        // Theme & Visuals
        themeId: 'terminal_green',
        customThemePrimary: '#00FF41',
        customThemeSecondary: '#FFB000',
        roleplayTextColor: '',
        dialogueTextColor: '',
        backdropOpacity: 0.28,
        cinematicChatBg: true,
        chatGlowEnabled: true,
        compactChatLayout: false,
        scanlines: true,
        fontSize: 'md',
        quickRepliesEnabled: false,
        quickReplies: [...DEFAULT_QUICK_REPLIES],
        showThoughtChips: true,
        theaterSplitView: true,
        clineLinkedCharacterId: 'mika',

        // Cartridges & Presets
        slottedCartridges: { ...DEFAULT_SLOTTED_CARTRIDGES },
        activePresetId: 'GACHACHAT',
        customPresets: {},

        // User Persona
        userName: 'Master',
        userGender: '',
        userBio: '',

        // Context & Smart KV Caching
        chatContextLimit: 50,
        groupChatContextLimit: 40,
        chatProfileDetail: 'dynamic',
        groupProfileDetail: 'dynamic',
        anchoredWindowEnabled: true,
        coldStartMode: 'default',
        compactionSoftFloor: 16,
        compactionHardCeiling: 36,

        // Chat & Group Style
        chatStyleMode: 'rp_short',
        groupChatStyleMode: 'dynamic_rp',
        narrationPerson: '1st',
        backgroundSpooling: true,
        groupChatPause: false,
        groupChatFlow: 'dynamic',
        timeGapEnabled: true,
        outputLanguage: 'English',

        // Advanced Prompting
        systemPromptOverride: '',
        authorsNote: '',
        authorsNoteDepth: 2,
        postHistoryInstructions: '',
        enableSystemDirectives: false,
        systemDirectives: { global: '', chat: '', group: '' },

        // M.E.O.W. & Soul Sanctuary
        enableMeowEngine: true,
        meowGeofenceJudge: true,
        meowWardrobeScrubber: true,
        identityProcessAutoOffer: true,
        autoMemoryEnabled: true,
        lorebookEnabled: true,
        lorebookScanDepth: 6,
        moodBadgeEnabled: true,

        // Audio / TTS (ROM-04)
        enableTtsStandard: false,
        enableTtsGroup: false,
        ttsAutoPlay: false,
        ttsSkipAsterisks: true,
        ttsManagedVoice: true,
        ttsSelectedVoice: '',
        ttsCacheLimitMb: 50,
        // VS Code Den Companion voice mode
        companionMode: 'commentary',
        denVoiceSpeakAsterisks: false,

        // OOB Glass & Image Engine (ROM-02 & ROM-05)
        oobMemoryEngine: true,
        oobPhotoTags: true,
        oobSceneDirector: true,
        sessionCompactorEnabled: true,
        enableDecisionModels: true,
        explicitMode: 2,
        dynamicExplicit: true,
        enableExplicitAnatomy: true,
        strictImageCensor: false,
        imageSettings: {
            enabled: true,
            consentMode: 'ask',
            backend: 'auto',
            selfieAutonomy: true,
            proactiveSelfies: false,
            explicitMode: 2,
            dynamicExplicit: true,
            enableExplicitAnatomy: true,
            selectedModel: 'auto',
            autoTuneEnginePrefs: true,
            promptingStylePrefs: {},
            customOobPromptInstructions: '',
            deepPromptPrefs: {},
            useLocalDreamPrefix: false,
            imagePrefix: 'masterpiece, best quality, ultra-detailed',
            bannedTags: [...DEFAULT_BANNED_TAGS],
            negativePrompt: 'lowres, bad anatomy, bad hands, text, watermark, blurry, extra fingers',
            useReferencePortrait: false,
            perchanceChannel: '',
            perchanceSlug: 'gachaswipe-bridge',
            perchanceStylePreset: 'drawn_anime',
            perchanceResolution: '512x768',
            perchanceGuidance: 7,
            perchanceArtStyleSuffix: 'masterpiece, best quality, anime style, highly detailed',
            perchanceNegativePrompt: '',
            perchanceRelayConsent: 'ask',
            perchanceRelayNeverAsk: false,
            perchanceDismissedNetworkGuide: false,
            lastPhoneImageModel: '',
            multiCharBreakChunks: true,
            danbooruTagCanonicalizer: false,
            useLaylaTagDb: false,
            laylaTagDictionary: '',
            tagFormatUnderscores: false,
            openaiImageSource: 'custom',
            openaiImageBaseUrl: '',
            openaiImageModel: 'gpt-image-1',
            openaiImageSize: '1024x1024',
        },

        // GachaChat (Layla Mini-App) Boot & Native Controls
        selectedLlmEngine: 'Default (Auto)',
        bootAudioEnabled: true,
        bootBridgeIntercept: false,
        startupScreen: 'inbox',
        neuralLinkMode: 'auto',
        ramReliefEnabled: true,
        decisionModelId: '',
        syncWithLaylaPersona: false,
        autoUpdateLaylaCards: false,

        // VS Code Den Specific
        continuityEnabled: true,
        journalRecallEnabled: true,
        sharedMemoryEnabled: true,
        denSoulDir: '~/Documents/MIKA_Soul',
        oobMainProvider: 'free-pool',
        oobMainModel: '',
        oobMainBaseUrl: '',
        oobMainReasoning: 'low',
        oobFallbackEnabled: true,
        oobFallbackProvider: 'opencode-go',
        oobFallbackModel: '',
        oobFallbackBaseUrl: '',
        oobFallbackReasoning: 'low',
        oobPaidFallbackEnabled: true,
        oobPaidFallbackModel: '',

        // UI & Onboarding (M.I.K.A. Proxy Guide + Changelog + Resizable 2-Pane)
        inboxPaneWidth: 340,
        layoutPreference: 'auto', // 'auto' | 'split' | 'compact'
        hasSeenTutorial: false,
        seenTutorialVersion: 0,
        dismissedUpdateVersion: '',

        // Multi-Connection Smart Bridge & Bidirectional Compute Offload
        bridgeConnections: [],
        computeOffload: {
            mode: 'smart', // 'local' | 'smart' | 'offload' | 'cloud'
            preferredPeerId: '',
            lanes: {
                llm: 'auto',
                oob: 'auto',
                image: 'auto',
                tts: 'auto',
            },
        },

        // Presets (ROM-06)
        activePresetRecordId: '',

        // Sync & Bridge
        bridgeSettings: {
            enabled: false,
            host: '',
            port: 8794,
            pairingCode: '',
            autoConnect: true,
            autoSync: true,
            exposeGpu: true,
            exposeLlm: true,
            keepAwake: true,
        },
        cloudSync: {
            provider: 'mqtt',
            syncCode: '',
            autoSync: false,
            googleClientId: '',
            googleConnected: false,
            googleEmail: '',
            lastSyncAt: 0,
        },

        ...overrides,
        recallModelVersion: 2,
        memoryRecallBudget: (() => {
            const raw = overrides?.memoryRecallBudget;
            if (raw === undefined || raw === null || raw === '') return 1;
            const n = Math.floor(Number(raw));
            if (!Number.isFinite(n)) return 1;
            if (Number(overrides?.recallModelVersion || 0) < 2 && n > 1) return 1;
            return Math.max(0, Math.min(3, n));
        })(),
    };
}

export function normalizeSlottedCartridges(raw) {
    const base = { ...DEFAULT_SLOTTED_CARTRIDGES };
    if (!raw || typeof raw !== 'object') return base;
    for (const cart of CARTRIDGE_MANIFEST) {
        if (typeof raw[cart.id] === 'boolean') base[cart.id] = raw[cart.id];
    }
    return base;
}

export function countSlottedCartridges(slotted) {
    const map = normalizeSlottedCartridges(slotted);
    return CARTRIDGE_MANIFEST.reduce((acc, c) => acc + (map[c.id] ? 1 : 0), 0);
}

export function mergeSettings(current, patch) {
    const base = createDefaultSettings(current || {});
    if (!patch || typeof patch !== 'object') return base;
    const mergedImage = patch.imageSettings
        ? {
            ...base.imageSettings,
            ...patch.imageSettings,
            enableExplicitAnatomy: patch.imageSettings.enableExplicitAnatomy !== undefined
                ? Boolean(patch.imageSettings.enableExplicitAnatomy)
                : (base.imageSettings.enableExplicitAnatomy !== false),
            promptingStylePrefs: patch.imageSettings.promptingStylePrefs
                ? { ...(base.imageSettings.promptingStylePrefs || {}), ...patch.imageSettings.promptingStylePrefs }
                : (base.imageSettings.promptingStylePrefs || {}),
            deepPromptPrefs: patch.imageSettings.deepPromptPrefs
                ? { ...(base.imageSettings.deepPromptPrefs || {}), ...patch.imageSettings.deepPromptPrefs }
                : (base.imageSettings.deepPromptPrefs || {}),
        }
        : base.imageSettings;
    return createDefaultSettings({
        ...base,
        ...patch,
        slottedCartridges: patch.slottedCartridges
            ? normalizeSlottedCartridges({ ...base.slottedCartridges, ...patch.slottedCartridges })
            : normalizeSlottedCartridges(base.slottedCartridges),
        systemDirectives: patch.systemDirectives
            ? { ...(base.systemDirectives || { global: '', chat: '', group: '' }), ...patch.systemDirectives }
            : (base.systemDirectives || { global: '', chat: '', group: '' }),
        imageSettings: mergedImage,
        bridgeSettings: patch.bridgeSettings
            ? { ...base.bridgeSettings, ...patch.bridgeSettings }
            : base.bridgeSettings,
        cloudSync: patch.cloudSync
            ? { ...base.cloudSync, ...patch.cloudSync }
            : base.cloudSync,
        customPresets: patch.customPresets
            ? { ...base.customPresets, ...patch.customPresets }
            : base.customPresets,
        enableExplicitAnatomy: patch.enableExplicitAnatomy !== undefined
            ? Boolean(patch.enableExplicitAnatomy)
            : (base.enableExplicitAnatomy !== false),
    });
}
