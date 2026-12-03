// WebMCP: the same five tools as https://mcp.rootfetch.com/mcp, registered in the page so an agent working
// inside the browser (Chrome's WebMCP origin trial, extensions, ChatGPT Desktop) can call them without
// connecting a server. They read rootfetch.com's own static data files, same-origin.
// Spec: https://webmachinelearning.github.io/webmcp/  Does nothing in browsers without document.modelContext.
(function () {
  var mc = (typeof document !== 'undefined' && document.modelContext) ||
    (typeof navigator !== 'undefined' && navigator.modelContext); // older trial builds
  if (!mc || typeof mc.registerTool !== 'function') return;

  var MAX = 1450; // Chrome's budget is about 1.5K characters per tool output
  var SOURCE = ' Source: RootFetch counts of registered domains in ICANN CZDS zone files, updated daily; most ' +
    'extensions are re-counted about every two weeks. Not .com or country codes such as .uk.';
  var READ = { readOnlyHint: true };

  function clip(s) { return s.length > MAX ? s.slice(0, MAX - 1) + '…' : s; }
  function args(a) {
    if (typeof a === 'string') { try { return JSON.parse(a); } catch (e) { return {}; } }
    return a || {};
  }
  function n(v) { return Number(v).toLocaleString('en-US'); }
  function pct(v, d) { return v == null ? 'n/a' : (v >= 0 ? '+' : '') + (v * 100).toFixed(d == null ? 1 : d) + '%'; }
  function int(v, def, lo, hi) {
    v = parseInt(v, 10);
    if (isNaN(v)) v = def;
    return Math.max(lo, Math.min(hi, v));
  }
  // ".XYZ", "xyz", "shop.example.top" or a Unicode IDN such as "сайт" -> ASCII TLD.
  function tldOf(input) {
    var t = String(input || '').trim().toLowerCase().replace(/^\*?\./, '');
    var parts = t.split('.').filter(Boolean);
    t = parts.length ? parts[parts.length - 1] : t;
    try { t = new URL('http://x.' + t).hostname.split('.').pop(); } catch (e) { /* keep as typed */ }
    return t;
  }

  var cache = {};
  function getJSON(path) {
    cache[path] = cache[path] || fetch(path).then(function (r) {
      if (!r.ok) throw new Error(path + ' answered ' + r.status);
      return r.json();
    });
    return cache[path].catch(function (e) { delete cache[path]; throw e; });
  }
  function profiles() { return getJSON('/data/tlds.json'); }
  function find(input) {
    var tld = tldOf(input);
    return profiles().then(function (d) {
      var hit = d.tlds.filter(function (p) { return p.tld === tld; })[0];
      if (!hit) throw new Error('.' + tld + ' is not one of the ' + d.tlds.length + ' extensions RootFetch tracks. ' +
        'Country codes such as .uk or .de do not publish zone files through ICANN, so they are not covered.');
      return hit;
    });
  }
  function weekly(p) { return p.latest_change ? p.latest_change.weekly_pct : null; }
  function growthText(p) {
    return p.latest_change ? pct(p.latest_change.weekly_pct, 2) + ' a week' : 'last counted ' + p.last_checked;
  }
  function fail(e) { return 'RootFetch could not answer: ' + (e && e.message ? e.message : e); }

  var tools = [
    {
      name: 'lookup_tld',
      description: 'Profile of one domain extension (TLD): registered domains, size rank, who runs it, when it launched, ' +
        'growth, unusual registration jumps and a data-based safety verdict. Accepts ".xyz", "xyz" or "example.xyz".' + SOURCE,
      inputSchema: {
        type: 'object',
        properties: { tld: { type: 'string', description: 'The extension, e.g. ".xyz", "bond" or "shop.example.top"' } },
        required: ['tld']
      },
      annotations: READ,
      execute: function (input) {
        return find(args(input).tld).then(function (p) {
          var lines = ['.' + p.name + (p.name !== p.tld ? ' (' + p.tld + ')' : '') + ': ' + n(p.domains) +
            ' registered domains on ' + p.last_checked + ', #' + p.rank + ' by size.',
            'Type: ' + p.kind + (p.operator ? ', run by ' + String(p.operator).replace(/\.$/, '') : '') +
            (p.delegated ? ', in the root zone since ' + p.delegated : '') + '.'];
          if (p.meaning) lines.push('Meaning: ' + p.meaning + '.');
          if (p.latest_change) lines.push('Latest change: ' + (p.latest_change.added >= 0 ? '+' : '') +
            n(p.latest_change.added) + ' domains over ' + p.latest_change.days + ' days (' + growthText(p) + ').');
          if (p.change_since_first_pct != null) lines.push('Since ' + p.first_checked + ': ' + pct(p.change_since_first_pct) + '.');
          lines.push('Safety: ' + p.safety, 'Details: ' + p.url);
          return clip(lines.join('\n'));
        }).catch(fail);
      }
    },
    {
      name: 'rank_tlds',
      description: 'Rank domain extensions by size or by growth at their latest check. Growth is per week so extensions ' +
        'checked days or weeks apart compare fairly.' + SOURCE,
      inputSchema: {
        type: 'object',
        properties: {
          by: { type: 'string', enum: ['largest', 'fastest_growing', 'fastest_shrinking', 'biggest_gains'],
            description: 'What to rank by (default largest)' },
          limit: { type: 'integer', minimum: 1, maximum: 50, description: 'How many to return, 1-50 (default 10)' },
          min_domains: { type: 'integer', minimum: 0,
            description: 'Ignore extensions smaller than this (default 10,000) so tiny ones do not dominate growth rankings' }
        }
      },
      annotations: READ,
      execute: function (input) {
        var a = args(input);
        var by = ['largest', 'fastest_growing', 'fastest_shrinking', 'biggest_gains'].indexOf(a.by) >= 0 ? a.by : 'largest';
        var limit = int(a.limit, 10, 1, 50), min = int(a.min_domains, 10000, 0, 1e12);
        return profiles().then(function (d) {
          var gain = function (p) { return p.latest_change ? p.latest_change.added * 7 / p.latest_change.days : 0; };
          var pool = d.tlds.filter(function (p) { return p.domains >= min; });
          if (by === 'largest') pool.sort(function (x, y) { return y.domains - x.domains; });
          else {
            pool = pool.filter(function (p) { return p.latest_change; });
            pool.sort(function (x, y) {
              return by === 'fastest_growing' ? weekly(y) - weekly(x)
                : by === 'fastest_shrinking' ? weekly(x) - weekly(y) : gain(y) - gain(x);
            });
          }
          var lines = [by.replace(/_/g, ' ') + ' (data as of ' + d.last_update + '):'];
          pool.slice(0, limit).forEach(function (p, i) {
            lines.push((i + 1) + '. .' + p.name + ': ' + n(p.domains) + ' domains, ' + growthText(p) +
              (by === 'biggest_gains' ? ' (' + n(Math.round(gain(p))) + ' a week)' : ''));
          });
          return clip(lines.join('\n'));
        }).catch(fail);
      }
    },
    {
      name: 'recent_jumps',
      description: 'Extensions that gained at least 1,000 domains and 5% or more within 21 days, newest first. Such bursts ' +
        'are often price promotions and sometimes bulk registrations for spam or phishing.' + SOURCE,
      inputSchema: {
        type: 'object',
        properties: {
          days: { type: 'integer', minimum: 1, maximum: 365, description: 'How far back to look, 1-365 (default 30)' },
          limit: { type: 'integer', minimum: 1, maximum: 50, description: 'How many to return, 1-50 (default 20)' }
        }
      },
      annotations: READ,
      execute: function (input) {
        var a = args(input), days = int(a.days, 30, 1, 365), limit = int(a.limit, 20, 1, 50);
        return getJSON('/data/spikes.json').then(function (d) {
          var all = d.spikes || [];
          var newest = all.reduce(function (m, j) { return j.date > m ? j.date : m; }, '');
          var cutoff = new Date(Date.parse(newest) - days * 864e5).toISOString().slice(0, 10);
          var rows = all.filter(function (j) { return j.date > cutoff; }).slice(0, limit);
          if (!rows.length) return 'No unusual jumps in the ' + days + ' days before ' + newest + '.';
          return clip(rows.map(function (j) {
            return j.date + ' .' + j.tld + ': ' + pct(j.pct) + ' (+' + n(j.added) + ' to ' + n(j.count) + ') in ' +
              j.gap_days + ' days' + (j.severity ? ', ' + j.severity : '') + (j.known_abuse ? ', named in abuse reports' : '');
          }).join('\n'));
        }).catch(fail);
      }
    },
    {
      name: 'compare_tlds',
      description: 'Side-by-side size, growth, operator and safety for 2 to 10 domain extensions.' + SOURCE,
      inputSchema: {
        type: 'object',
        properties: {
          tlds: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 10,
            description: 'The extensions to compare, e.g. [".xyz", ".top", ".shop"]' }
        },
        required: ['tlds']
      },
      annotations: READ,
      execute: function (input) {
        var list = args(input).tlds;
        if (typeof list === 'string') list = list.split(/[\s,]+/);
        list = (list || []).filter(Boolean).slice(0, 10);
        if (list.length < 2) return 'Give at least two extensions to compare.';
        return Promise.all(list.map(find)).then(function (found) {
          return clip(found.map(function (p) {
            return '.' + p.name + ': ' + n(p.domains) + ' domains (#' + p.rank + '), ' + growthText(p) + ', ' +
              (p.operator ? String(p.operator).replace(/\.$/, '') : 'unknown operator') + '. ' + p.safety;
          }).join('\n'));
        }).catch(fail);
      }
    },
    {
      name: 'tld_history',
      description: 'Every recorded domain count for one extension, oldest first, from RootFetch\'s daily zone-file checks.' + SOURCE,
      inputSchema: {
        type: 'object',
        properties: { tld: { type: 'string', description: 'The extension, e.g. ".dev" or "dev"' } },
        required: ['tld']
      },
      annotations: READ,
      execute: function (input) {
        return find(args(input).tld).then(function (p) {
          return fetch('/data/tld/' + p.tld + '.csv').then(function (r) {
            if (!r.ok) throw new Error('history for .' + p.tld + ' answered ' + r.status);
            return r.text();
          }).then(function (csv) {
            var rows = csv.trim().split('\n').slice(1).map(function (line) {
              var c = line.split(','); return c[0] + ': ' + n(c[2]);
            });
            var head = '.' + p.name + ', ' + rows.length + ' checks (' + p.url + '):\n';
            var body = rows.join('\n');
            // Keep the newest checks when the list is too long for the output budget.
            if ((head + body).length > MAX) {
              var keep = [];
              for (var i = rows.length - 1, len = head.length + 40; i >= 0 && len + rows[i].length + 1 < MAX; i--) {
                keep.unshift(rows[i]); len += rows[i].length + 1;
              }
              body = '(' + (rows.length - keep.length) + ' older checks omitted; full history at /data/tld/' +
                p.tld + '.csv)\n' + keep.join('\n');
            }
            return clip(head + body);
          });
        }).catch(fail);
      }
    }
  ];

  tools.forEach(function (t) {
    try {
      Promise.resolve(mc.registerTool(t)).catch(function () {});
    } catch (e) { /* a browser that rejects one tool still gets the others */ }
  });
})();
