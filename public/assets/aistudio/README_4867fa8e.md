# Ankur demo sandbox: put it online in 2 minutes

This folder is the complete Ankur demo as a static website. No server, database or login.
Everything a visitor does stays in **their own browser**, with **made-up data** for class 6B.
Anyone with the link can use it; nobody sees anyone else's changes.

## Option A: Netlify Drop (fastest, no Git)
1. Go to https://app.netlify.com/drop and sign in (free).
2. Drag this whole `ankur-sandbox` folder onto the page.
3. You get a link like `https://<random-name>.netlify.app`. Rename it under
   **Site configuration → Change site name**, e.g. `ankur-demo.netlify.app`.
4. Share that link.

## Option B: Cloudflare Pages
1. https://dash.cloudflare.com → **Workers & Pages → Create → Pages → Upload assets**.
2. Name the project (e.g. `ankur-demo`) and upload this folder.
3. Share `https://ankur-demo.pages.dev`.

## Option C: GitHub Pages
1. Create a repository, upload `index.html` and `_headers` to the root.
2. **Settings → Pages → Deploy from branch → main / root**.
3. Share `https://<your-account>.github.io/<repo>/`.
   (GitHub Pages ignores `_headers`; the demo still works.)

## What visitors see first
A 90-second story, "Rohan's term", in English, Hindi or Kannada. Visitors can skip it at any time and **see Ankur as a Teacher, Child, Parent or Principal**. Each role has at most three tabs; detailed tools sit under **More**. The avatar menu (top right) holds the story, the guided tour, presenter mode, school settings and "Switch role".

For a pitch, use **Presenter mode** (5- or 12-minute cut, made-up school of 80 children). AI features use Ankur's rule-based versions in this hosted build; they still cite evidence and pass the guardrails.

## What visitors should know
- Click **?** (top right) for the guided tour of every workflow.
- **Guide → Reset demo** starts again from the clean pilot data.
- Voice typing works in Chrome after allowing the microphone.
- AI suggestions use the built-in rules in this version; the live AI runs in the backend version.
- The demo is marked `noindex`, so search engines will not list it.

## Updating
Replace `index.html` with a newer build and re-upload (Netlify: **Deploys → drag the folder again**).
