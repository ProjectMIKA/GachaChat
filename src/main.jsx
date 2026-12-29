import React, { Component } from 'react';
import { createRoot } from 'react-dom/client';
import './core/styles/themes.css';
import './core/styles/gachachat.css';
import GachaChatApp from './core/GachaChatApp.jsx';
import { createLaylaHost } from './hosts/laylaHost.js';

// Vite singlefile injects the bundle inside <head>, and package-app.cjs rewrites
// `<script type="module" crossorigin>` to `<script defer>` — browsers/WebViews
// ignore `defer` on inline classic scripts, so module body runs BEFORE <div id="root">
// is parsed. Waiting for DOMContentLoaded prevents a silent blank screen in Layla.

function renderFatalBoot(error) {
    console.error('[GachaChat] CRITICAL BOOT FAILURE:', error);
    if (!document.body) return;
    const msg = String((error && error.message) || error).replace(/[<>&]/g, '');
    const stack = String((error && error.stack) || '').slice(0, 1200).replace(/[<>&]/g, '');
    document.body.innerHTML = (
        '<div style="color:#00FF41;background:#050806;padding:20px;'
        + 'font-family:ui-monospace,SF Mono,Menlo,monospace;position:fixed;inset:0;'
        + 'z-index:999999;white-space:pre-wrap;overflow:auto;">'
        + '<h3 style="color:#FF3355;margin-top:0">::: BOOT FAILURE :::</h3>'
        + '<p>' + msg + '</p>'
        + '<pre style="opacity:0.75;font-size:11px">' + stack + '</pre>'
        + '</div>'
    );
}

class BootErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }
    static getDerivedStateFromError(error) {
        return { error };
    }
    componentDidCatch(error) {
        console.error('[GachaChat] React boundary caught error:', error);
    }
    render() {
        if (this.state.error) {
            return (
                <div style={{
                    color: '#00FF41',
                    background: '#050806',
                    padding: 20,
                    fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
                    position: 'fixed',
                    inset: 0,
                    whiteSpace: 'pre-wrap',
                    overflow: 'auto',
                }}>
                    <h3 style={{ color: '#FF3355', marginTop: 0 }}>::: BOOT FAILURE :::</h3>
                    <p>{String(this.state.error?.message || this.state.error)}</p>
                    <pre style={{ opacity: 0.75, fontSize: 11 }}>{String(this.state.error?.stack || '').slice(0, 1200)}</pre>
                </div>
            );
        }
        return this.props.children;
    }
}

const bootApp = () => {
    try {
        const rootEl = document.getElementById('root');
        if (!rootEl) {
            throw new Error('Mount target #root was not found in document.');
        }
        const host = createLaylaHost();
        window.__gachachatHost = host;
        createRoot(rootEl).render(
            <BootErrorBoundary>
                <GachaChatApp host={host} />
            </BootErrorBoundary>,
        );
    } catch (error) {
        renderFatalBoot(error);
    }
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootApp, { once: true });
} else {
    bootApp();
}
