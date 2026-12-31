// ✨ GACHACHAT DEN BRIDGE STANDBY DECK — Dedicated phone GPU/LLM bridge mode ✨
import React from 'react';
import { BackIcon, BridgeBoltIcon, RefreshIcon } from './Icons.jsx';

export default function BridgeStandbyDeck({ bridgeStatus = {}, settings = {}, host, onOpenChat }) {
    const bs = settings.bridgeSettings || {};
    const connected = Boolean(bridgeStatus.connected);
    const logs = Array.isArray(bridgeStatus.logs) ? bridgeStatus.logs : [];
    const hostLabel = String(
        bridgeStatus.hostName ||
        ((bs.routeType === 'mqtt_wss' || String(bs.host || '').trim().toLowerCase() === 'mqtt-bridge')
            ? 'GachaSwipe.com'
            : 'VS Code Den'),
    );

    return (
        <div className="gc-settings" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--gc-primary)', fontFamily: 'var(--gc-font-mono)', fontWeight: 800, fontSize: 14, letterSpacing: '0.1em' }}>
                    <BridgeBoltIcon size={16} /> &gt; BRIDGE_STANDBY_DECK
                </div>
                <button type="button" className="gc-btn" onClick={onOpenChat}>
                    <BackIcon size={13} /> OPEN CHAT
                </button>
            </div>

            <div className="gc-card" style={{ borderColor: connected ? 'var(--gc-primary)' : 'rgba(var(--gc-secondary-rgb), 0.5)', boxShadow: connected ? '0 0 24px rgba(var(--gc-primary-rgb), 0.22)' : 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <span className="gc-mono" style={{ fontSize: 11, fontWeight: 800, color: connected ? 'var(--gc-primary)' : 'var(--gc-secondary)' }}>
                        {connected ? `● LINKED TO ${hostLabel.toUpperCase()}` : `○ WAITING FOR ${hostLabel.toUpperCase()}`}
                    </span>
                    <button type="button" className="gc-btn" onClick={() => host.bridgeAction?.(connected ? 'disconnect' : 'connect')}>
                        <RefreshIcon size={12} /> {connected ? 'DISCONNECT' : 'CONNECT'}
                    </button>
                </div>
                <div className="gc-mono" style={{ fontSize: 10.5, color: 'var(--gc-text-dim)', lineHeight: 1.6 }}>
                    <div>HOST: {bs.host || '(not configured in Settings)'}:{bs.port || 8794}</div>
                    <div>CODE: {bs.pairingCode || '(unset)'}</div>
                    <div>GPU RELAY: {bs.exposeGpu !== false ? 'ENABLED' : 'OFF'} · LLM RELAY: {bs.exposeLlm !== false ? 'ENABLED' : 'OFF'}</div>
                </div>
            </div>

            <div className="gc-card gc-scroll" style={{ flex: 1, minHeight: 0 }}>
                <div className="gc-settings-section-title" style={{ marginTop: 0 }}>&gt; BRIDGE_TELEMETRY</div>
                {logs.length === 0 ? (
                    <div className="gc-mono" style={{ fontSize: 10.5, color: 'var(--gc-text-dim)' }}>
                        Idle — waiting for image gen or LLM requests from VS Code Den or GachaSwipe.com...
                    </div>
                ) : (
                    logs.slice(-40).reverse().map((entry, idx) => (
                        <div key={idx} className="gc-mono" style={{ fontSize: 10, padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', color: 'var(--gc-text)' }}>
                            <span style={{ color: 'var(--gc-primary)', marginRight: 6 }}>[{entry.time || '--'}]</span>
                            {entry.text}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
