/* 단지별 짧은 주소: apt-home.co.kr/<짧은 이름> 으로 들어오면 그 단지 신청 화면이 열려요 */
window.AH_SLUG = {
  apt_1dpsaqd4: 'banwoldang-yubora',
  apt_1dptvdec: 'gyeongju-yubora',
  cwa1: 'opera-haneulchae',
  cwa10: 'seodaegu-parkdream',
  cwa11: 'beomeo-prugio',
  cwa2: 'gyodae-prugio',
  cwa3: 'dowon-hillstate',
  cwa5: 'dowon-kids',
  cwa4: 'suseong-switzen',
  cwa8: 'dongdaegu-harrington',
  cwa9: 'seojae-honors'
};
window.AH_SLUG_ID = Object.keys(window.AH_SLUG).reduce(function (m, k) { m[window.AH_SLUG[k]] = k; return m; }, {});

/* 더 짧은 주소: apt-home.co.kr/gy (입주민), apt-home.co.kr/gy/t (강사). 긴 주소도 그대로 작동해요 */
window.AH_SHORT = {
  apt_1dpsaqd4: 'bw', apt_1dptvdec: 'gy', cwa1: 'oh', cwa10: 'sp', cwa11: 'bp', cwa2: 'gp',
  cwa3: 'dh', cwa5: 'dk', cwa4: 'ss', cwa8: 'dg', cwa9: 'sh'
};
Object.keys(window.AH_SHORT).forEach(function (k) { window.AH_SLUG_ID[window.AH_SHORT[k]] = k; });
