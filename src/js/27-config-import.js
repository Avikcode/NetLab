/* import a pasted running-config into the selected router/switch */
const NOOP2 = ['no ip address', 'ip classless', 'ip cef', 'no ip cef', 'ipv6 cef', 'no ipv6 cef', 'ip forward-protocol nd', 'no ip http server', 'ip http server', 'no ip http secure-server', 'ip http secure-server', 'boot-start-marker', 'boot-end-marker', 'license *', 'spanning-tree extend system-id', 'lldp run', 'no lldp run', 'service timestamps *', 'no service password-recovery', 'no ip routing', 'ip subnet-zero', 'logging buffered *', 'memory-size *', 'multilink bundle-name *', 'mls *', 'vtp *', 'archive', 'redundancy', 'no ip source-route', 'no ip domain lookup', 'no ip gratuitous-arps'].map(s => s.split(' '));
NOOP.push(...NOOP2);
CMDS.push(...NOOP2);
const panel9 = panel;
panel = function() {
  panel9();
  const d = cur();
  if (!d || (d.t != 'rt' && d.t != 'sw')) return;
  const b = document.createElement('button');
  b.textContent = 'ייבוא הגדרות (הדבקת running-config)';
  b.onclick = () => cfgPasteBox(d); // 62-paste-config.js
  $('#side').append(b)
};
