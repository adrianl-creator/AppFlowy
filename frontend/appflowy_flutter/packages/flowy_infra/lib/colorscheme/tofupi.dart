import 'package:flutter/material.dart';

import 'colorscheme.dart';

/// "Tofupi" theme: the glass iPhone look of tofupi.com.
/// Dark = Tofupi's default (near-black, charcoal glass, lime accent).
/// Light = Tofupi's "paper" theme (warm off-white, blue-violet accent).
class _TofupiDark {
  static const bg = Color(0xFF0B0B0C);
  static const surface = Color(0xFF0E0E10);
  static const surface2 = Color(0xFF1C1C1F);
  static const surface3 = Color(0xFF242428);
  static const island = Color(0xFF1A1A1D);
  static const border = Color(0xFF2A2A2F);
  static const text = Color(0xFFF3F3F4);
  static const muted = Color(0xFF8D8D96);
  static const faint = Color(0xFF5D5D66);
  static const accent = Color(0xFFD7FF3A);
  static const accentInk = Color(0xFF0B0B0C);
}

class _TofupiLight {
  static const bg = Color(0xFFF5F4F0);
  static const surface = Color(0xFFFBFAF7);
  static const surface2 = Color(0xFFEFEEE9);
  static const surface3 = Color(0xFFE5E3DC);
  static const island = Color(0xFFFFFFFF);
  static const border = Color(0xFFDEDBD2);
  static const text = Color(0xFF16161A);
  static const muted = Color(0xFF62606A);
  static const faint = Color(0xFF99968D);
  static const accent = Color(0xFF3B5BFD);
  static const accent2 = Color(0xFF8A5CFF);
  static const white = Color(0xFFFFFFFF);
}

class TofupiColorScheme extends FlowyColorScheme {
  const TofupiColorScheme.light()
      : super(
          surface: _TofupiLight.surface,
          hover: const Color(0x1A3B5BFD),
          selector: _TofupiLight.surface2,
          red: const Color(0xFFD63A4A),
          yellow: const Color(0xFFE8B23A),
          green: const Color(0xFF11875A),
          shader1: _TofupiLight.text,
          shader2: const Color(0xFF3A3A42),
          shader3: _TofupiLight.muted,
          shader4: _TofupiLight.faint,
          shader5: _TofupiLight.border,
          shader6: _TofupiLight.surface2,
          shader7: _TofupiLight.text,
          bg1: _TofupiLight.bg,
          bg2: const Color(0x0F16161A),
          bg3: _TofupiLight.surface3,
          bg4: const Color(0xFF2C144B),
          tint1: const Color(0xFFE6E9FF),
          tint2: const Color(0xFFF1E6FF),
          tint3: const Color(0xFFFFE6EC),
          tint4: const Color(0xFFFFEEE2),
          tint5: const Color(0xFFFFF4D6),
          tint6: const Color(0xFFF1FBDD),
          tint7: const Color(0xFFDFF7E6),
          tint8: const Color(0xFFDDF6F1),
          tint9: const Color(0xFFE3ECFF),
          main1: _TofupiLight.accent,
          main2: _TofupiLight.accent2,
          shadow: const Color(0x24000000),
          sidebarBg: _TofupiLight.island,
          divider: const Color(0x12000000),
          topbarBg: _TofupiLight.surface,
          icon: const Color(0xFF3A3A42),
          text: _TofupiLight.text,
          secondaryText: _TofupiLight.muted,
          strongText: Colors.black,
          input: _TofupiLight.white,
          hint: _TofupiLight.faint,
          primary: _TofupiLight.accent,
          onPrimary: _TofupiLight.white,
          hoverBG1: const Color(0x0D000000),
          hoverBG2: const Color(0x123B5BFD),
          hoverBG3: _TofupiLight.surface2,
          hoverFG: _TofupiLight.text,
          questionBubbleBG: _TofupiLight.surface2,
          progressBarBGColor: _TofupiLight.surface3,
          toolbarColor: _TofupiLight.text,
          toggleButtonBGColor: _TofupiLight.border,
          calendarWeekendBGColor: _TofupiLight.bg,
          gridRowCountColor: _TofupiLight.muted,
          borderColor: _TofupiLight.border,
          scrollbarColor: const Color(0x2A16161A),
          scrollbarHoverColor: const Color(0x5516161A),
          lightIconColor: _TofupiLight.faint,
          toolbarHoverColor: _TofupiLight.surface2,
        );

  const TofupiColorScheme.dark()
      : super(
          surface: _TofupiDark.surface,
          hover: const Color(0x24D7FF3A),
          selector: _TofupiDark.surface2,
          red: const Color(0xFFFF5D5D),
          yellow: const Color(0xFFE8C55F),
          green: const Color(0xFF53D98B),
          shader1: _TofupiDark.bg,
          shader2: _TofupiDark.surface2,
          shader3: _TofupiDark.surface3,
          shader4: _TofupiDark.faint,
          shader5: const Color(0xFFBDBDC4),
          shader6: _TofupiDark.text,
          shader7: Colors.white,
          bg1: _TofupiDark.surface2,
          bg2: const Color(0xFFEDEEF2),
          bg3: _TofupiDark.surface3,
          bg4: const Color(0xFF2C144B),
          tint1: const Color(0x4D6E5BFF),
          tint2: const Color(0x4DBF1CC0),
          tint3: const Color(0x4DC42A53),
          tint4: const Color(0x4DD77922),
          tint5: const Color(0x4DC59A1A),
          tint6: const Color(0x4DA4C824),
          tint7: const Color(0x4D23CA2E),
          tint8: const Color(0x4D19CCAC),
          tint9: const Color(0x4D04A9D7),
          main1: _TofupiDark.accent,
          main2: _TofupiDark.accent,
          shadow: const Color(0x99000000),
          sidebarBg: _TofupiDark.island,
          divider: const Color(0x14FFFFFF),
          topbarBg: _TofupiDark.surface,
          icon: const Color(0xFFC9C9D0),
          text: _TofupiDark.text,
          secondaryText: _TofupiDark.muted,
          strongText: Colors.white,
          input: _TofupiDark.surface2,
          hint: _TofupiDark.faint,
          primary: _TofupiDark.accent,
          onPrimary: _TofupiDark.accentInk,
          hoverBG1: const Color(0x12FFFFFF),
          hoverBG2: const Color(0x1AFFFFFF),
          hoverBG3: _TofupiDark.surface3,
          hoverFG: const Color(0xF2FFFFFF),
          questionBubbleBG: _TofupiDark.surface3,
          progressBarBGColor: _TofupiDark.surface3,
          toolbarColor: _TofupiDark.surface2,
          toggleButtonBGColor: _TofupiDark.faint,
          calendarWeekendBGColor: _TofupiDark.bg,
          gridRowCountColor: _TofupiDark.muted,
          borderColor: _TofupiDark.border,
          scrollbarColor: const Color(0x33FFFFFF),
          scrollbarHoverColor: const Color(0x66FFFFFF),
          lightIconColor: _TofupiDark.muted,
          toolbarHoverColor: _TofupiDark.surface3,
        );
}
