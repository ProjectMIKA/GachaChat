// ✨ GACHACHAT 2.4s BOOT SEQUENCE + OPTIONAL POST-BOOT DEN BRIDGE HIJACK GATE ✨
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createBootAudioPlayer } from '../engines/bootAudio.js';
import { BridgeBoltIcon, SoulGemIcon } from './Icons.jsx';

const BOOT_LINES = [
    '> MOUNTING NEURAL_CORE...',
    '> SCANNING 6-BAY ROM BUS...',
    '> LINK ESTABLISHED // READY',
];

export default function BootSequence({
    audioEnabled = true,
    bridgeIntercept = false,
    onContinueChat,
    onLaunchBridge,
}) {
    const [step, setStep] = useState(0);
    const [showGate, setShowGate] = useState(false);
    const bridgeInterceptRef = useRef(bridgeIntercept);
    const onContinueRef = useRef(onContinueChat);
    bridgeInterceptRef.current = bridgeIntercept;
    onContinueRef.current = onContinueChat;

    const audio = useMemo(() => createBootAudioPlayer({ enabled: audioEnabled }), [audioEnabled]);

    useEffect(() => {
        audio.playBootSequence();
        const t1 = setTimeout(() => setStep(1), 620);
        const t2 = setTimeout(() => setStep(2), 980);
        const t3 = setTimeout(() => setStep(3), 1340);
        const tEnd = setTimeout(() => {
            if (bridgeInterceptRef.current) setShowGate(true);
            else onContinueRef.current?.();
        }, 2350);
        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            clearTimeout(t3);
            clearTimeout(tEnd);
            audio.dispose();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSkip = () => {
        if (showGate) return;
        if (bridgeIntercept) setShowGate(true);
        else onContinueChat?.();
    };

    if (showGate) {
        return (
            <div className="gc-boot-screen">
                <div className="gc-card" style={{ width: 'min(360px, 92vw)', textAlign: 'center', padding: 22, borderColor: 'var(--gc-primary)', boxShadow: '0 0 36px rgba(var(--gc-primary-rgb), 0.28)' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
                        <SoulGemIcon size={44} color="var(--gc-primary)" accent="var(--gc-secondary)" />
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: '0.14em', color: 'var(--gc-primary)', marginBottom: 6 }}>
                        &gt; BOOT_MODE_SELECT
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--gc-text-dim)', marginBottom: 18, lineHeight: 1.45 }}>
                        Bridge Intercept is armed. Choose how to route this session:
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <button
                            type="button"
                            className="gc-btn"
                            style={{ padding: '12px 14px', fontSize: 12 }}
                            onClick={() => { audio.playClick(); onContinueChat?.(); }}
                        >
                            &gt; CONTINUE_TO_GACHACHAT
                        </button>
                        <button
                            type="button"
                            className="gc-btn gc-btn-secondary"
                            style={{ padding: '12px 14px', fontSize: 12 }}
                            onClick={() => { audio.playClick(); onLaunchBridge?.(); }}
                        >
                            <BridgeBoltIcon size={14} /> LAUNCH_DEN_BRIDGE
                        </button>
                    </div>
                    <div style={{ fontSize: 9.5, color: 'var(--gc-text-dim)', marginTop: 14 }}>
                        Toggle off anytime in Settings &gt; CORE &amp; CHAT
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="gc-boot-screen" onClick={handleSkip} style={{ cursor: 'pointer' }}>
            <div className="gc-boot-line" />
            <div style={{ margin: '26px 0 14px', animation: 'gcGemBreath 2.2s ease-in-out infinite' }}>
                <SoulGemIcon size={64} color="var(--gc-primary)" accent="var(--gc-secondary)" />
            </div>
            <div style={{
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: '0.24em',
                color: 'var(--gc-primary)',
                textShadow: '0 0 22px rgba(var(--gc-primary-rgb), 0.65)',
                marginBottom: 18,
            }}>
                GACHACHAT
            </div>
            <div style={{ width: 'min(290px, 84vw)', display: 'flex', flexDirection: 'column', gap: 6, minHeight: 58 }}>
                {BOOT_LINES.slice(0, step).map((line, i) => (
                    <div key={line} style={{
                        fontSize: 10.5,
                        color: i === 2 ? 'var(--gc-primary)' : 'var(--gc-text-dim)',
                        letterSpacing: '0.06em',
                        animation: 'gcFadeIn 0.2s ease',
                    }}>
                        {line}
                    </div>
                ))}
            </div>
            <div style={{ fontSize: 9, color: 'var(--gc-text-dim)', marginTop: 22, opacity: 0.6 }}>
                TAP ANYWHERE TO SKIP
            </div>
        </div>
    );
}
