# Labware LIMS

React + Vite site for the LabWare LIMS knowledge hub and AI agent.

## Local development

1. Install Node.js and npm.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and add a Gemini API key to `GEMINI_API_KEY` if you want the AI agent enabled locally.
4. Run `npm run dev`.

## GitHub Pages

The included GitHub Actions workflow builds the static site and deploys it to GitHub Pages whenever `main` is updated. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the build and deployment source. The site will then be available at `https://yogeshsajane73-star.github.io/labware-lims-ai-agent-site/`.

GitHub Pages hosts the static UI. It does not run the server-side functions in `netlify/functions`, so the AI chat endpoint needs a separate backend to work on the published page. The rest of the site can be served from GitHub Pages.
