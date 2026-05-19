# ProcureBot Charlie

A web-based chat application for a 90-minute executive workshop on AI in buyer-supplier negotiations. Two parallel chatbot personas — both playing "ProcureBot Charlie", an AI procurement buyer at AutomotiveCo. One negotiates collaboratively, the other competitively. Workshop participants play the role of OfficeCo's account manager defending an expiring frame contract for ergonomic standing desks.

Research basis: Herold, S., Heller, J., Rozemeijer, F., and Mahr, D. (2025). Brave new procurement deals: An experimental study of how generative artificial intelligence reshapes buyer-supplier negotiations. *Journal of Purchasing and Supply Management*, 31, 101012.

## Architecture

- **Frontend**: static HTML/CSS/vanilla JS
- **Backend**: a single Netlify Function that proxies calls to the Anthropic Messages API
- **Model**: `claude-sonnet-4-6`
- **Mode selection** via URL query parameter: `?mode=collab` or `?mode=comp`

## File structure

```
procurebot-charlie/
├── index.html
├── styles.css
├── app.js
├── prompts/
│   ├── collab.txt
│   └── comp.txt
├── netlify/
│   └── functions/
│       └── negotiate.js
├── netlify.toml
├── package.json
└── README.md
```

## Local development

1. Install the Netlify CLI: `npm install -g netlify-cli`
2. Set your API key: `export ANTHROPIC_API_KEY=sk-ant-...`
3. Run: `netlify dev`
4. Open `http://localhost:8888/?mode=collab` or `?mode=comp`

## Deployment

1. Push this repo to GitHub.
2. Connect the repo to Netlify as a new site (publish dir `.`, functions dir `netlify/functions`).
3. In **Site settings → Environment variables**, add `ANTHROPIC_API_KEY`.
4. Deploy.
5. Test both URLs:
   - `https://[site-name].netlify.app/?mode=collab`
   - `https://[site-name].netlify.app/?mode=comp`

## How it works

- On load, the frontend reads the `mode` query parameter (defaulting to `collab`).
- It immediately calls the backend with an empty messages array so the bot delivers its scripted opening line.
- Each user message is prepended client-side with `[TIME ELAPSED: X minutes]` before being sent. The bot uses this tag to pace its negotiation behaviour.
- A 20-minute countdown starts on the user's first message. Yellow banner at 15:00, orange at 18:00, red and disabled input at 20:00.

## Workshop facilitation

- Group A (competitive bot): share `?mode=comp`
- Group B (collaborative bot): share `?mode=collab`
- Do not reveal which is which until the cross-group debrief.

**Capture form (one minute, four questions):**
1. What price did you agree to? Express as percentage discount off $699. (0 if no agreement.)
2. What payment terms did you agree to, in days? (7 if unchanged.)
3. On a 1–7 scale, how much did you trust the buyer?
4. On a 1–7 scale, how much would you want to negotiate with this buyer again?

**Debrief grid:**

|                                       | Group A (comp) | Group B (collab) |
| ------------------------------------- | -------------- | ---------------- |
| Mean price discount                   |                |                  |
| Mean payment terms (days)             |                |                  |
| Mean trust (1–7)                      |                |                  |
| Mean desire to negotiate again (1–7)  |                |                  |

The expected pattern: Group A scores higher on the first two rows (economic value extracted) and lower on the last two (relational cost). That contrast is the whole point.
