// Full Plate website: Cloudflare Worker with static assets.
// Every page and file in /public is served directly by Cloudflare.
// Only /api/* reaches this code (see run_worker_first in wrangler.toml).
import { onRequestPost } from './demo.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/demo') {
      if (request.method === 'POST') return onRequestPost({ request, env });
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
    }
    if (url.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
