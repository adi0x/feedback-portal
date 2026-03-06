# feedback-portal

Share your work with your boyfriend — he hovers around, everything explains itself, he rates and comments.

## Deploy to Vercel (2 min)

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. Add environment variable:
   - `ANTHROPIC_API_KEY` = your Anthropic API key (get one at console.anthropic.com)
4. Deploy → share the link!

## Run locally

```bash
npm install
ANTHROPIC_API_KEY=your_key npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## How it works

- You paste a URL (or describe your project if the URL is blocked)
- AI reads the page and generates explanations for each section
- He gets a tour mode + hover tooltips + feedback form
