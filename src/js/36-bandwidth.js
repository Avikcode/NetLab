/* ===== interface bandwidth, prefix length, merging of interface blocks in the running-config ===== */
const maskLen = m => {
  let n = num(m) >>> 0,
    c = 0;
  while (n & 0x80000000) {
    c++;
    n = (n << 1) >>> 0
  }
  return c
};

CMDS.push(['bandwidth', '*'], ['no', 'bandwidth']);
for (let i = NOOP.length - 1; i >= 0; i--)
  if (/^bandwidth/.test(NOOP[i].join(' '))) NOOP.splice(i, 1);
/* layer of extra() - priority order: 90-layers.js */
function cmdBandwidth(d, c, m, say, next) {
  if (!isRtr(d) || m.ask || m.m != 'i') return next(d, c, m, say);
  const r = c.match(/^(no\s+)?bandwidth(?:\s+(\d+))?$/i);
  if (!r || !r[1] && !r[2]) return next(d, c, m, say);
  if (!r[1] && (+r[2] < 1 || +r[2] > 10000000)) {
    say("% Invalid input detected at '^' marker.");
    return true
  }
  snap();
  d.bw = d.bw || {};
  ifKeys(m).forEach(k => {
    if (r[1]) delete d.bw[k];
    else d.bw[k] = +r[2]
  });
  save();
  draw();
  return true
}
/* layer of config() - priority order: 90-layers.js: the interface lines of OSPF and bandwidth are added in cfgOspf */
function cfgMergeIfaces(d, next) {
  return mergeIfaces(next(d))
}

function mergeIfaces(t) {
  const L = t.split('\n'),
    blocks = [];
  L.forEach(l => {
    if (l.startsWith(' ') && blocks.length) blocks.at(-1).body.push(l);
    else blocks.push({
      h: l,
      body: []
    })
  });
  const seen = {},
    out = [];
  blocks.forEach(b => {
    if (/^interface /.test(b.h)) {
      if (seen[b.h]) {
        b.body.forEach(x => {
          if (!seen[b.h].body.includes(x)) seen[b.h].body.push(x)
        });
        return
      }
      seen[b.h] = b
    }
    out.push(b)
  });
  return out.map(b => [b.h, ...b.body].join('\n')).join('\n')
}
