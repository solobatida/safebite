/** Minimal Worker: serve Expo static assets (SPA). */
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
