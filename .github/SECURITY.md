# Security Policy

## Supported versions

Only the latest release (`main` / newest `vX.Y.Z` tag) receives security fixes.

## Reporting a vulnerability

**Do not open a public issue for a security report.** Use GitHub's private vulnerability reporting (the **Report a vulnerability** button on the **Security** tab), or contact the maintainer directly.

Please include: affected version/tag, steps to reproduce, and (if possible) a minimal proof of concept. You will get an acknowledgement, and we will credit you in the fix release unless you prefer to stay anonymous.

## Scope

- **In scope:** this repository — the GachaChat client app (WebView mini-app), its build scripts, and its test tooling. Adjacent surfaces the maintainer will route:
- **Out of scope:** the **Layla Network host** and `@layla-network/sdk` (report via their own channels), **MIKA's Den / MIKA-Engine** (the shared-core mirror — same maintainer, separate repo), and the Perchance MQTT relay / OpenAI Image API endpoints this app optionally talks to.

## Notes on data flow

GachaChat is local-first: it talks to the on-device Layla host, and — only when you enable them — to your own PC's VS Code Den hub over LAN/Tailscale (QR-paired) and to public image relays / your own API key. No accounts, no telemetry. Bridge and API secrets live on your device; never paste API keys, tokens, QR pairing secrets, or personal data into issues — sanitize logs before sharing.
