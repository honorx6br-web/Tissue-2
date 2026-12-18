(function () {
  if (window.__tissueAd) return;
  window.__tissueAd = 1;

  // 1) hide ad slots
  var css = [
    'ytm-promoted-sparkles-web-renderer', 'ytm-promoted-video-renderer', 'ytm-companion-slot',
    'ytm-ad-slot-renderer', 'ytm-display-ad-renderer', 'ytm-statement-banner-renderer',
    'ytm-mealbar-promo-renderer', 'ytm-brand-video-singleton-renderer', 'ad-slot-renderer',
    '.ytp-ad-overlay-container', '.ytp-ad-overlay-slot', '.ytp-ad-image-overlay',
    '.video-ads', '#player-ads', '.ad-container'
  ].join(',') + '{display:none!important}';
  var st = document.createElement('style');
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  // 2) remove ad data from YouTube responses
  function strip(o) {
    if (!o || typeof o !== 'object') return;
    if (o.adPlacements) o.adPlacements = [];
    if (o.adSlots) o.adSlots = [];
    if (o.playerAds) o.playerAds = false;
    if (o.playerResponse && typeof o.playerResponse === 'object') strip(o.playerResponse);
    if (o.response && typeof o.response === 'object') strip(o.response);
  }
  try {
    var parse = JSON.parse;
    JSON.parse = function () {
      var o = parse.apply(this, arguments);
      try { strip(o); } catch (e) {}
      return o;
    };
  } catch (e) {}
  try {
    var f = window.fetch;
    if (f) {
      window.fetch = function () {
        var a = arguments;
        return f.apply(this, a).then(function (r) {
          var u = (a[0] && a[0].url) || String(a[0]);
          if (!/youtubei\/v1\/(player|next)/.test(u)) return r;
          return r.clone().text().then(function (t) {
            try {
              var j = parse.call(JSON, t);
              strip(j);
              return new Response(JSON.stringify(j), { status: r.status, statusText: r.statusText, headers: r.headers });
            } catch (e) { return r; }
          });
        });
      };
    }
  } catch (e) {}

  // 3) skip or fast-forward video ads
  var saved = null;
  function tick() {
    var p = document.querySelector('.html5-video-player, #movie_player');
    var v = document.querySelector('video');
    var ad = p && (p.classList.contains('ad-showing') || p.classList.contains('ad-interrupting'));
    var b = document.querySelector('.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button, .ytp-ad-skip-button-container button');
    if (b) { try { b.click(); } catch (e) {} }
    var x = document.querySelector('.ytp-ad-overlay-close-button, .ytp-ad-overlay-close-container');
    if (x) { try { x.click(); } catch (e) {} }
    if (ad && v) {
      if (!saved) saved = { m: v.muted, r: v.playbackRate || 1 };
      v.muted = true;
      v.playbackRate = 16;
      if (isFinite(v.duration) && v.duration > 0 && v.currentTime < v.duration - 0.1) {
        try { v.currentTime = v.duration - 0.05; } catch (e) {}
      }
    } else if (saved && v) {
      v.muted = saved.m;
      v.playbackRate = saved.r;
      saved = null;
    }
  }
  setInterval(tick, 300);
  try { new MutationObserver(tick).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
})();
