import { resolveEpisodeFromQuery, isGaseongbicutEntry, EPISODES } from './gaseongbicut-hub.mjs';

function prefersReducedMotion() {
  return typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function setActiveCard(episodeId, { scroll = false, instant = false } = {}) {
  const cards = document.querySelectorAll('.gc-card');
  const jumpBtns = document.querySelectorAll('[data-jump]');
  let activeCard = null;

  cards.forEach((card) => {
    const matched = card.getAttribute('data-episode') === episodeId;
    card.classList.toggle('is-active', matched);
    const ribbon = card.querySelector('.gc-match-ribbon');
    if (ribbon) ribbon.hidden = !matched;
    if (matched) activeCard = card;
  });

  jumpBtns.forEach((btn) => {
    const matched = btn.getAttribute('data-jump') === episodeId;
    btn.classList.toggle('is-current', matched);
    if (matched) btn.setAttribute('aria-current', 'true');
    else btn.removeAttribute('aria-current');
  });

  if (scroll && activeCard) {
    const behavior = (instant || prefersReducedMotion()) ? 'auto' : 'smooth';
    activeCard.scrollIntoView({ behavior, block: 'start' });
  }
  return activeCard;
}

function updateCardProgress(card) {
  const boxes = card.querySelectorAll('.gc-check-input');
  let checkedCount = 0;
  boxes.forEach((box) => {
    const row = box.closest('.gc-step');
    if (box.checked) checkedCount += 1;
    if (row) row.classList.toggle('is-checked', box.checked);
  });
  const badge = card.querySelector('.gc-progress');
  if (badge) {
    badge.textContent = checkedCount === boxes.length
      ? `${checkedCount}/${boxes.length} 측정 완료`
      : `${checkedCount}/${boxes.length} 확인`;
    badge.classList.toggle('is-complete', checkedCount === boxes.length && boxes.length > 0);
  }
}

function updateStatusBanner(matchedEpisode, isEntry) {
  const box = document.getElementById('gc-utm-status');
  if (!box) return;
  if (matchedEpisode) {
    box.hidden = false;
    box.className = 'gc-utm-status is-matched';
    box.innerHTML = `<strong>${matchedEpisode.episodeId} · ${matchedEpisode.shortLabel}</strong> 영상에서 보신 3단계 구매 전 체크표로 자동 이동했습니다.`;
    return;
  }
  if (isEntry) {
    box.hidden = false;
    box.className = 'gc-utm-status';
    box.innerHTML = '<strong>가성비컷 프로필 방문</strong> · 아래 목록에서 보신 영상의 체크표를 골라 확인할 수 있습니다.';
    return;
  }
  box.hidden = true;
}

function initPage() {
  const matched = resolveEpisodeFromQuery(location.search, location.hash);
  const isEntry = isGaseongbicutEntry(location.search);
  updateStatusBanner(matched, isEntry);

  if (matched) {
    setActiveCard(matched.episodeId, { scroll: true, instant: true });
  }
  // R13-D2: no card is highlighted by default. During the delayed-reveal experiment the neutral entry must not
  // push one episode (the former is-default highlight and the "EP30부터" banner favoured the first card).

  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const epId = btn.getAttribute('data-jump');
      if (!epId) return;
      const ep = EPISODES.find((item) => item.episodeId === epId);
      setActiveCard(epId, { scroll: true, instant: false });
      updateStatusBanner(ep || null, isEntry);
    });
  });

  document.querySelectorAll('.gc-card').forEach((card) => {
    updateCardProgress(card);
    card.querySelectorAll('.gc-check-input').forEach((input) => {
      input.addEventListener('change', () => updateCardProgress(card));
    });
    const copyBtn = card.querySelector('[data-copy-ep]');
    const toast = card.querySelector('.gc-copy-msg');
    if (copyBtn && toast) {
      copyBtn.addEventListener('click', () => {
        const epId = card.getAttribute('data-episode') || '';
        const utm = card.getAttribute('data-utm') || '';
        const url = `${location.origin}${location.pathname}?utm_source=share&utm_medium=copy&utm_campaign=${utm}#${epId.toLowerCase()}`;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(() => {
            toast.hidden = false;
            toast.textContent = `${epId} 체크표 링크를 복사했습니다.`;
            setTimeout(() => { toast.hidden = true; }, 2200);
          }).catch(() => {});
        }
      });
    }
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initPage);
  else initPage();
}
