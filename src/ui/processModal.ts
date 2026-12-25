import { PROCESSES, PROCESS_UI, type ProcessAnim, type ProcessId } from '../game/processes';
import { escapeHtml, icon, modalHead, onAction, trh } from './panelKit';
import type { PanelEnv } from './types';

type Cleanup = () => void;

const counter = `<rect class="ps-counter" x="0" y="150" width="320" height="30"/><rect class="ps-counter-hi" x="0" y="150" width="320" height="3"/>`;

const tag = (text: string, x: number, w: number, y = 16): string =>
  `<g transform="translate(${x} ${y})"><rect class="ps-tag-bg" width="${w}" height="22" rx="11"/><text class="ps-tag-text" x="${w / 2}" y="14.5">${text}</text></g>`;

const steam = (x: number, y: number, delay: number, stroke = '#f1e9da'): string =>
  `<path class="ps-steam" style="animation-delay:${delay}s" d="M${x} ${y} c-7 -8 7 -14 0 -22 c-7 -8 7 -14 0 -22" stroke="${stroke}"/>`;

const svg = (body: string): string =>
  `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid meet" role="presentation" focusable="false">${body}</svg>`;

/** Close-up scenes: SVG shapes with the settled composition in base styles, motion added by CSS. */
const STAGE_ART: Record<ProcessAnim, string> = {
  cut: svg(`
    ${counter}
    <rect class="ps-board" x="58" y="136" width="204" height="12" rx="4"/>
    <rect class="ps-board-hi" x="58" y="136" width="204" height="3.5" rx="1.75"/>
    <circle cx="110" cy="110" r="26" fill="#7c4aa0"/>
    <circle cx="110" cy="110" r="19" fill="#9a68bd"/>
    <circle cx="110" cy="110" r="11" fill="#c9a8de"/>
    <path d="M110 84c-8 6-11 15-11 26M110 84c8 6 11 15 11 26" fill="none" stroke="#5c3479" stroke-width="2" stroke-linecap="round" opacity=".55"/>
    <g transform="translate(172 129) rotate(-12)"><rect class="ps-bit ps-bit-1" x="-8" y="-6" width="16" height="12" rx="3" fill="#9a68bd"/></g>
    <g transform="translate(196 130) rotate(10)"><rect class="ps-bit ps-bit-2" x="-7" y="-5" width="14" height="10" rx="3" fill="#7c4aa0"/></g>
    <g transform="translate(216 128) rotate(-6)"><rect class="ps-bit ps-bit-3" x="-6" y="-5" width="12" height="10" rx="3" fill="#c9a8de"/></g>
    <g transform="translate(100 62)">
      <g class="ps-knife">
        <path d="M0 -6 L82 -2 L90 12 L14 20 L2 8 Z" fill="#dde5e4"/>
        <path d="M14 20 L90 12" fill="none" stroke="#f8fbfa" stroke-width="2" stroke-linecap="round"/>
        <path d="M-30 -2 L2 -6 L6 10 L-26 14 Z" fill="#3b2b24"/>
        <circle cx="-14" cy="2" r="1.8" fill="#c9a227"/>
        <circle cx="-6" cy="4" r="1.8" fill="#c9a227"/>
      </g>
    </g>`),
  boil: svg(`
    ${counter}
    <rect x="70" y="138" width="180" height="12" rx="5" fill="#26332e"/>
    <g transform="translate(132 146)"><path class="ps-flame ps-flame-1" d="M0 0 C-7 -3 -8 -10 0 -20 C8 -10 7 -3 0 0 Z" fill="#e86a4a"/></g>
    <g transform="translate(160 146)"><path class="ps-flame ps-flame-2" d="M0 0 C-7 -3 -8 -10 0 -20 C8 -10 7 -3 0 0 Z" fill="#e9b44c"/></g>
    <g transform="translate(188 146)"><path class="ps-flame ps-flame-3" d="M0 0 C-7 -3 -8 -10 0 -20 C8 -10 7 -3 0 0 Z" fill="#e86a4a"/></g>
    <rect x="76" y="84" width="18" height="7" rx="3.5" fill="#e3eae7"/>
    <rect x="226" y="84" width="18" height="7" rx="3.5" fill="#e3eae7"/>
    <path d="M98 84 H222 V124 Q222 134 212 134 H108 Q98 134 98 124 Z" fill="#c3cec9"/>
    <path d="M222 84 V124 Q222 134 212 134 H198 V84 Z" fill="#aebbb5" opacity=".6"/>
    <rect x="92" y="76" width="136" height="10" rx="5" fill="#e3eae7"/>
    <rect x="104" y="90" width="112" height="40" rx="6" fill="#14241f" opacity=".55"/>
    <path class="ps-liquid ps-boil-liquid" d="M108 98 H212 V122 Q212 128 206 128 H114 Q108 128 108 122 Z"/>
    <ellipse class="ps-liquid ps-boil-liquid" cx="160" cy="98" rx="52" ry="5"/>
    <circle class="ps-bubble" cx="130" cy="120" r="3" style="animation-delay:-0.2s"/>
    <circle class="ps-bubble" cx="148" cy="122" r="3.6" style="animation-delay:-0.7s"/>
    <circle class="ps-bubble" cx="164" cy="118" r="2.6" style="animation-delay:-1.1s"/>
    <circle class="ps-bubble" cx="182" cy="121" r="3.4" style="animation-delay:-0.5s"/>
    <circle class="ps-bubble" cx="196" cy="119" r="2.8" style="animation-delay:-1.4s"/>
    ${steam(140, 74, -0.3)}
    ${steam(160, 74, -1.1)}
    ${steam(180, 74, -1.9)}
    ${tag('85–100 °C', 232, 74)}`),
  indicator: svg(`
    ${counter}
    <path class="ps-glass" d="M118 80 V136 Q118 144 126 144 H194 Q202 144 202 136 V80"/>
    <path d="M112 80 H208" fill="none" stroke="#e8f0ed" stroke-width="3" stroke-linecap="round"/>
    <path class="ps-liquid ps-ind-liquid" d="M124 106 H196 V134 Q196 140 190 140 H130 Q124 140 124 134 Z"/>
    <ellipse class="ps-liquid ps-ind-liquid" cx="160" cy="106" rx="36" ry="5"/>
    <ellipse class="ps-ripple" cx="190" cy="107" rx="9" ry="2.5"/>
    <g transform="translate(214 24) rotate(18)">
      <g class="ps-pipette">
        <ellipse cx="0" cy="0" rx="10" ry="13" fill="#e86a4a"/>
        <rect x="-7" y="12" width="14" height="6" rx="2" fill="#f6efe2"/>
        <rect x="-3.5" y="18" width="7" height="42" rx="3.5" fill="rgba(232,240,237,0.22)" stroke="#e8f0ed" stroke-width="1.5"/>
        <rect x="-2.5" y="44" width="5" height="14" rx="2" fill="#9a68bd"/>
      </g>
    </g>
    <circle class="ps-drop" cx="196" cy="82" r="4" fill="#9a68bd" style="animation-delay:-0.2s"/>
    <circle class="ps-drop" cx="196" cy="82" r="3.4" fill="#9a68bd" style="animation-delay:-0.9s"/>
    <circle class="ps-drop" cx="196" cy="82" r="3.8" fill="#9a68bd" style="animation-delay:-1.5s"/>`),
  neutralize: svg(`
    ${counter}
    <path class="ps-glass" d="M112 76 V138 Q112 146 120 146 H200 Q208 146 208 138 V76"/>
    <path d="M106 76 H214" fill="none" stroke="#e8f0ed" stroke-width="3" stroke-linecap="round"/>
    <path class="ps-liquid ps-neut-liquid" d="M118 104 H202 V136 Q202 142 196 142 H124 Q118 142 118 136 Z"/>
    <ellipse class="ps-liquid ps-neut-liquid" cx="160" cy="104" rx="42" ry="5"/>
    <ellipse class="ps-ripple" cx="169" cy="105" rx="10" ry="2.5"/>
    <g transform="translate(178 20) rotate(-6)">
      <g class="ps-pipette">
        <ellipse cx="0" cy="0" rx="10" ry="13" fill="#e9b44c"/>
        <rect x="-7" y="12" width="14" height="6" rx="2" fill="#f6efe2"/>
        <rect x="-3.5" y="18" width="7" height="44" rx="3.5" fill="rgba(232,240,237,0.22)" stroke="#e8f0ed" stroke-width="1.5"/>
        <rect x="-2.5" y="46" width="5" height="14" rx="2" fill="#8f5bb8"/>
      </g>
    </g>
    <circle class="ps-drop" cx="169" cy="84" r="4" fill="#8f5bb8" style="animation-delay:-0.2s"/>
    <circle class="ps-drop" cx="169" cy="84" r="3.4" fill="#8f5bb8" style="animation-delay:-0.9s"/>
    <circle class="ps-drop" cx="169" cy="84" r="3.8" fill="#8f5bb8" style="animation-delay:-1.5s"/>
    ${tag('pH 6.5–7.5', 14, 84)}`),
  dispose: svg(`
    <rect x="0" y="140" width="320" height="40" fill="#3f514b"/>
    <rect x="0" y="140" width="320" height="3" fill="#6f817b"/>
    <ellipse cx="240" cy="160" rx="38" ry="10" fill="#16241f"/>
    <ellipse cx="240" cy="160" rx="28" ry="6.5" fill="#0a1512"/>
    <path d="M220 160 H260 M240 154 V166" fill="none" stroke="#4d605a" stroke-width="2.5" stroke-linecap="round"/>
    <g transform="translate(78 140)">
      <g class="ps-tip">
        <path class="ps-glass" d="M0 -64 V-6 Q0 0 6 0 H58 Q64 0 64 -6 V-64"/>
        <path d="M6 -32 H58 V-8 Q58 -4 54 -4 H10 Q6 -4 6 -8 Z" fill="#8f6bb8"/>
        <ellipse cx="32" cy="-32" rx="26" ry="4" fill="#a98bce"/>
      </g>
    </g>
    <path class="ps-stream" d="M194 104 Q212 118 232 152"/>
    <circle class="ps-drop" cx="236" cy="158" r="3.5" fill="#a98bce" style="animation-delay:-0.2s"/>
    <circle class="ps-drop" cx="236" cy="158" r="2.8" fill="#a98bce" style="animation-delay:-1.1s"/>
    ${tag('pH 6.5–7.5', 14, 84)}`),
  filter: svg(`
    ${counter}
    <g transform="translate(78 32) rotate(40)">
      <rect class="ps-glass" x="-24" y="-18" width="48" height="38" rx="8"/>
      <path d="M-19 -7 H19 V6 Q19 12 13 12 H-13 Q-19 12 -19 6 Z" fill="#e2a83c"/>
    </g>
    <path class="ps-flow" d="M108 34 Q132 40 160 62" fill="none" stroke="#e2a83c" stroke-width="7" stroke-linecap="round"/>
    <path class="ps-glass" d="M112 60 H208 L170 100 H150 Z"/>
    <path d="M120 66 H200 L169 98 H151 Z" fill="#efe4cd"/>
    <path d="M140 67 L158 96 M160 67 L164 96 M180 67 L168 96" fill="none" stroke="#cbbfa6" stroke-width="1.5"/>
    <rect class="ps-glass" x="155" y="100" width="10" height="16"/>
    <path class="ps-glass" d="M126 118 V142 Q126 150 134 150 H186 Q194 150 194 142 V118"/>
    <path d="M120 118 H200" fill="none" stroke="#e8f0ed" stroke-width="3" stroke-linecap="round"/>
    <g class="ps-oil-fill">
      <rect x="131" y="128" width="58" height="18" rx="4" fill="#e2a83c"/>
      <ellipse cx="160" cy="128" rx="29" ry="3.5" fill="#f0c364"/>
    </g>
    <circle class="ps-drop" cx="160" cy="118" r="3.5" fill="#e2a83c" style="animation-delay:-0.2s"/>
    <circle class="ps-drop" cx="160" cy="118" r="3" fill="#e2a83c" style="animation-delay:-1s"/>
    <circle class="ps-drop" cx="160" cy="118" r="3.8" fill="#e2a83c" style="animation-delay:-1.5s"/>
    ${tag('≤ 60 °C', 238, 68)}`),
  'weigh-oil': svg(`
    ${counter}
    <rect x="78" y="122" width="164" height="28" rx="10" fill="#e9e3d4"/>
    <circle cx="90" cy="136" r="3.5" fill="#d99a2b"/>
    <rect x="70" y="114" width="180" height="10" rx="5" fill="#cdd7d2"/>
    <rect x="104" y="128" width="112" height="18" rx="5" fill="#12251e"/>
    <path class="ps-pour-oil" d="M160 20 V80" fill="none" stroke="#e2a83c" stroke-width="7" stroke-linecap="round"/>
    <g transform="translate(160 114)">
      <g class="ps-bowl">
        <ellipse class="ps-oil-in" cx="0" cy="-32" rx="38" ry="6" fill="#e2a83c"/>
        <path d="M-46 -32 H46 Q40 -2 0 0 Q-40 -2 -46 -32 Z" fill="#efe2cb" stroke="#d9c9ab" stroke-width="1.5"/>
      </g>
    </g>
    <text class="ps-readout ps-read-zero" x="160" y="141">0.0 g</text>
    <text class="ps-readout ps-read-final" x="160" y="141">300 g</text>
    ${tag('TARE · 300 g', 14, 96)}`),
  'weigh-naoh': svg(`
    ${counter}
    <rect x="78" y="122" width="164" height="28" rx="10" fill="#e9e3d4"/>
    <circle cx="90" cy="136" r="3.5" fill="#d99a2b"/>
    <rect x="70" y="114" width="180" height="10" rx="5" fill="#cdd7d2"/>
    <rect x="104" y="128" width="112" height="18" rx="5" fill="#12251e"/>
    <path d="M128 114 L146 96 H176 L194 114 Z" fill="#fbf6ea" stroke="#d8ccb4" stroke-width="1.5"/>
    <path d="M146 96 L160 108 L176 96" fill="none" stroke="#d8ccb4" stroke-width="1.2"/>
    <g transform="translate(214 36) rotate(-38)">
      <g class="ps-scoop">
        <rect x="-3" y="-30" width="6" height="28" rx="3" fill="#3b2b24"/>
        <path d="M-16 -6 H16 Q14 12 0 13 Q-14 12 -16 -6 Z" fill="#c9d3cf"/>
        <circle cx="-6" cy="-8" r="3" fill="#f7f4ec"/>
        <circle cx="2" cy="-10" r="3.2" fill="#f7f4ec"/>
        <circle cx="8" cy="-7" r="2.6" fill="#f7f4ec"/>
      </g>
    </g>
    <circle class="ps-granule" cx="150" cy="108" r="3" style="animation-delay:-0.1s"/>
    <circle class="ps-granule" cx="158" cy="110" r="3.4" style="animation-delay:-0.5s"/>
    <circle class="ps-granule" cx="167" cy="109" r="3" style="animation-delay:-0.8s"/>
    <circle class="ps-granule" cx="173" cy="106" r="2.6" style="animation-delay:-0.3s"/>
    <circle class="ps-granule" cx="161" cy="104" r="3.2" style="animation-delay:-0.65s"/>
    <circle class="ps-granule" cx="155" cy="101" r="2.6" style="animation-delay:-1s"/>
    <circle class="ps-granule" cx="166" cy="102" r="2.4" style="animation-delay:-0.45s"/>
    <text class="ps-readout ps-read-zero" x="160" y="141">0.0 g</text>
    <text class="ps-readout ps-read-final" x="160" y="141">40.2 g</text>
    ${tag('NaOH', 14, 58)}`),
  dissolve: svg(`
    ${counter}
    <ellipse class="ps-heat" cx="160" cy="142" rx="58" ry="9" fill="#e9b44c" opacity=".35"/>
    <path class="ps-glass" d="M110 62 V138 Q110 146 118 146 H202 Q210 146 210 138 V62"/>
    <path d="M104 62 H216" fill="none" stroke="#e8f0ed" stroke-width="3" stroke-linecap="round"/>
    <path class="ps-water" d="M116 92 H204 V136 Q204 142 198 142 H122 Q116 142 116 136 Z"/>
    <ellipse cx="160" cy="92" rx="44" ry="5" fill="#d9edf4"/>
    <path class="ps-swirl" d="M134 116 q26 -12 52 0"/>
    <path class="ps-swirl" d="M186 128 q-26 10 -52 0" style="animation-delay:-0.7s"/>
    <circle class="ps-dissolve-granule" cx="146" cy="112" r="3" style="animation-delay:-0.3s"/>
    <circle class="ps-dissolve-granule" cx="157" cy="120" r="3.4" style="animation-delay:-1.2s"/>
    <circle class="ps-dissolve-granule" cx="170" cy="116" r="3" style="animation-delay:-0.8s"/>
    <circle class="ps-dissolve-granule" cx="176" cy="110" r="2.6" style="animation-delay:-1.7s"/>
    <circle class="ps-dissolve-granule" cx="160" cy="124" r="3.2" style="animation-delay:-0.5s"/>
    <g transform="translate(160 18)">
      <g class="ps-rod">
        <rect x="-3.5" y="0" width="7" height="108" rx="3.5" fill="rgba(232,240,237,0.5)" stroke="#e8f0ed" stroke-width="1.2"/>
        <circle cx="0" cy="106" r="5" fill="#e8f0ed" opacity=".6"/>
      </g>
    </g>
    ${steam(140, 58, -0.4, '#f6e7cf')}
    ${steam(160, 58, -1.2, '#f6e7cf')}
    ${steam(180, 58, -2, '#f6e7cf')}
    ${tag('NaOH + H₂O', 14, 94)}`),
  saponify: svg(`
    ${counter}
    <ellipse class="ps-coil" cx="160" cy="125" rx="56" ry="5" fill="#e86a4a" opacity=".5"/>
    <rect x="70" y="126" width="180" height="22" rx="9" fill="#cfd8d3"/>
    <rect x="74" y="124" width="172" height="6" rx="3" fill="#eef2f0"/>
    <circle cx="232" cy="137" r="4.5" fill="#e86a4a"/>
    <circle cx="244" cy="137" r="4.5" fill="#e9b44c"/>
    <rect x="84" y="82" width="18" height="7" rx="3.5" fill="#e3eae7"/>
    <rect x="218" y="82" width="18" height="7" rx="3.5" fill="#e3eae7"/>
    <path d="M102 80 H218 V116 Q218 124 210 124 H110 Q102 124 102 116 Z" fill="#c3cec9"/>
    <rect x="96" y="74" width="128" height="9" rx="4.5" fill="#e3eae7"/>
    <path class="ps-liquid ps-sap-liquid" d="M108 84 H212 V114 Q212 120 206 120 H114 Q108 120 108 114 Z"/>
    <ellipse class="ps-liquid ps-sap-liquid" cx="160" cy="84" rx="52" ry="10"/>
    <path class="ps-sap-swirl" d="M128 86 q32 -10 64 0"/>
    <circle class="ps-foam" cx="136" cy="80" r="3" style="animation-delay:-0.2s"/>
    <circle class="ps-foam" cx="152" cy="80" r="2.4" style="animation-delay:-0.8s"/>
    <circle class="ps-foam" cx="172" cy="80" r="3.4" style="animation-delay:-1.4s"/>
    <circle class="ps-foam" cx="188" cy="80" r="2.6" style="animation-delay:-0.5s"/>
    <g transform="translate(194 44)">
      <g class="ps-spoon">
        <rect x="-3" y="0" width="6" height="44" rx="3" fill="#3b2b24"/>
        <ellipse cx="0" cy="46" rx="8" ry="5" fill="#d7dee0"/>
      </g>
    </g>
    ${steam(140, 70, -0.3)}
    ${steam(160, 70, -1.1)}
    ${steam(180, 70, -1.9)}
    ${tag('45–60 °C', 230, 76)}`),
  'read-labels': svg(`
    <rect x="40" y="138" width="240" height="7" rx="3.5" fill="#b9825a"/>
    <rect x="40" y="138" width="240" height="2" rx="1" fill="#d6a377"/>
    <rect x="56" y="145" width="7" height="14" rx="2" fill="#8f6242"/>
    <rect x="257" y="145" width="7" height="14" rx="2" fill="#8f6242"/>
    <g transform="translate(92 138)">
      <rect x="-23" y="-58" width="46" height="58" rx="9" fill="#cfe3da"/>
      <rect x="-9" y="-70" width="18" height="14" rx="3" fill="#cfe3da"/>
      <rect x="-12" y="-82" width="24" height="13" rx="4" fill="#2e5e4e"/>
      <rect x="-21" y="-46" width="42" height="30" rx="4" fill="#fbf7ee"/>
      <text class="ps-label-dark" x="0" y="-27">NaOCl</text>
    </g>
    <g transform="translate(228 138)">
      <rect x="-23" y="-58" width="46" height="58" rx="9" fill="#f3d9cf"/>
      <rect x="-9" y="-70" width="18" height="14" rx="3" fill="#f3d9cf"/>
      <rect x="-12" y="-82" width="24" height="13" rx="4" fill="#b8422b"/>
      <rect x="-21" y="-46" width="42" height="30" rx="4" fill="#fbf7ee"/>
      <text class="ps-label-dark" x="0" y="-27">HCl</text>
    </g>
    <g class="ps-warn">
      <path d="M160 18 L184 54 H136 Z" fill="#e9b44c" stroke="#7a4f0a" stroke-width="2" stroke-linejoin="round"/>
      <path d="M160 31 V42" fill="none" stroke="#3a2606" stroke-width="4" stroke-linecap="round"/>
      <circle cx="160" cy="47.5" r="2.2" fill="#3a2606"/>
    </g>
    <g transform="translate(92 106)">
      <g class="ps-lens">
        <path d="M13 13 L32 32" fill="none" stroke="#b9825a" stroke-width="7" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="21" fill="rgba(255,255,255,0.10)" stroke="#e9b44c" stroke-width="5"/>
        <path d="M-10 -8 A13 13 0 0 1 -2 -14" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>
      </g>
    </g>`),
  'store-bottles': svg(`
    <rect x="40" y="34" width="240" height="114" rx="12" fill="#f6efe2" fill-opacity=".06" stroke="#f6efe2" stroke-opacity=".2" stroke-width="1.5"/>
    <text class="ps-rack-text" x="100" y="56">NaOCl</text>
    <text class="ps-rack-text" x="220" y="56">HCl</text>
    <g transform="translate(100 142)">
      <g class="ps-store-left">
        <rect x="-19" y="-52" width="38" height="52" rx="8" fill="#cfe3da"/>
        <rect x="-7" y="-62" width="14" height="12" rx="3" fill="#cfe3da"/>
        <rect x="-10" y="-72" width="20" height="11" rx="4" fill="#2e5e4e"/>
        <rect x="-16" y="-38" width="32" height="20" rx="3" fill="#fbf7ee"/>
        <text class="ps-bottle-text" x="0" y="-24">NaOCl</text>
      </g>
    </g>
    <g transform="translate(220 142)">
      <g class="ps-store-right">
        <rect x="-19" y="-52" width="38" height="52" rx="8" fill="#f3d9cf"/>
        <rect x="-7" y="-62" width="14" height="12" rx="3" fill="#f3d9cf"/>
        <rect x="-10" y="-72" width="20" height="11" rx="4" fill="#b8422b"/>
        <rect x="-16" y="-38" width="32" height="20" rx="3" fill="#fbf7ee"/>
        <text class="ps-bottle-text" x="0" y="-24">HCl</text>
      </g>
    </g>
    <rect x="156" y="42" width="8" height="104" rx="4" fill="#b9825a"/>
    <rect x="46" y="142" width="104" height="5" rx="2.5" fill="#b9825a"/>
    <rect x="170" y="142" width="104" height="5" rx="2.5" fill="#b9825a"/>`),
  'label-leftover': svg(`
    <rect x="36" y="146" width="248" height="6" rx="3" fill="#b9825a"/>
    <g transform="translate(112 146)">
      <rect x="-28" y="-66" width="56" height="66" rx="11" fill="#d6ded8"/>
      <rect x="-10" y="-80" width="20" height="16" rx="4" fill="#d6ded8"/>
      <rect x="-13" y="-92" width="26" height="14" rx="5" fill="#566860"/>
      <rect x="-22" y="-50" width="44" height="30" rx="5" fill="#efe7d4" stroke="#b8a98a" stroke-width="1.2" stroke-dasharray="3 3"/>
      <text class="ps-qmark" x="0" y="-27">?</text>
      <g class="ps-tag-stick">
        <rect x="-25" y="-53" width="50" height="32" rx="7" fill="#e9b44c" stroke="#b9862a" stroke-width="1.5"/>
        <circle cx="-17" cy="-37" r="3" fill="#fbf7ee"/>
        <path d="M-7 -38 l6 6 l11 -12" fill="none" stroke="#173b30" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
    </g>
    <path d="M178 68 V144" fill="none" stroke="#f6efe2" stroke-width="2" stroke-dasharray="5 6" opacity=".4"/>
    <path d="M164 104 l-9 -6 v12 Z M192 104 l9 -6 v12 Z" fill="#e9b44c" opacity=".85"/>
    <g transform="translate(236 146) scale(0.72)" opacity=".55">
      <rect x="-24" y="-64" width="48" height="64" rx="10" fill="#b7c4be"/>
      <rect x="-8" y="-78" width="16" height="16" rx="4" fill="#b7c4be"/>
      <rect x="-12" y="-90" width="24" height="13" rx="4" fill="#566860"/>
      <rect x="-18" y="-46" width="36" height="24" rx="4" fill="#efe7d4"/>
    </g>`),
  hood: svg(`
    <rect x="64" y="24" width="192" height="132" rx="12" fill="#f6efe2" fill-opacity=".06" stroke="#e8f0ed" stroke-opacity=".35" stroke-width="2"/>
    <rect x="72" y="30" width="176" height="28" rx="7" fill="#2e5e4e"/>
    <path d="M84 38 H102 M84 44 H96 M84 50 H102" fill="none" stroke="#8fae9b" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    <circle cx="160" cy="44" r="13" fill="#10241d"/>
    <g class="ps-fan">
      <ellipse cx="160" cy="37" rx="3" ry="7" fill="#a9c4b3"/>
      <ellipse cx="160" cy="51" rx="3" ry="7" fill="#a9c4b3"/>
      <ellipse cx="153" cy="44" rx="7" ry="3" fill="#a9c4b3"/>
      <ellipse cx="167" cy="44" rx="7" ry="3" fill="#a9c4b3"/>
    </g>
    <circle class="ps-led" cx="230" cy="44" r="4" fill="#8fe0b0"/>
    <rect x="80" y="64" width="160" height="82" rx="6" fill="#8fae9b" fill-opacity=".10"/>
    <path class="ps-air" d="M92 118 l8 -8 l8 8" fill="none" stroke="#9fe0c2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="ps-air" d="M92 126 l8 -8 l8 8" fill="none" stroke="#9fe0c2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="animation-delay:-0.7s"/>
    <path class="ps-air" d="M92 134 l8 -8 l8 8" fill="none" stroke="#9fe0c2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="animation-delay:-1.4s"/>
    <rect x="80" y="140" width="160" height="6" fill="#b9825a" opacity=".8"/>
    <path d="M134 110 h10 v14 l10 14 h-30 l10 -14 Z" fill="rgba(232,240,237,0.18)" stroke="#e8f0ed" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M129 133 h20 l5 5 h-30 Z" fill="#9a68bd"/>
    <g class="ps-sash">
      <rect x="84" y="70" width="152" height="70" rx="4" fill="#cfe6dc" fill-opacity=".22" stroke="#e8f0ed" stroke-opacity=".65" stroke-width="2"/>
      <path d="M108 72 L132 72 L106 138 L84 138 Z" fill="#ffffff" fill-opacity=".08"/>
      <rect x="150" y="101" width="20" height="5" rx="2.5" fill="#e8f0ed" fill-opacity=".7"/>
    </g>`),
};

const PROCESS_HEADING_ICONS = { how: 'route', why: 'flask', k3: 'shield' } as const;

/** Process pop-up: close-up animated stage, then how / why / K3 explanation. */
export const renderProcess = (card: HTMLElement, env: PanelEnv, processId: ProcessId): Cleanup => {
  const def = PROCESSES[processId];
  card.classList.add('modal-process');
  card.innerHTML = `
    ${modalHead({
      icon: def.icon,
      eyebrow: trh(PROCESS_UI.eyebrow),
      titleHtml: trh(def.title),
    })}
    <div class="process-stage" data-anim="${def.anim}" aria-hidden="true">${STAGE_ART[def.anim]}</div>
    <p class="process-done">${icon('check')}<span>${trh(PROCESS_UI.done)}</span></p>
    <div class="process-body">
      <section class="process-section process-how">
        <h3 class="process-heading">${icon(PROCESS_HEADING_ICONS.how)}<span>${trh(PROCESS_UI.how)}</span></h3>
        <p>${trh(def.how)}</p>
      </section>
      <section class="process-section process-why">
        <h3 class="process-heading">${icon(PROCESS_HEADING_ICONS.why)}<span>${trh(PROCESS_UI.why)}</span></h3>
        <p>${trh(def.why)}</p>
        ${def.equation ? `<p class="equation">${escapeHtml(def.equation)}</p>` : ''}
      </section>
      <section class="process-section process-k3">
        <h3 class="process-heading">${icon(PROCESS_HEADING_ICONS.k3)}<span>${trh(PROCESS_UI.k3)}</span></h3>
        <p>${trh(def.k3)}</p>
      </section>
    </div>
    <footer class="modal-foot modal-foot-end">
      <button type="button" class="btn btn-primary" data-action="continue" data-autofocus data-focus="continue">${icon('check')}<span>${trh(PROCESS_UI.continue)}</span></button>
    </footer>`;

  onAction(card, (action) => {
    if (action === 'continue') env.close();
  });
  return () => {};
};
