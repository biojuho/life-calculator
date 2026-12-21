export {
  FTC_DISCLOSURE,
  PRICE_NOTICE,
  CHANNEL_URL,
  EPISODES,
  resolveEpisodeFromQuery,
  isGaseongbicutEntry,
} from './gaseongbicut-hub.mjs';

export function buildHubUrlWithUtm(basePath, search = '', episodeId = '') {
  const cleanBase = String(basePath || 'gaseongbicut/');
  try {
    const cleanSearch = search && search.startsWith('?') ? search.slice(1) : String(search || '');
    const src = new URLSearchParams(cleanSearch);
    const out = new URLSearchParams();
    for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
      const val = src.get(key);
      if (val) out.set(key, val);
    }
    const qs = out.toString();
    const hashPart = episodeId ? `#${String(episodeId).toLowerCase()}` : '';
    return `${cleanBase}${qs ? `?${qs}` : ''}${hashPart}`;
  } catch (_) {
    return episodeId ? `${cleanBase}#${String(episodeId).toLowerCase()}` : cleanBase;
  }
}
