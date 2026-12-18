// 관리자 화면 맨 아래에도 쿠팡 추천 상품을 작게 하나 깔아 둬요(화면마다 하나, 일하는 데 방해되지 않게 맨 끝에만)
(function () {
  if (window.AHAdm1) return; window.AHAdm1 = 1;
  function put() {
    const h = (location.hash || '').replace(/^#\/?/, '');
    if (!/^admin\//.test(h) || !window.Ad || !Ad.slot) return;
    const host = document.querySelector('.a-content');
    if (!host || host.querySelector('.ad-slot[data-place="admin"]')) return;
    const last = host.lastElementChild;
    if (last && last.classList && last.classList.contains('ad-slot')) return;
    host.insertAdjacentHTML('beforeend', Ad.slot('admin'));
  }
  window.addEventListener('hashchange', () => setTimeout(put, 400));
  setInterval(put, 2000);
  setTimeout(put, 1500);
})();
