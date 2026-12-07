<?xml version="1.0" encoding="UTF-8"?>
<!-- Words the voice gets wrong, as alias rules (what to say instead). say.sh uploads this file to
     ElevenLabs when it changes and passes the dictionary on every request. Add a lexeme, run any
     say.sh call, done. Alias rules work on every model; <phoneme> rules work only on the flash and
     turbo v2 models, so prefer an alias. -->
<lexicon version="1.0"
  xmlns="http://www.w3.org/2005/01/pronunciation-lexicon"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xsi:schemaLocation="http://www.w3.org/2005/01/pronunciation-lexicon http://www.w3.org/TR/2007/CR-pronunciation-lexicon-20071212/pls.xsd"
  alphabet="ipa" xml:lang="en-GB">
  <lexeme><grapheme>SSW</grapheme><alias>S S W</alias></lexeme>
  <lexeme><grapheme>Beeming</grapheme><alias>Beaming</alias></lexeme>
  <lexeme><grapheme>Howzit</grapheme><alias>how's it</alias></lexeme>
  <lexeme><grapheme>YakShaver</grapheme><alias>Yak Shaver</alias></lexeme>
  <lexeme><grapheme>a client project</grapheme><alias>Hub X</alias></lexeme>
  <lexeme><grapheme>PBI</grapheme><alias>P B I</alias></lexeme>
  <lexeme><grapheme>PBIs</grapheme><alias>P B I's</alias></lexeme>
  <lexeme><grapheme>ASF</grapheme><alias>A S F</alias></lexeme>
  <lexeme><grapheme>AzDO</grapheme><alias>Azure Dev Ops</alias></lexeme>
  <lexeme><grapheme>DevOps</grapheme><alias>Dev Ops</alias></lexeme>
  <lexeme><grapheme>TinaCMS</grapheme><alias>Tina C M S</alias></lexeme>
  <lexeme><grapheme>xylem</grapheme><alias>zy-lem</alias></lexeme>
  <lexeme><grapheme>envlock</grapheme><alias>env lock</alias></lexeme>
  <lexeme><grapheme>CLAUDE.md</grapheme><alias>Claude dot M D</alias></lexeme>
  <lexeme><grapheme>AGENTS.md</grapheme><alias>agents dot M D</alias></lexeme>
  <!-- Byte units: say the familiar word; the screen keeps the exact unit (MiB, KiB). -->
  <lexeme><grapheme>mebibytes</grapheme><alias>megabytes</alias></lexeme>
  <lexeme><grapheme>mebibyte</grapheme><alias>megabyte</alias></lexeme>
  <lexeme><grapheme>kibibytes</grapheme><alias>kilobytes</alias></lexeme>
  <lexeme><grapheme>kibibyte</grapheme><alias>kilobyte</alias></lexeme>
  <lexeme><grapheme>gibibytes</grapheme><alias>gigabytes</alias></lexeme>
  <lexeme><grapheme>gibibyte</grapheme><alias>gigabyte</alias></lexeme>
  <lexeme><grapheme>tebibytes</grapheme><alias>terabytes</alias></lexeme>
  <lexeme><grapheme>MiB</grapheme><alias>megabytes</alias></lexeme>
  <lexeme><grapheme>KiB</grapheme><alias>kilobytes</alias></lexeme>
  <lexeme><grapheme>GiB</grapheme><alias>gigabytes</alias></lexeme>
  <lexeme><grapheme>TiB</grapheme><alias>terabytes</alias></lexeme>
  <lexeme><grapheme>MB</grapheme><alias>megabytes</alias></lexeme>
  <lexeme><grapheme>KB</grapheme><alias>kilobytes</alias></lexeme>
  <lexeme><grapheme>GB</grapheme><alias>gigabytes</alias></lexeme>
  <lexeme><grapheme>TB</grapheme><alias>terabytes</alias></lexeme>
</lexicon>
