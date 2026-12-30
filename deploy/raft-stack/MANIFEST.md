# Self-Hosted Raft Production Snapshot (`raft-20261215-0740-natv4`)

- **Sync Date**: 2026-12-30
- **Upstream Baseline**: `botiverse/raft-source` @ `da842d0911a58cd58ab7653d394b6f3fc12f6488`
- **Live Frontend Release**: `raft-20261215-0740-natv4`
- **Sanitized Compose**: `deploy/raft-stack/docker-compose.sanitized.yml` (all credentials, tokens, passwords, and raw server IPs redacted)
- **Verified Overlays**: 43 production `.cjs` overlays (3 server + 39 web + 1 content-worker), all SHA-256 verified against live `raft-stack` compose.

| # | Overlay File | Size (B) | SHA-256 | Check |
|---:|---|---:|---|---|
| 1 | `overlays/srv-91-84-83-rules-typing-rule9.cjs` | 86869 | `c91db790924abdd5...` | MATCH |
| 2 | `overlays/srv-device-pages-96-v1.cjs` | 2230833 | `34eb7800f1c3feb9...` | MATCH |
| 3 | `overlays/srv-email-qq-103-v6.cjs` | 6304 | `fe44adb18a525bae...` | MATCH |
| 4 | `overlays/agent-quota-cards-v8.1.1.cjs` | 21804 | `789a2e247c93748a...` | MATCH |
| 5 | `overlays/floating-decisions-v2.cjs` | 13278 | `13ee2fa16d5b4631...` | MATCH |
| 6 | `overlays/task-control-center-v1.cjs` | 94126 | `b0d02a00ee79d52e...` | MATCH |
| 7 | `overlays/studio-mobile-figure-57e3d615.cjs` | 266502 | `57e3d6154ee9c7c5...` | MATCH |
| 8 | `overlays/activity-entry-b7ca2429.cjs` | 42877 | `b7ca24293dfa560a...` | MATCH |
| 9 | `overlays/agent-quota-refresh-v1.cjs` | 9561 | `575ef76e861157d2...` | MATCH |
| 10 | `overlays/agent-quota-refresh-v2.cjs` | 23692 | `af3ced33930a80f0...` | MATCH |
| 11 | `overlays/agent-quota-inline-v1.cjs` | 18735 | `78e5031a19236c96...` | MATCH |
| 12 | `overlays/agent-quota-inline-v2.cjs` | 21758 | `66a3c20d93f08d2e...` | MATCH |
| 13 | `overlays/agent-quota-inline-v3.cjs` | 22954 | `406d979bd7bf2c21...` | MATCH |
| 14 | `overlays/upload-photo-choice-v1.cjs` | 24123 | `22e1cb844a2cb359...` | MATCH |
| 15 | `overlays/task-source-oneline-v1.cjs` | 4669 | `a5c93b2bb9fcf2ab...` | MATCH |
| 16 | `overlays/image-perf-bundle-v1.cjs` | 21377 | `cea800e5670f6a6b...` | MATCH |
| 17 | `overlays/task-reading-0307e55a.cjs` | 22678 | `0307e55a2c608301...` | MATCH |
| 18 | `overlays/center-side-resize-v1.cjs` | 4013 | `0a3c434e4d100015...` | MATCH |
| 19 | `overlays/task-projects-ee223005.cjs` | 61410 | `ee223005e98c56b4...` | MATCH |
| 20 | `overlays/task75-originals.cjs` | 772 | `8413792f8bf8978a...` | MATCH |
| 21 | `overlays/project-entry-v4.cjs` | 11932 | `ece458448a1c35df...` | MATCH |
| 22 | `overlays/project-auto-v1.cjs` | 4709 | `df5b43b444eff2d4...` | MATCH |
| 23 | `overlays/project-auto-v2.cjs` | 1010 | `2b717ceb8d68fc3b...` | MATCH |
| 24 | `overlays/project-auto-v3.cjs` | 857 | `0e9f0b629d89c451...` | MATCH |
| 25 | `overlays/project-auto-v4.cjs` | 962 | `7e90bd6d19d862d0...` | MATCH |
| 26 | `overlays/task-list-default-v1.cjs` | 630 | `30f545694c739647...` | MATCH |
| 27 | `overlays/agent-quota-inline-v4.cjs` | 15721 | `c3cbf8ca83ee8f5a...` | MATCH |
| 28 | `overlays/center-hide-v1.cjs` | 1383 | `d409738ceb85b421...` | MATCH |
| 29 | `overlays/task-detail-native-v1.cjs` | 1146 | `ee19ab360f33e35f...` | MATCH |
| 30 | `overlays/member-group-v2.1.cjs` | 10643 | `f9c9dcf1d4626f97...` | MATCH |
| 31 | `overlays/task-title-bar-v2.cjs` | 699 | `18735dac41a43980...` | MATCH |
| 32 | `overlays/login-slim-v2.2.cjs` | 181796 | `2dcab2e81a485d74...` | MATCH |
| 33 | `overlays/favicon-small-v1.cjs` | 8208 | `949b206b489b57c9...` | MATCH |
| 34 | `overlays/restore-voice-v6-appboot.cjs` | 6335 | `00407bc3cc73f9d2...` | MATCH |
| 35 | `overlays/voice-input-v7-64.cjs` | 5702 | `e70ed3475273f24c...` | MATCH |
| 36 | `overlays/task65l.cjs` | 125913 | `6ed41b52a648b879...` | MATCH |
| 37 | `overlays/agent-quota-stale-v1.cjs` | 17252 | `443dcc97fb88c91b...` | MATCH |
| 38 | `overlays/member-group-v2.4.cjs` | 50553 | `3cdff63f17795990...` | MATCH |
| 39 | `overlays/web-update-prompt-v71.cjs` | 18644 | `e41becedf20ff7d7...` | MATCH |
| 40 | `overlays/preview-chip-v2.cjs` | 4539914 | `7dfa729fbc77ba85...` | MATCH |
| 41 | `overlays/exec-grants-web-103.cjs` | 9421 | `c442ee35d1c5c85a...` | MATCH |
| 42 | `overlays/pr4-debug-native-96-v4.cjs` | 565163 | `5ff3e07692e4ee15...` | MATCH |
| 43 | `overlays/cw-device-shell-96-v1a.cjs` | 4332 | `f4610eb00ec1fc60...` | MATCH |
