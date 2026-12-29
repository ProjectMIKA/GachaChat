import React from 'react';

export default function TerminalToast({ message }) {
    if (!message) return null;
    return <div className="gc-toast" role="status">{message}</div>;
}
