/* CashBlitz API layer (compact): talks to Google Apps Script when API_URL is set, otherwise runs the same core logic in this browser. */
(function () {
  var CFG = window.CB_CONFIG || {};
  // Built-in backend URL: used when config.js is missing/old. Set config.js API_URL to 'demo' to force demo mode.
  var BUILTIN_API_URL = 'https://script.google.com/macros/s/AKfycbx5fwdrlVF9opwZCcwzHe6mpl6F3ICzsnUkcZeswfXDFqzmqUpDQpsJQOyGcpWS6bp_/exec';
  if (!CFG.API_URL) CFG.API_URL = BUILTIN_API_URL;
  if (CFG.API_URL === 'demo') CFG.API_URL = '';
  window.CB_CONFIG = CFG;
  var TOKEN_KEY = (document.body && document.body.getAttribute('data-page') === 'admin') ? 'cashblitz_admin_token' : 'cashblitz_c_token', DB_KEY = 'cashblitz_compact_db_v1';

  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var mp = Math.pow, maxWord = mp(2, 32), i, j, result = '', words = [], bitLen = ascii.length * 8;
    var hash = [], k = [], pc = 0, comp = {};
    for (var cand = 2; pc < 64; cand++) {
      if (!comp[cand]) { for (i = 0; i < 313; i += cand) comp[i] = cand; hash[pc] = (mp(cand, .5) * maxWord) | 0; k[pc++] = (mp(cand, 1 / 3) * maxWord) | 0; }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); words[i >> 2] |= j << ((3 - i) % 4) * 8; }
    words[words.length] = ((bitLen / maxWord) | 0); words[words.length] = bitLen;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), old = hash; hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash); hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; result += ((b < 16) ? 0 : '') + b.toString(16); }
    return result;
  }


  function rol(v, c) { return (v << c) | (v >>> (32 - c)); }
  function md5(str) {
    var K = [], S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], i, n = str.length, w = [];
    for (i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
    for (i = 0; i < n; i++) w[i >> 2] |= str.charCodeAt(i) << ((i % 4) * 8);
    w[n >> 2] |= 0x80 << ((n % 4) * 8);
    var nw = (((n + 8) >> 6) + 1) * 16; for (i = 0; i < nw; i++) w[i] = w[i] | 0;
    w[nw - 2] = (n * 8) | 0; w[nw - 1] = Math.floor(n * 8 / 4294967296) | 0;
    var h = [0x67452301, 0xefcdab89 | 0, 0x98badcfe | 0, 0x10325476];
    for (var j = 0; j < nw; j += 16) {
      var a = h[0], b = h[1], c = h[2], d = h[3], f, g;
      for (i = 0; i < 64; i++) {
        if (i < 16) { f = (b & c) | (~b & d); g = i; } else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
        else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; } else { f = c ^ (b | ~d); g = (7 * i) % 16; }
        var t = d; d = c; c = b; var x = (a + f + K[i] + w[j + g]) | 0; b = (b + rol(x, S[(i >> 4) * 4 + i % 4])) | 0; a = t;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
    }
    var out = ''; h.forEach(function (v) { for (var k = 0; k < 4; k++) { var by = (v >>> (k * 8)) & 255; out += (by < 16 ? '0' : '') + by.toString(16); } });
    return out;
  }
  function sha1(str) {
    var n = str.length, w = [], i;
    for (i = 0; i < n; i++) w[i >> 2] |= str.charCodeAt(i) << (24 - (i % 4) * 8);
    w[n >> 2] |= 0x80 << (24 - (n % 4) * 8);
    var nw = (((n + 8) >> 6) + 1) * 16; for (i = 0; i < nw; i++) w[i] = w[i] | 0;
    w[nw - 1] = (n * 8) | 0; w[nw - 2] = Math.floor(n * 8 / 4294967296) | 0;
    var h = [0x67452301, 0xEFCDAB89 | 0, 0x98BADCFE | 0, 0x10325476, 0xC3D2E1F0 | 0];
    for (var j = 0; j < nw; j += 16) {
      var W = [], a = h[0], b = h[1], c = h[2], d = h[3], e = h[4];
      for (i = 0; i < 80; i++) {
        W[i] = i < 16 ? w[j + i] : rol(W[i - 3] ^ W[i - 8] ^ W[i - 14] ^ W[i - 16], 1);
        var f, k;
        if (i < 20) { f = (b & c) | (~b & d); k = 0x5A827999; } else if (i < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
        else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC | 0; } else { f = b ^ c ^ d; k = 0xCA62C1D6 | 0; }
        var t = (rol(a, 5) + f + e + k + W[i]) | 0; e = d; d = c; c = rol(b, 30); b = a; a = t;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0; h[4] = (h[4] + e) | 0;
    }
    var out = ''; h.forEach(function (v) { for (var k = 3; k >= 0; k--) { var by = (v >>> (k * 8)) & 255; out += (by < 16 ? '0' : '') + by.toString(16); } });
    return out;
  }
  function hex2bin(h) { var s = ''; for (var i = 0; i < h.length; i += 2) s += String.fromCharCode(parseInt(h.substr(i, 2), 16)); return s; }
  function hmac(H, key, msg) {
    if (key.length > 64) key = hex2bin(H(key));
    while (key.length < 64) key += '\x00';
    var ip = '', op = '';
    for (var i = 0; i < 64; i++) { ip += String.fromCharCode(key.charCodeAt(i) ^ 0x36); op += String.fromCharCode(key.charCodeAt(i) ^ 0x5c); }
    return H(op + hex2bin(H(ip + msg)));
  }
  function utf8(s) { return unescape(encodeURIComponent(s)); }
  function digest(algo, text, key) {
    var H = { md5: md5, sha1: sha1, sha256: sha256 };
    text = utf8(text); key = utf8(key || '');
    if (H[algo]) return H[algo](text);
    var m = /^hmac-(md5|sha1|sha256)$/.exec(algo);
    if (m) return hmac(H[m[1]], key, text);
    throw new Error('Hash type "' + algo + '" works on the live Google Sheets backend but not in demo mode.');
  }

  function LocalStore() {
    var db = null;
    try { db = JSON.parse(localStorage.getItem(DB_KEY) || 'null'); } catch (e) {}
    this.db = db || {};
  }
  LocalStore.prototype = {
    all: function (t) { return (this.db[t] = this.db[t] || []); },
    insert: function (t, r) { var c = {}; for (var k in r) c[k] = r[k]; this.all(t).push(c); this.save(); return c; },
    update: function (t, id, p) { var a = this.all(t); for (var i = 0; i < a.length; i++) if (String(a[i].id) === String(id)) { for (var k in p) a[i][k] = p[k]; } this.save(); },
    remove: function (t, id) { this.db[t] = this.all(t).filter(function (r) { return String(r.id) !== String(id); }); this.save(); },
    save: function () { try { localStorage.setItem(DB_KEY, JSON.stringify(this.db)); } catch (e) {} }
  };

  var env = {
    now: function () { return Date.now(); },
    hash: function (s) { return sha256(unescape(encodeURIComponent(s))); },
    digest: digest,
    rand: function (n) { var a = new Uint8Array(n), s = ''; (window.crypto || window.msCrypto).getRandomValues(a); for (var i = 0; i < n; i++) s += (a[i] % 36).toString(36); return s; },
    sendMail: function (to, subject) { if (window.console) console.log('[demo] email to ' + to + ': ' + subject); }
  };

  var seeded = false;
  function localCore() {
    // Re-read storage on every call so several tabs / iframes always see the same data.
    var store = new LocalStore();
    if (!seeded) { CB_Seed(store, env, { demo: true, adminPassword: 'admin123', adminEmail: 'admin@example.com' }); seeded = true; } // only fills empty tables
    return CB_Core(store, env);
  }

  var CB = window.CB = window.CB || {};
  CB.isLive = !!CFG.API_URL;
  CB.digest = digest;
  CB.token = function (t) {
    if (t === undefined) { try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
    try { if (t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); } catch (e) {}
  };
  CB.resetDemo = function () { try { localStorage.removeItem(DB_KEY); localStorage.removeItem(TOKEN_KEY); } catch (e) {} seeded = false; };
  CB.api = function (action, params) {
    params = params || {};
    var body = {}; for (var k in params) body[k] = params[k];
    body.action = action; body.token = CB.token();
    if (CB.isLive) {
      var send = function () { return fetch(CFG.API_URL, { method: 'POST', body: JSON.stringify(body), redirect: 'follow' }); };
      return send()
        .catch(function () { return new Promise(function (ok) { setTimeout(ok, 1500); }).then(send); })
        .catch(function () { throw new Error('Cannot reach the Google Sheets backend. If you just opened the /exec URL and Google showed an "unusual traffic" check, solve it there and reload. Otherwise make sure the Apps Script is deployed with Access: Anyone.'); })
        .then(function (r) { return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Google Sheets backend did not answer with data. Check the Apps Script deployment (Execute as: Me, Access: Anyone) and deploy a New version.'); } })
        .then(function (res) { if (!res.ok) throw new Error(res.error || 'Server error'); return res.data; });
    }
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        try { resolve(JSON.parse(JSON.stringify(localCore().handle(action, body)))); }
        catch (e) { reject(new Error(e.userMsg ? e.message : 'Error: ' + e.message)); }
      }, 60);
    });
  };
})();
