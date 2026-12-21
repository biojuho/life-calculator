import { EPISODES, resolveEpisodeFromQuery, isGaseongbicutEntry } from './gaseongbicut-hub.mjs';
import { buildHubUrlWithUtm } from './gaseongbicut.mjs';

function initHomeBanner() {
  const banner = document.getElementById('gc-home-banner');
  const cta = document.getElementById('gc-home-cta');
  const badge = document.getElementById('gc-home-badge');
  const title = document.getElementById('gc-home-title');
  const sub = document.getElementById('gc-home-sub');
  const preview = document.getElementById('gc-home-preview');
  if (!banner || !cta) return;

  const matched = resolveEpisodeFromQuery(location.search, location.hash);
  const isEntry = isGaseongbicutEntry(location.search);

  cta.setAttribute('href', buildHubUrlWithUtm('gaseongbicut/', location.search, matched ? matched.episodeId : ''));

  if (matched) {
    banner.classList.add('is-matched');
    if (badge) badge.textContent = `영상 회차 자동 연결 · ${matched.episodeId}`;
    if (title) title.textContent = `방금 보신 ${matched.episodeId}(${matched.shortLabel}) 3단계 체크표 바로 확인`;
    if (sub) sub.textContent = `${matched.coupangProductName} 규격 실측 근거와 쿠팡 확인 링크가 열려 있습니다.`;
    if (preview) {
      preview.hidden = false;
      preview.innerHTML = matched.checklist.map((step) => `<li>${step}</li>`).join('');
    }
    cta.textContent = `${matched.episodeId} 체크표·규격 바로 보기 →`;
    return;
  }

  if (isEntry) {
    const totalCount = EPISODES.length;
    banner.classList.add('is-matched');
    if (badge) badge.textContent = '가성비컷 유튜브 프로필 방문';
    if (title) title.textContent = '영상 속 구매 전 3단계 체크표, 여기서 한 번에 확인하세요';
    if (sub) sub.textContent = `EP36부터 EP05까지 ${totalCount}편 전체 실측 기준과 상품 확인 링크를 모았습니다.`;
    cta.textContent = `${totalCount}편 3단계 체크표 열기 →`;
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHomeBanner);
  else initHomeBanner();
}
