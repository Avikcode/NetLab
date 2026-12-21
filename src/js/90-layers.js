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
  cmdDhcpMore,
  cmdNoFixes,
  cmdLinkErrors,
  cmdIpv6Full,
  cmdPortSecShow,
  cmdBasicsMore,
  cmdOspfMore,
  cmdEtherchannelView,
  cmdCcnaExtras,
  cmdNameResolution,
  cmdRoutingRib,
  cmdRemoteSessions,
  cmdFiltersCdpSnooping,
  cmdNatTableExtPing,
  cmdOspfDr,
  cmdPvst,
  cmdArp,
  cmdVlan,
  cmdNatPoolOspfCost,
  cmdTracerouteNamedAcl,
  cmdShowCommands,
  cmdNtpSyslog,
  cmdIpv6,
  cmdOspfHsrp,
  cmdL3StpEtherchannel,
  cmdAclNat,
  cmdSecurity,
  cmdIosBasics,
]);

/* config: running-config lines */
var config = layers(cfgCore, [
  cfgIpv6Full,
  cfgOspfMore,
  cfgCcnaExtras,
  cfgNameResolution,
  cfgRoutingRib,
  cfgRemoteSessions,
  cfgFiltersCdpSnooping,
  cfgNatTableExtPing,
  cfgOspfDr,
  cfgPvst,
  cfgVlan,
  cfgNatPoolOspfCost,
  cfgShowCommands,
  cfgNtpSyslog,
  cfgOspfHsrp,
  cfgAclNat,
  cfgSecurity,
]);

/* run: whole-line processing: filters, sessions, validation, ping */
var run = layers(runCore, [
  runEcho,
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
  helpModesCcnaExtras,
  helpModesNameResolution,
  helpModesRoutingRib,
  helpModesRemoteSessions,
  helpModesFiltersCdpSnooping,
]);

/* helpOK: which device type supports a command (for ?) */
var helpOK = layers(helpOKCore, [
  helpOKCcnaExtras,
  helpOKRoutingRib,
  helpOKRemoteSessions,
  helpOKFiltersCdpSnooping,
]);

/* promptText: the CLI prompt */
var promptText = layers(promptCore, [
  promptCcnaExtras,
  promptRemoteSessions,
  promptNatTableExtPing,
]);
