/* ===== CLI layers =====
 * Each CLI function is built from a core function plus a list of layers.
 * A layer is function(...args, next): it handles what it knows and passes
 * everything else on with next(...args).
 *
 * THE ORDER OF EACH LIST IS THE PRIORITY: the first layer in a list sees
 * the input first. A new layer usually goes at the top of its list.
 * (The order matches the order in which the features were originally added.)
 */
function layers(core, outerFirst) {
  return outerFirst.reduceRight((inner, layer) => (...a) => layer(...a, inner), core);
}

/* extra: commands that change state or print output, by topic */
var extra = layers(cmdCore, [
  cmdHardware,
  cmdBadAddress,
  cmdHost,
  cmdTable,
  cmdTableDrop,
  cmdOspf,
  cmdRoutedPort,
  cmdDhcpMore,
  cmdNoFixes,
  cmdLinkErrors,
  cmdIpv6Full,
  cmdPortSecShow,
  cmdBasicsMore,
  cmdEtherchannelView,
  cmdCcnaExtras,
  cmdNameResolution,
  cmdRoutingRib,
  cmdRemoteSessions,
  cmdFiltersCdpSnooping,
  cmdNatTableExtPing,
  cmdBandwidth,
  cmdPvst,
  cmdArp,
  cmdVlan,
  cmdNatPool,
  cmdTracerouteNamedAcl,
  cmdShowCommands,
  cmdNtpSyslog,
  cmdIpv6,
  cmdHsrp,
  cmdL3StpEtherchannel,
  cmdAclNat,
  cmdSecurity,
  cmdIosBasics,
]);

/* config: running-config lines */
var config = layers(cfgCore, [
  cfgHardware,
  cfgTable,
  cfgCcnaMore,
  cfgOspf,
  cfgRoutedPort,
  cfgIpv6Full,
  cfgCcnaExtras,
  cfgNameResolution,
  cfgRoutingRib,
  cfgRemoteSessions,
  cfgFiltersCdpSnooping,
  cfgNatTableExtPing,
  cfgMergeIfaces,
  cfgPvst,
  cfgVlan,
  cfgNatPool,
  cfgShowCommands,
  cfgNtpSyslog,
  cfgHsrp,
  cfgAclNat,
  cfgSecurity,
]);

/* run: whole-line processing: filters, sessions, validation, ping */
var run = layers(runCore, [
  runAsk,
  runHints,
  runEcho,
  runHost,
  runAlias,
  runRemoteSessions,
  runFiltersCdpSnooping,
  runNatTableExtPing,
  runArp,
  runReviewRound,
  runPingHints,
  runCiscoErrors,
  runAbbrevPingStats,
]);

/* helpModes: which CLI mode a command belongs to (for ?) */
var helpModes = layers(helpModesCore, [
  helpModesTable,
  helpModesOspf,
  helpModesCcnaExtras,
  helpModesNameResolution,
  helpModesRoutingRib,
  helpModesRemoteSessions,
  helpModesFiltersCdpSnooping,
]);

/* helpOK: which device type supports a command (for ?) */
var helpOK = layers(helpOKCore, [
  helpOKTable,
  helpOKOspf,
  helpOKCcnaExtras,
  helpOKRoutingRib,
  helpOKRemoteSessions,
  helpOKFiltersCdpSnooping,
]);

/* promptText: the CLI prompt */
var promptText = layers(promptCore, [
  promptTable,
  promptCcnaExtras,
  promptRemoteSessions,
  promptNatTableExtPing,
]);
