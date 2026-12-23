/* Paste a show running-config (real Cisco or Packet Tracer) of one or more devices.
   cfgSplit: text -> one part per device; cfgPlan: part -> the commands to run on a device
   (interface names mapped to the ports this device has); cfgApply runs them and reports. */
const CP_IF = /\b(TenGigabitEthernet|GigabitEthernet|FastEthernet|Ethernet|Gig|Fas|Gi|Fa|Te|Eth|g|f|e) ?(\d+(?:\/\d+){1,2})(\.\d+)?(?![\d\/.])/gi;
const CP_KIND = k => /^f/i.test(k) ? 'Fa' : /^g/i.test(k) ? 'Gi' : /^t/i.test(k) ? 'Te' : 'Et';
/* lines that only a show command prints, or that change nothing here */
const CP_DROP = /^(!.*|Building configuration.*|Current configuration.*|Using \d+ out of.*|Last configuration change.*|NVRAM config.*|version\s.*|end|exit|\^C|en|enable|conf(igure)?( t(erminal)?)?|sh(ow)?\s+(run|start).*|--More--.*)$/i;
/* a hashed or encrypted password cannot be turned back into the real one */
const CP_HASH = /\b(?:secret|password|key-string|authentication-key)\s+(?:[45789]\s+\S+|\$\d\$\S+)/i;

function cfgSplit(text) {
  const parts = [];
  let cur_ = null;
  const fresh = () => { cur_ = { name: '', lines: [] }; parts.push(cur_) };
  const L = String(text).replace(/\u0008/g, '').replace(/ ?--More-- ?/g, '').split(/\r?\n/);
  for (let i = 0; i < L.length; i++) {
    let s = L[i].replace(/\s+$/, ''), t = s.trim();
    /* a prompt in front: "R1#show run" / "R1(config-if)#ip address ..." */
    const pr = s.match(/^[A-Za-z][\w.-]{0,62}(\([\w-]+\))?[#>]\s*(.*)$/);
    if (pr) { t = pr[2].trim(); s = (pr[1] && !/^\(config\)$/.test(pr[1]) ? ' ' : '') + t }
    if (!t) continue;
    if (/^(Building configuration|Current configuration|version \d)/i.test(t) && cur_?.name) fresh();
    const h = t.match(/^hostname\s+(\S+)$/i);
    if (h && cur_?.name) fresh();
    if (!cur_) fresh();
    if (h) { cur_.name = h[1]; continue }
    const b = t.match(/^banner\s+(\S+)\s+(\^C|\S)(.*)$/i);
    if (b) {
      let txt = b[3];
      while (!txt.includes(b[2]) && i < L.length - 1) txt += ' ' + L[++i].trim();
      if (/^motd$/i.test(b[1])) cur_.lines.push('banner motd #' + txt.split(b[2])[0].replace(/#/g, '*').replace(/\s+/g, ' ').trim() + '#');
      continue
    }
    if (/^crypto pki/i.test(t)) { while (i < L.length - 1 && /^\s/.test(L[i + 1])) i++; continue }
    if (!CP_DROP.test(t)) cur_.lines.push(s.match(/^\s/) ? ' ' + t : t)
  }
  return parts.filter(p => p.name || p.lines.length)
}
/* which device is it? */
function cfgKind(p) {
  const t = p.lines.map(x => x.trim()).join('\n');
  /* Packet Tracer routers print "spanning-tree mode pvst" and Vlan1 too, so those prove nothing */
  const sw = /^(switchport|spanning-tree portfast|channel-group|ip default-gateway|vlan \d)/m.test(t) || !/^(interface \w+?\d\S*\.\d|interface serial|router |ip nat|encapsulation)/mi.test(t) && /^interface (range )?\w+?(0\/|1\/0\/)([4-9]|\d\d)\b/mi.test(t);
  if (sw) return { t: 'sw', model: /^(ip routing|no switchport)$/m.test(t) ? (/^switchport trunk encapsulation/m.test(t) ? '3560' : '3650') : /^switchport trunk encapsulation/m.test(t) ? '3560' : '2960' };
  return { t: 'rt', model: /^int\w* g\D*0\/0\/\d/mi.test(t) ? '4321' : '2911' }
}
/* header + indented lines; text that lost its indentation is grouped by the known headers */
function cfgBlocks(lines) {
  const ind = lines.some(l => l[0] == ' '), out = [];
  const head = /^(interface|int|router|line|vlan \d|ip dhcp pool|ip access-list|ipv6 router)\b/i;
  const glob = /^(hostname|ip route|ipv6 route|ipv6 unicast|access-list|ip nat (inside|outside) source|ip nat pool|ip dhcp (excluded|snooping)|username|enable|banner|service|no ip (domain|http)|ip (domain|ssh|routing|default-gateway|classless|cef)|spanning-tree (mode|vlan|extend)|ntp|logging (host|trap|\d)|cdp run|lldp run|crypto|snmp-server)/i;
  let cur_ = null;
  for (const l of lines) {
    const t = l.trim();
    if (ind ? l[0] == ' ' : cur_ && !head.test(t) && !glob.test(t)) { if (cur_) cur_.sub.push(t); else out.push({ h: t, sub: [] }) }
    else { const b = { h: t, sub: [] }; out.push(b); cur_ = ind || head.test(t) ? b : null }
  }
  return out
}
function cfgPlan(p, d) {
  const blocks = cfgBlocks(p.lines), map = {}, used = new Set(), moved = [];
  const isIf = b => /^int(erface)?\s/i.test(b.h) && !/\brange\b/i.test(b.h);
  const names = b => [...b.h.matchAll(CP_IF)].map(m => CP_KIND(m[1]) + m[2]);
  const real = s => s.some(x => !/^(no ip address|no shutdown|shutdown|duplex auto|speed auto)$/i.test(x));
  const take = n => {
    if (n in map) return;
    const last = +n.match(/\d+$/)[0], want = d.t == 'sw' ? last - 1 : last, N = ports(d);
    let j = want >= 0 && want < N && !used.has(want) ? want : -1;
    if (j < 0) for (let k = d.t == 'sw' ? N - 1 : 0; k >= 0 && k < N; k += d.t == 'sw' ? -1 : 1) if (!used.has(k)) { j = k; break }
    map[n] = j;
    if (j >= 0) { used.add(j); if (j != want) moved.push([n, pname(d, j)]) }
  };
  /* interfaces with real settings get their port first, then the empty ones */
  blocks.filter(b => isIf(b) && real(b.sub)).flatMap(names).forEach(take);
  blocks.filter(b => isIf(b) && !real(b.sub) && d.t == 'rt').flatMap(names).forEach(take);
  const conv = s => s.replace(CP_IF, (m, k, num_, sub) => {
    const n = CP_KIND(k) + num_;
    if (!(n in map)) { const j = +num_.match(/\d+$/)[0] - (d.t == 'sw' ? 1 : 0); return j >= 0 && j < ports(d) ? pname(d, j) + (sub || '') : m }
    return map[n] < 0 ? m : pname(d, map[n]) + (sub || '')
  }).replace(/\b(secret|password) 0 /i, '$1 ');
  const plan = [], skipped = [], hashed = [];
  for (const b of blocks) {
    if (isIf(b)) {
      const n = names(b)[0];
      if (n && map[n] < 0) { if (real(b.sub)) skipped.push(b.h); continue }
      if (d.t == 'sw' && n && !real(b.sub) && !b.sub.some(x => /^shutdown$/i.test(x))) continue;
    }
    if (CP_HASH.test(b.h)) { hashed.push(b.h.replace(CP_HASH, m => m.split(/\s+/)[0] + ' ...')); continue }
    const sub = b.sub.filter(x => CP_HASH.test(x) ? (hashed.push(b.h + ': ' + x.split(/\s+/)[0]), false) : true).map(conv);
    /* show run never prints "no shutdown": an interface without "shutdown" is on */
    if (d.t == 'rt' && isIf(b) && names(b).length && !/\.\d+$/.test(b.h) && !sub.some(x => /^(no )?shut(down)?$/i.test(x))) sub.push('no shutdown');
    plan.push({ h: conv(b.h), h0: b.h, sub })
  }
  return { plan, skipped, hashed, moved }
}
function cfgApply(p, d) {
  const { plan, skipped, hashed, moved } = cfgPlan(p, d);
  let ok = 0;
  const go1 = l => {
    const n = (logs[d.id] || '').length;
    try { run(d, l) } catch (e) { return false }
    return !/% ?(Invalid|Incomplete|Ambiguous|Unrecognized)/.test((logs[d.id] || '').slice(n))
  };
  stop();
  if (p.name) d.name = p.name;
  for (const b of plan) {
    modes[d.id] = { m: 'c', p: 0 };
    if (!go1(b.h)) { skipped.push(b.h0 + (b.sub.length ? ' (+' + b.sub.length + ')' : '')); continue }
    ok++;
    for (const l of b.sub) go1(l) ? ok++ : skipped.push(b.h0 + ': ' + l)
  }
  modes[d.id] = { m: '#', p: 0 };
  out(d, '\n[ייבוא running-config: הוחלו ' + ok + ' שורות, דולגו ' + skipped.length + ']\n');
  return { ok, skipped, hashed, moved }
}
/* new devices whose interfaces share a network that nobody else is in: put the cable between them */
function cfgCables(devs) {
  const by = {}, free_ = (d, p) => !S.l.some(l => l.a == d.id && l.ap == p || l.b == d.id && l.bp == p);
  devs.forEach(d => d.if.forEach((f, p) => { if (f && num(f.ip) != null && num(f.mask) != null && p < ports(d)) { const k = ((num(f.ip) & num(f.mask)) >>> 0) + '/' + f.mask; (by[k] = by[k] || []).push([d, p]) } }));
  let n = 0;
  Object.values(by).forEach(L => {
    if (L.length != 2 || L[0][0] == L[1][0] || !L.every(([d, p]) => free_(d, p))) return;
    S.l.push({ a: L[0][0].id, ap: L[0][1], b: L[1][0].id, bp: L[1][1] }); n++
  });
  return n
}
function cfgPasteBox(dev0) {
  const m = sharedBox('הדבקת הגדרות (show running-config)', `
<div class="shtip">מדביקים כאן את הפלט של <code dir="ltr">show running-config</code> מנתב או מסוויץ', אמיתי או מ-Packet Tracer. אפשר להדביק כמה מכשירים אחד אחרי השני.</div>
<textarea id="cptx" dir="ltr" rows="11" spellcheck="false" placeholder="hostname R1&#10;!&#10;interface GigabitEthernet0/0&#10; ip address 192.168.1.254 255.255.255.0"></textarea>
<div id="cplist"></div>
<div class="shrow"><button id="cpgo" class="pri" disabled>החלת ההגדרות</button><span id="cpmsg" class="shtip"></span></div>`);
  const ta = m.querySelector('#cptx'), list = m.querySelector('#cplist'), go_ = m.querySelector('#cpgo');
  const kindName = { rt: 'נתב', sw: 'סוויץ\'' };
  let parts = [];
  const read = () => {
    parts = cfgSplit(ta.value);
    const devs = S.d.filter(d => d.t == 'rt' || d.t == 'sw');
    list.innerHTML = parts.map((p, i) => {
      const k = cfgKind(p), same_ = devs.find(d => d.name == p.name && d.t == k.t), pick_ = dev0 && parts.length == 1 ? dev0 : same_;
      return `<label class="cprow"><span><b dir="ltr">${esc(p.name || '?')}</b> <small>${kindName[k.t]} · ${p.lines.length} שורות</small></span><select data-i="${i}"><option value="">מכשיר חדש (${kindName[k.t]} ${k.model})</option>${devs.map(d => `<option value="${d.id}"${d == pick_ ? ' selected' : ''}>${esc(d.name)}</option>`).join('')}</select></label>`
    }).join('');
    go_.disabled = !parts.length
  };
  ta.oninput = read;
  ta.focus();
  go_.onclick = () => {
    const targets = [...list.querySelectorAll('select')].map(s => s.value), before = JSON.stringify(S), hist0 = hist.slice(), made = [], rep = [];
    parts.forEach((p, i) => {
      let d = targets[i] ? dev(+targets[i]) : null;
      if (!d) {
        const k = cfgKind(p), n = made.length;
        d = make(k.t, 260 + n % 3 * 240, 170 + Math.floor(n / 3) * 170 + (S.d.length > n ? 60 : 0));
        d.model = k.model;
        if (p.name) d.name = p.name;
        made.push(d)
      }
      rep.push([d, cfgApply(p, d)])
    });
    const cables = made.length > 1 ? cfgCables(made) : 0;
    hist = hist0.concat(before).slice(-80); // one undo step for the whole paste
    save(); draw(); panel();
    list.innerHTML = rep.map(([d, r]) => `<div class="cprep"><b dir="ltr">${esc(d.name)}</b>: <span class="good">הוחלו ${r.ok} שורות ✓</span>` +
      (r.moved.length ? `<div>יציאות שקיבלו מספר אחר: ${r.moved.map(([a, b]) => `<bdi dir="ltr">${esc(a)} → ${esc(b)}</bdi>`).join(', ')}</div>` : '') +
      (r.hashed.length ? `<div>סיסמאות מוצפנות לא ניתן להעתיק. הגדירו אותן שוב: <bdi dir="ltr">${esc(r.hashed.join(', '))}</bdi></div>` : '') +
      (r.skipped.length ? `<details><summary>${r.skipped.length} שורות לא נתמכות בסימולטור</summary><pre dir="ltr">${esc(r.skipped.join('\n'))}</pre></details>` : '') + '</div>').join('') +
      `<div class="shtip">${cables ? `כבלים שחוברו לבד בין מכשירים באותה רשת: ${cables}. ` : ''}${made.length ? 'כבלים לא מופיעים ב-show run, אז את השאר מחברים ביד.' : ''} אפשר לבטל עם Ctrl+Z.</div>`;
    m.querySelector('#cpmsg').textContent = '';
    ta.hidden = true;
    go_.textContent = 'סיום';
    go_.onclick = () => m.remove()
  }
}
/* the import window can also take a pasted configuration */
const openLinkBox62 = openLinkBox;
openLinkBox = async function (pre, fromClip) {
  await openLinkBox62(pre, fromClip);
  const m = document.getElementById('sharebox');
  if (!m || pre || m.querySelector('#opcfg')) return;
  m.querySelector('.shb').insertAdjacentHTML('beforeend', '<div class="shsec"><div class="shl">יש לכם הגדרות של נתב או סוויץ\'?</div><button id="opcfg">הדבקת show running-config...</button></div>');
  m.querySelector('#opcfg').onclick = () => cfgPasteBox()
};
