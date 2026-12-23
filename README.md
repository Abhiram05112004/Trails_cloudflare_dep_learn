# Trailbase | Your first full-stack Cloudflare deployment

Build and publish a trail finder with a browser frontend, a JavaScript API and saved bookmarks. One Cloudflare Worker serves the entire project. A free Cloudflare account and a workers.dev address are enough to get started. You can run it locally before creating an account.

## 1. Run the website on your computer

1. Install [Node.js 24 LTS](https://nodejs.org/en/download). It includes npm. Reopen your terminal after installation.
2. Extract the ZIP. Open the **trailbase** folder containing `package.json` in VS Code and choose **Terminal → New Terminal**. You can also open a normal terminal in that folder.
3. Run these commands one at a time.

```sh
node --version
npm ci
npm run dev
```

The first command should print version 24.x. The second installs the pinned development tools. The third starts Wrangler, Cloudflare’s local development server.

Open the URL Wrangler prints, usually **http://localhost:8787**. Leave the terminal running. Opening the HTML file directly skips the API and will not work.

## 2. Follow a request from the browser to the backend

Search for **Utah** and open **API Inspector** in the header. On a phone, tap the code icon. Select the row for `GET /api/trails?q=Utah`. You should see status 200 and two trails in the JSON response. **Open JSON** shows just the server response in a new tab.

```text
Browser
  GET /                     → Cloudflare static assets → public/index.html
  GET /app.js               → Cloudflare static assets → public/app.js
  GET /api/trails?q=Utah    → src/worker.js → src/trails.js → JSON
  PUT /api/saved/angels-landing → src/worker.js → Bookmarks → JSON
```

The essential frontend code looks like this. Try it in the browser console while the app is open.

```js
const response = await fetch("/api/trails?q=Utah");
const data = await response.json();
console.table(data.trails);
```

The leading slash means “use this website’s address.” Locally the browser calls localhost. After deployment it calls your workers.dev address. The API and frontend share an origin, so you can leave the code unchanged and avoid configuring CORS.

| What to inspect | File and role |
| --- | --- |
| Page layout and cards | [public/index.html](public/index.html) and [public/style.css](public/style.css) |
| Form submission and rendering | [public/app.js](public/app.js) builds the query in `loadTrails()` and draws results in `render()` |
| Browser to server | [public/api.js](public/api.js) calls `fetch()` and records the last 20 requests in memory |
| Server routes and storage | [src/worker.js](src/worker.js) handles HTTP requests and calls the Bookmarks object |
| Sample records and search | [src/trails.js](src/trails.js) filters six hikes |
| Deployment settings | [wrangler.jsonc](wrangler.jsonc) connects public files, API paths and storage |

### Make a real change on the server

Tap the bookmark on Angels Landing. The inspector shows `PUT /api/saved/angels-landing`. Refresh and choose **Saved**. The trail stays saved because the browser sends a cookie with `GET /api/saved`. Remove the bookmark to see a DELETE request.

| Method and path | Effect |
| --- | --- |
| `GET /api/trails` | Return all trails |
| `GET /api/trails?q=Utah&difficulty=Hard&distance=long` | Combine text, difficulty and distance filters |
| `GET /api/saved` | Return this browser’s saved IDs |
| `PUT /api/saved/angels-landing` | Save an ID once, even on repeat requests |
| `DELETE /api/saved/angels-landing` | Remove an ID |

Difficulty accepts Easy, Moderate or Hard. Distance accepts short (under 3 miles), medium (3–5 miles) or long (over 5 miles). Invalid filters return 400. Unknown API routes and trail IDs return 404. Unsupported methods return 405.

**Storage model.** The first save sets a random, HTTP-only cookie lasting 30 days. Each key identifies one SQLite-backed Cloudflare Durable Object that stores a short list of IDs. The BOOKMARKS binding lets the Worker access these objects. Wrangler sets up the class using the included v1 migration. No manual database ID or API key is needed.

Local state lives under `.wrangler/`. Production data starts separately. Clearing cookies or using another device loses access to the previous list. Expiring a cookie does not erase the stored IDs. Treat this as a learning demo. For sensitive data or a public service at scale, design authentication, data retention and abuse controls first. All trail data and ratings are illustrative.

## 3. Check the app before publishing

With the development server running on port 8787, open another terminal in the same folder and run the following.

```sh
npm test
npm run test:api
npm run build
```

These check the search logic, test the local HTTP endpoints with a fresh cookie, and run a **dry run** of the Cloudflare deployment. Nothing goes live. This project uses ordinary HTML, CSS and JavaScript, so there is no frontend compilation step. Stop the development server with Ctrl+C when finished.

## 4. Publish the frontend and API together

1. [Create a Cloudflare account](https://dash.cloudflare.com/sign-up) or use an existing one. Review [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and [Durable Objects limits and pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/). The project uses SQLite-backed objects compatible with Workers Free. Usage limits apply.
2. In `wrangler.jsonc`, change only the top-level `"name": "trailbase-demo"` to a new name such as `"name": "my-trails-4821"`. Check **Workers & Pages** in your account for existing names. Reusing an existing Worker name can update that deployment. Keep the binding and migration names as supplied.
3. In your own terminal, inside the project folder, run these commands. Authorize Wrangler in the browser and verify the account it lists.

```sh
npx wrangler login
npx wrangler whoami
```

4. When ready to make your site public, run the following command from the same folder.

```sh
npm run deploy
```

If Cloudflare asks you to register a workers.dev subdomain, choose one and complete the prompt. If you have multiple accounts, select the intended account. Wrangler uploads the assets, deploys the API and applies the storage migration.

5. Open the **exact URL printed by Wrangler**. It usually looks like `https://my-trails-4821.<your-subdomain>.workers.dev`. Append `/api/trails?q=Utah` to verify the live backend. Save a trail on the live site and refresh to verify storage.

**Why deploy the whole folder?** Wrangler reads `assets.directory` to upload the files inside `public/`. The `main` field selects the backend entry point. The `run_worker_first` rule directs API paths to that code. Uploading just the public folder as a static site leaves the API behind. Keep secrets out of public files.

## 5. Practice updating your live site

- **Frontend exercise.** Change the heading in `public/index.html`. Refresh locally to see the change.
- **Backend exercise.** Change a trail’s description in `src/trails.js`. Inspect the JSON, then open its card to see the text appear.
- **Update.** Run `npm run deploy` again with the same Worker name. Check the existing URL. To follow server logs during a request, run `npx wrangler tail` and press Ctrl+C to stop.
- **Optional domain.** In the Cloudflare dashboard, choose **Workers & Pages → your Worker → Settings → Domains & Routes → Add → Custom Domain**. Use a domain you manage on Cloudflare. The relative API URLs still work.
- **Clean up.** To take the demo offline, open that Worker’s settings and use the delete option only after verifying the name and any data you want to keep. Stopping the local terminal leaves the deployed Worker online.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| npm cannot find package.json | Open the extracted folder containing package.json and wrangler.jsonc. |
| Node version error | Install Node 24 LTS, reopen the terminal and run `npm ci` again. |
| API returns HTML or 404 | Use `npm run dev` locally. On Cloudflare deploy from the project root with `npm run deploy`. Check the API route rules. |
| Empty Saved tab after deployment | Save a new trail on the deployed site. Local bookmarks and cookies belong to the local site. |
| Login or permission error | Run `npx wrangler whoami`. Check you can deploy Workers and Durable Objects to the chosen account. |
| Missing workers.dev address | Check the account subdomain and the Worker’s Domains & Routes settings. Then rerun the deployment. |

Further reading includes [Cloudflare static assets](https://developers.cloudflare.com/workers/static-assets/), [Wrangler commands](https://developers.cloudflare.com/workers/wrangler/commands/) and [Durable Objects](https://developers.cloudflare.com/durable-objects/).

The project includes original generated landscape illustrations and local copies of DM Sans and Lucide icons. Their license files are in `public/`.
