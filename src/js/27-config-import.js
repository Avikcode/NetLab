/* import a pasted running-config into the selected router/switch */
const NOOP2 = ['no ip address', 'ip classless', 'ip cef', 'no ip cef', 'ipv6 cef', 'no ipv6 cef', 'ip forward-protocol nd', 'no ip http server', 'ip http server', 'no ip http secure-server', 'ip http secure-server', 'boot-start-marker', 'boot-end-marker', 'license *', 'spanning-tree extend system-id', 'lldp run', 'no lldp run', 'service timestamps *', 'service password-encryption', 'no service password-recovery', 'no ip routing', 'ip subnet-zero', 'logging buffered *', 'memory-size *', 'multilink bundle-name *', 'mls *', 'vtp *', 'archive', 'redundancy', 'no ip source-route', 'no ip domain lookup', 'no ip gratuitous-arps'].map(s => s.split(' '));
NOOP.push(...NOOP2);
CMDS.push(...NOOP2);
const panel9 = panel;
panel = function() {
  panel9();
  const d = cur();
  if (!d || (d.t != 'rt' && d.t != 'sw')) return;
  const b = document.createElement('button');
  b.textContent = 'ייבוא הגדרות (הדבקת running-config)';
  b.onclick = () => modal('הדבקת running-config ל-' + d.name + ' (מ-show running-config)', '', 'החל על ההתקן', (ta) => {
    const raw = ta.value;
    if (!raw.trim()) return;
    const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(s => s && !/^(!|Building configuration|Current configuration|Using \d+ out of|version\s|end$|\^C)/i.test(s));
    snap();
    stop();
    modes[d.id] = {
      m: 'c',
      p: 0
    };
    const skipped = [];
    let ok = 0;
    for (const l of lines) {
      const n = (logs[d.id] || '').length;
      try {
        run(d, l)
      } catch (e) {
        skipped.push(l);
        continue
      }
      if (/% (Invalid|Incomplete|Ambiguous)/.test((logs[d.id] || '').slice(n))) skipped.push(l);
      else ok++
    }
    modes[d.id] = {
      m: '#',
      p: 0
    };
    out(d, '\n[ייבוא running-config: הוחלו ' + ok + ' שורות, דולגו ' + skipped.length + ']\n');
    save();
    draw();
    panel();
    ta.value = 'הוחלו ' + ok + ' שורות. דולגו ' + skipped.length + ' שורות שהסימולטור לא מכיר:\n\n' + skipped.join('\n')
  });
  $('#side').append(b)
};
