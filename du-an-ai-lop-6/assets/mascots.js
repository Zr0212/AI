/**
 * Bộ SVG Mascot & Hình khối phẳng (Startup Design System)
 * Trích từ tài liệu tham chiếu Startup Style Guide – hoàn toàn phẳng, không viền đen quanh hình khối.
 */
window.STARTUP_SVGS = {
  logo: `<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14" fill="#EF6A66"/><circle cx="10" cy="13" r="2.2" fill="#141414"/><circle cx="20" cy="13" r="2.2" fill="#141414"/><path d="M10 19 Q15 23 20 19" fill="none" stroke="#141414" stroke-width="2" stroke-linecap="round"/></svg>`,

  hero: `<svg style="display:block;width:100%;height:auto;align-self:end" viewBox="600 0 717 750" role="img" aria-label="Mascot xếp khối Startup">
    <rect x="928" y="525" width="82" height="140" fill="#FBE3A0"/>
    <rect x="795" y="435" width="238" height="87" fill="#AEC63C"/>
    <rect x="676" y="523" width="237" height="145" rx="72" fill="#70A3D9"/>
    <path d="M753 580 L760 603 L783 610 L760 617 L753 640 L746 617 L723 610 L746 603Z" fill="#F2C94C"/>
    <path d="M825 558 L830 571 L843 576 L830 581 L825 594 L820 581 L807 576 L820 571Z" fill="#fff"/>
    <path d="M905 165 L990 255 L822 282Z" fill="#F7B8D0" stroke="#F7B8D0" stroke-width="8" stroke-linejoin="round"/>
    <circle cx="908" cy="355" r="83" fill="#EF6A66"/>
    <ellipse cx="904" cy="334" rx="11" ry="15" fill="#fff"/><circle cx="902" cy="338" r="7" fill="#141414"/>
    <ellipse cx="958" cy="327" rx="11" ry="15" fill="#fff"/><circle cx="956" cy="331" r="7" fill="#141414"/>
    <path d="M925 357 Q938 366 952 356" fill="none" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M797 313 Q860 325 905 292 C935 270 938 232 912 230 C888 230 886 265 915 280 Q985 288 1040 222" fill="none" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M600 0 H724 A124 124 0 0 1 600 124Z" fill="#AEC63C"/>
    <circle cx="812" cy="62" r="24" fill="#EF6A66"/>
    <path d="M650 210 q14 -24 28 0 t28 0 t28 0 t28 0" fill="none" stroke="#70A3D9" stroke-width="7" stroke-linecap="round"/>
    <path d="M1110 150 A80 80 0 0 1 1270 150Z" fill="#70A3D9"/>
    <circle cx="1070" cy="62" r="34" fill="#F8E4A0"/>
    <rect x="1150" y="205" width="130" height="46" rx="23" fill="#F7B8D0" transform="rotate(-16 1215 228)"/>
    <path d="M1190 430 L1262 560 L1118 560Z" fill="#70A3D9" stroke="#70A3D9" stroke-width="10" stroke-linejoin="round"/>
    <path d="M1090 750 A100 100 0 0 1 1290 750Z" fill="#EF6A66"/>
    <circle cx="1262" cy="392" r="32" fill="none" stroke="#AEC63C" stroke-width="10" stroke-dasharray="4 14" stroke-linecap="round"/>
    <circle cx="1285" cy="600" r="20" fill="#F7B8D0"/>
    <rect x="1082" y="600" width="60" height="60" rx="10" fill="#AEC63C" transform="rotate(14 1112 630)"/>
    <circle cx="650" cy="705" r="28" fill="#F7B8D0"/>
    <rect x="690" y="690" width="90" height="36" rx="18" fill="#F8E4A0"/>
    <path d="M748 236 L754 262 L780 268 L754 274 L748 300 L742 274 L716 268 L742 262Z" fill="#EF6A66"/>
    <path d="M710 308 L714 324 L730 328 L714 332 L710 348 L706 332 L690 328 L706 324Z" fill="#6EA0DC"/>
    <path d="M1095 305 L1099 321 L1115 325 L1099 329 L1095 345 L1091 329 L1075 325 L1091 321Z" fill="#A9C23F"/>
    <path d="M767 400 L770 409 L779 412 L770 415 L767 424 L764 415 L755 412 L764 409Z" fill="#F8E4A0"/>
    <path d="M633 205 v18 M624 214 h18" stroke="#F7B8D0" stroke-width="3" stroke-linecap="round"/>
    <g stroke="#F7B8D0" stroke-width="2.5" stroke-linecap="round"><path d="M683 458 v44 M661 480 h44 M668 465 l30 30 M698 465 l-30 30"/></g>
  </svg>`,

  heroCompact: `<svg viewBox="0 0 320 320" role="img" aria-label="Mascot xếp khối" style="display:block;width:100%;height:auto;align-self:end">
    <rect x="190" y="226" width="44" height="94" fill="#FBE3A0"/>
    <rect x="110" y="186" width="128" height="44" fill="#AEC63C"/>
    <rect x="40" y="246" width="150" height="68" rx="34" fill="#70A3D9"/>
    <path d="M160 40 L204 100 L120 100Z" fill="#F7B8D0" stroke="#F7B8D0" stroke-width="8" stroke-linejoin="round"/>
    <circle cx="168" cy="140" r="50" fill="#EF6A66"/>
    <ellipse cx="152" cy="132" rx="7" ry="10" fill="#fff"/><circle cx="151" cy="135" r="4.5" fill="#141414"/>
    <ellipse cx="186" cy="128" rx="7" ry="10" fill="#fff"/><circle cx="185" cy="131" r="4.5" fill="#141414"/>
    <path d="M160 152 Q170 160 180 152" fill="none" stroke="#141414" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M60 80 l4 12 12 4 -12 4 -4 12 -4 -12 -12 -4 12 -4z" fill="#6EA0DC"/>
    <path d="M270 110 l4 10 -4 10 -4 -10z" fill="#A9C23F"/>
    <circle cx="270" cy="250" r="26" fill="#F7B8D0"/>
    <path d="M250 40 A34 34 0 0 1 318 40Z" fill="#70A3D9"/>
  </svg>`,

  greet: `<svg viewBox="0 0 300 260" role="img" aria-label="Mascot chào" style="width:100%;max-width:260px;display:block">
    <circle cx="150" cy="120" r="84" fill="#EF6A66"/>
    <ellipse cx="120" cy="106" rx="11" ry="15" fill="#fff"/><circle cx="118" cy="111" r="7" fill="#141414"/>
    <ellipse cx="180" cy="100" rx="11" ry="15" fill="#fff"/><circle cx="178" cy="105" r="7" fill="#141414"/>
    <path d="M128 142 Q150 164 174 140" fill="none" stroke="#141414" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="100" cy="140" rx="12" ry="7" fill="#F7B8D0"/><ellipse cx="200" cy="136" rx="12" ry="7" fill="#F7B8D0"/>
    <path d="M40 40 l5 15 15 5 -15 5 -5 15 -5 -15 -15 -5 15 -5z" fill="#6EA0DC"/>
    <path d="M260 60 l4 12 12 4 -12 4 -4 12 -4 -12 -12 -4 12 -4z" fill="#AEC63C"/>
    <rect x="210" y="210" width="70" height="34" rx="17" fill="#F8E4A0"/>
  </svg>`,

  happy: `<svg viewBox="0 0 100 100" width="56" height="56" aria-hidden="true">
    <circle cx="50" cy="50" r="40" fill="#EF6A66"/>
    <ellipse cx="38" cy="44" rx="6" ry="8" fill="#fff"/><circle cx="37" cy="46" r="3.6" fill="#141414"/>
    <ellipse cx="62" cy="44" rx="6" ry="8" fill="#fff"/><circle cx="61" cy="46" r="3.6" fill="#141414"/>
    <path d="M38 61 Q50 71 62 61" fill="none" stroke="#141414" stroke-width="3.2" stroke-linecap="round"/>
    <ellipse cx="27" cy="58" rx="6" ry="3.5" fill="#F7A8C4"/><ellipse cx="73" cy="58" rx="6" ry="3.5" fill="#F7A8C4"/>
  </svg>`,

  surprised: `<svg viewBox="0 0 100 100" width="56" height="56" aria-hidden="true">
    <circle cx="50" cy="50" r="40" fill="#EF6A66"/>
    <path d="M31 44 Q38 38 45 44 M55 44 Q62 38 69 44" fill="none" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cx="50" cy="63" rx="8" ry="6.5" fill="#141414"/>
  </svg>`,

  wink: `<svg viewBox="0 0 100 100" width="56" height="56" aria-hidden="true">
    <circle cx="50" cy="50" r="40" fill="#EF6A66"/>
    <ellipse cx="38" cy="44" rx="6" ry="8" fill="#fff"/><circle cx="37" cy="46" r="3.6" fill="#141414"/>
    <path d="M56 46 h12" fill="none" stroke="#141414" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M38 62 Q50 70 62 60" fill="none" stroke="#141414" stroke-width="3.2" stroke-linecap="round"/>
  </svg>`,

  thinking: `<svg viewBox="0 0 100 100" width="56" height="56" aria-hidden="true">
    <circle cx="50" cy="50" r="40" fill="#EF6A66"/>
    <ellipse cx="38" cy="46" rx="6" ry="8" fill="#fff"/><circle cx="39" cy="44" r="3.6" fill="#141414"/>
    <ellipse cx="62" cy="46" rx="6" ry="8" fill="#fff"/><circle cx="63" cy="44" r="3.6" fill="#141414"/>
    <path d="M40 65 Q50 59 60 65" fill="none" stroke="#141414" stroke-width="3.2" stroke-linecap="round"/>
  </svg>`,

  shapes: {
    starBlue: `<svg viewBox="0 0 64 64" width="24" height="24" aria-hidden="true"><path d="M32 4 L38 26 L60 32 L38 38 L32 60 L26 38 L4 32 L26 26 Z" fill="#6EA0DC"/></svg>`,
    starGreen: `<svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true"><path d="M32 4 L38 26 L60 32 L38 38 L32 60 L26 38 L4 32 L26 26 Z" fill="#A9C23F"/></svg>`,
    trianglePink: `<svg viewBox="0 0 64 64" width="26" height="26" aria-hidden="true"><path d="M32 8 L58 54 H6 Z" fill="#F7A8C4" stroke="#F7A8C4" stroke-width="6" stroke-linejoin="round"/></svg>`,
    pillYellow: `<svg viewBox="0 0 64 64" width="32" height="18" aria-hidden="true"><rect x="4" y="18" width="56" height="28" rx="14" fill="#F8E4A0"/></svg>`
  }
};
