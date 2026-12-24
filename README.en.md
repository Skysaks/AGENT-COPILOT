# Agent Copilot — the football agent's copilot

[Live demo](https://skysaks.github.io/AGENT-COPILOT/) · [README en français](README.md)

![Agent Copilot on desktop](docs/captures/index-bureau.png)

An agent's job mixes law, relationships and fast decisions on incomplete information. Agent Copilot follows one rule: **never make things up**. Every fact carries a status (confirmed, estimate, inference, rumour, unknown), and every analysis ends with a single next action.

- **Capture**: a free note becomes contacts, prospects, dated tasks and facts with their status, all to be confirmed.
- **Exam**: practice questions drawn word for word from the official texts you paste, with the article and the quote.
- **Compliance first**: a prospect whose age is unknown or who is a minor is flagged before any approach.
- **Test bench**: three trap cases (transfer rumour, minor prospect, incomplete offer) with a behaviour checklist.
- **Works without AI or an account**: a local rule engine runs the demo in your browser. The hosted version adds a language model and a private synced space.

Not legal advice. The local engine applies rules; it does not reason about a case.

## Build and test

Node 22, no runtime dependency.

```bash
npm ci
npm run dev      # http://localhost:5173
npm run build    # src/ → a single file in dist/
npm run verify   # no external resource, size budget, no personal data
npm test         # unit tests, then desktop and mobile journeys (Playwright)
```

## Licence

© 2026 Florian Iglesias — All rights reserved ([LICENSE](LICENSE)). This repository is public as a portfolio only; no licence is granted.
