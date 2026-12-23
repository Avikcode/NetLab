**English** · [עברית](README.he.md)

# 🌐 NetLab

**A free network simulator for learning CCNA.** Build a network, type commands just like on real Cisco gear, and learn step by step with lessons and auto-checked exercises. One HTML file: no install, no account, works offline.

> NetLab is an independent, non-commercial learning project. It is not affiliated with, endorsed by, or sponsored by Cisco Systems, Inc.

![CCNA](https://img.shields.io/badge/CCNA-200--301-1BA0D7?style=flat-square)
![Single file](https://img.shields.io/badge/HTML%20%2B%20JS-single%20file-E34F26?style=flat-square)
![Mac](https://img.shields.io/badge/Mac-app-000000?style=flat-square&logo=apple)
![Windows](https://img.shields.io/badge/Windows-app-0078D6?style=flat-square)
![Languages](https://img.shields.io/badge/English%20%7C%20עברית-2fbf71?style=flat-square)

![NetLab: a network, the IOS terminal and the device panel](docs/img/lab.png)

## ✨ Features

| | |
|---|---|
| 🖥️ **Lab** | PCs, laptops, printers, servers, 2960 switches, 3560 / 3650 L3 switches, 1941 / 2901 / 2911 / 4321 / 4331 routers. Drag them in, connect cables, and start configuring. |
| ⌨️ **Cisco-like CLI** | `>` `#` `(config)` modes, abbreviations (`sh ip int br`), Tab completion, `?` help, real IOS error messages, `show run`, `copy run start`. |
| 📦 **Simulation** | Watch a packet cross the network: ARP, a new MAC at every router, TTL, and the VLAN tag on a trunk. |
| 🎓 **Learning** | 29 lessons by topic, 35 exercises with automatic checking and a score, a big summary lab, 16 "Find the fault" scenarios (plus a two-fault hard mode), a timed practice exam with 135 questions, a readiness map for the 6 CCNA domains, spaced-repetition flashcards, and a Subnetting calculator and quiz. |
| 🧑‍🏫 **For teachers** | Turn any lab into an exercise: add tasks with automatic checks and send students one link that opens in the browser. |
| 📋 **Paste a config** | Paste `show running-config` from a real device or Packet Tracer and the router or switch is configured for you. |
| 🔗 **Sharing** | Send a lab as a `netlab://` link, or save a `.netlab` file that opens with a double-click. |
| 💾 **Saving** | Auto-save in the browser, and in the app also to a folder you choose. |
| 🌐 **English / Hebrew** | ⚙ Settings → Language. The first time, the language follows your browser. |

### CCNA topics covered

- **Switching:** VLANs, trunks and native VLAN, DTP, STP / Rapid PVST+ (PortFast, BPDU Guard), EtherChannel (LACP / PAgP), Port Security, DHCP Snooping, DAI
- **Routing:** static (including floating and default routes), OSPF (areas, stub/NSSA, virtual links, DR/BDR, cost, network types, redistribution, authentication), RIP, EIGRP, router-on-a-stick, L3 switch with SVIs and routed ports
- **Interfaces:** speed and duplex (auto-negotiation, duplex and speed mismatch), error counters (CRC, runts, collisions), `clear counters`
- **IP services:** DHCP (server and relay), DNS, NAT / PAT / static NAT, HSRP, NTP, Syslog, CDP / LLDP
- **Full CCNA command set:** more than 1,300 commands accepted with real IOS syntax, errors and `show` output
- **PC command prompt:** Windows-style `ipconfig /all`, `ping -n`, `tracert`, `nslookup`, `netstat`, `route print` and more
- **Security:** ACLs (standard, extended, named, IPv6, with ports and match counters), passwords, SSH and Telnet between devices
- **IPv6:** addressing, EUI-64, link-local, static routes (next hop, exit interface, floating), OSPFv3 (router ID, neighbors, routes), SLAAC on PCs
- **Theory lessons (no lab):** SNMP, TFTP / FTP, AAA with RADIUS and TACACS+, wireless (standards, channels, WLC, WPA2/WPA3), automation (SDN, REST, JSON, Ansible)

## 🎓 Learning

<table>
<tr>
<td><img src="docs/img/lessons.png" alt="The list of lessons"></td>
<td><img src="docs/img/lesson.png" alt="A lesson with a quiz"></td>
</tr>
<tr>
<td align="center">Lessons by topic</td>
<td align="center">Explanation, key commands, common mistakes and a quiz</td>
</tr>
</table>

![An exercise with tasks and checking](docs/img/exercise.png)

- **Lessons:** from the basics (OSI, addressing, subnetting) to OSPF, NAT and IPv6. Each lesson has a command table, common mistakes, an exam tip, a short quiz and a link to a hands-on exercise.
- **Exercises:** each one builds a ready network and gives you tasks. Click "Check" to get ✓ or ✗ per task, with a hint and the full solution.
- **Find the fault:** a network that worked, and someone changed one thing. Find and fix it with `show`, `ping` and the simulation. In hard mode two things were changed.
- **Practice exam:** a short (20 questions, 25 minutes) or full (50 questions, 60 minutes) exam, with a timer, mark-for-review, a score, a breakdown by topic and an explanation for every mistake.
- **Summary lab:** one network that combines VLANs, router-on-a-stick, DHCP, OSPF with a default route, and NAT.
- **Subnetting:** a calculator and a quiz.

> In all exercises the default gateway is the last address in the network (for example `192.168.1.254`).

## 🚀 Getting started

**Try it online, nothing to install: [avikcode.github.io/NetLab](https://avikcode.github.io/NetLab/)**

**Or download from the [Releases page](https://github.com/Avikcode/NetLab/releases/latest):**

| Where | File | How |
|---|---|---|
| 🍎 **Mac** (Apple Silicon: M1 and later) | `NetLab-Mac.zip` | Unzip and drag `NetLab.app` to Applications. The app is not signed by Apple, so the first time: right-click it → **Open** → **Open**. |
| 🪟 **Windows** (64-bit) | `NetLab-Windows.zip` | Unzip and run `NetLab.exe`. If Windows SmartScreen appears: **More info** → **Run anyway**. |
| 🌍 **Browser** (any computer) | [Open the link](https://avikcode.github.io/NetLab/) | Works in Chrome, Safari and Edge. Nothing to download, always the newest version. |

> 💡 Save the HTML file to a folder first and open it from there, not directly from WhatsApp or Telegram.

To build the desktop app yourself: `desktop/build.sh` (needs Node.js).

> 💡 Save the HTML file to a folder first and open it from Finder / Explorer in a browser, rather than opening it straight from a chat app.

## 🛠️ Development

The code lives in `src/`, and a small script joins it into one HTML file:

```bash
python3 build.py                 # builds NetLab.html from src/
python3 build.py --check         # checks that NetLab.html is up to date
python3 build.py --i18n-missing  # Hebrew strings that have no English yet
```

```
NetLab/
├── NetLab.html        ← the finished app (generated; do not edit by hand)
├── build.py           ← joins src/ into one file
├── i18n.py            ← Hebrew / English at build time
├── src/
│   ├── index.html     ← page skeleton
│   ├── styles.css     ← base styles
│   ├── i18n/en.json   ← the English text
│   └── js/            ← one file per topic, in number order (NN-name.js / .css)
├── tests/             ← tests in a real browser (Playwright)
├── desktop/           ← Mac / Windows app (Electron)
└── docs/img/          ← README images
```

### Languages

The source is written in Hebrew. At build time every Hebrew string is wrapped so it can be shown in English, and the English text lives in `src/i18n/en.json` (`{"Hebrew": "English"}`). A new string with no English yet is reported by the build and falls back to Hebrew.

### Tests

```bash
pip install playwright && playwright install chromium
cd tests && ./run_all.sh        # both languages (./run_all.sh he or en for one)
```

- `fz.py`: 500 random actions, must finish with no errors.
- `lay.py`: no overlapping labels and ports.
- `learn3.py`: every exercise fails before its solution and passes after it.
- `lessons.py`: all lessons, quizzes and exercise links.
- `langswitch.py`: the language switch.

### Built with Claude Code

This project was built with [Claude Code](https://claude.com/claude-code). `CLAUDE.md` describes the structure and the working rules (Cisco-accurate output, test in a real browser after every change).

## 📌 Limitations

- No wireless. VPN/GRE, QoS, BGP, AAA servers, 802.1X, MST and VTP commands are accepted and shown in the configuration, but not simulated.
- Encrypted Packet Tracer `.pkt` files cannot be opened.
- It is a learning simulator, not an IOS emulator: commands and output are built to look like Cisco, but not every command exists.

## ⚖️ Disclaimer

NetLab is an independent, non-commercial educational project created by a CCNA student. It is **not affiliated with, endorsed by, or sponsored by Cisco Systems, Inc.**

Cisco, CCNA, Cisco IOS and Packet Tracer are trademarks or registered trademarks of Cisco Systems, Inc. and/or its affiliates in the United States and other countries. They are mentioned here only to describe what the simulator helps you learn. NetLab contains no Cisco software, code, images or IOS files: all command behavior and output were written from scratch to imitate publicly documented behavior for learning purposes.
