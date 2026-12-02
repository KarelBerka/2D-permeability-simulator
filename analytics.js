(function (global) {
  'use strict';

  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbyf-_pfg0ft7VQO4YH37PBsQyDBcd3rDTmA0kBU35Y9zqqV-AIdBDl10nlpxO94vhkr/exec';
  var scriptEl = document.currentScript;
  var gameName = (scriptEl && scriptEl.getAttribute('data-game')) || '';

  function isLocalDev() {
    if (/[?&]debug_analytics=1(?:&|$)/.test(global.location.search)) return false;
    var h = global.location.hostname;
    return global.location.protocol === 'file:' || h === '' || h === 'localhost' || h === '127.0.0.1' || h === '::1';
  }

  function getSessionId() {
    var key = 'kb_ga_sid';
    try {
      var sid = global.sessionStorage.getItem(key);
      if (!sid) {
        sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        global.sessionStorage.setItem(key, sid);
      }
      return sid;
    } catch (_) {
      return 'nos_' + Math.random().toString(36).slice(2, 10);
    }
  }

  function getDevice() {
    var w = global.innerWidth || 1024;
    if (w < 768) return 'mobile';
    if (w < 1024) return 'tablet';
    return 'desktop';
  }

  function getLang() {
    var m = global.location.pathname.match(/\/(cz|cs|en|de|fr)(?:\/|$)/i);
    if (m) return m[1].toLowerCase();
    var docLang = (document.documentElement && document.documentElement.lang) || '';
    if (docLang) return docLang.slice(0, 2).toLowerCase();
    return (navigator.language || '').slice(0, 2).toLowerCase();
  }

  function getReferrer() {
    try {
      if (!document.referrer) return 'direct';
      var u = new URL(document.referrer);
      if (u.hostname === global.location.hostname) return 'internal';
      return u.hostname || 'direct';
    } catch (_) {
      return 'direct';
    }
  }

  function send(event, level, opts) {
    if (!gameName || isLocalDev()) return;
    var payload = JSON.stringify({
      game: gameName,
      event: event || 'pageview',
      level: level == null ? '' : String(level),
      lang: (opts && opts.lang) || getLang(),
      device: getDevice(),
      referrer: getReferrer(),
      session: getSessionId()
    });

    try {
      if (navigator.sendBeacon) {
        var blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
        if (navigator.sendBeacon(ENDPOINT, blob)) return;
      }
    } catch (_) {}

    try {
      fetch(ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        keepalive: true,
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: payload
      }).catch(function () {});
    } catch (_) {}
  }

  global.GameAnalytics = {
    game: gameName,
    track: function (event, level, opts) { send(event, level, opts); },
    start: function (level, opts) { send('game_start', level, opts); },
    complete: function (level, opts) { send('game_complete', level, opts); }
  };

  send('pageview', '');
})(window);
