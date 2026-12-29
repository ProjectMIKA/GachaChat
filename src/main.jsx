import React from 'react';
import { createRoot } from 'react-dom/client';
import './core/styles/themes.css';
import './core/styles/gachachat.css';
import GachaChatApp from './core/GachaChatApp.jsx';
import { createLaylaHost } from './hosts/laylaHost.js';

const host = createLaylaHost();
const rootEl = document.getElementById('root');
if (rootEl) {
    createRoot(rootEl).render(<GachaChatApp host={host} />);
}
