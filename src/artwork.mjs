// A wave/sun club insignia, a hand-drawn Chinese title and one icon family.
const paths={
 play:'<path fill="currentColor" stroke="none" d="M6 3 22 12 6 21Z"/>',
 flag:'<path d="M4 21V4M5 5c6-5 9 4 16-1v11c-7 5-10-4-16 1"/><path fill="currentColor" stroke="none" d="M5 5l5-1v5l-5 1zm5 4 5 1v5l-5-1zm5-4 5-1v5l-5 1z"/>',
 cup:'<path d="M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v4m-5 2h10m-8 0 3-3 3 3"/>',
 solo:'<circle cx="12" cy="14" r="8.2"/><path d="M10 2h4m-2 0v3M12 14l3-4m3-3 2-2"/>',
 duo:'<path d="M3 5.5h6m-6 4h5m8 6h5m-5 4h5M11 2l-1 8 4 4-1 8"/><path d="M8.5 14a3 3 0 0 0-6 0v4m18.5-8V6a3 3 0 0 0-6 0" transform="translate(0 1)"/>',
 users:'<circle cx="8.5" cy="7.6" r="3.65"/><path d="M1.7 20v-1.1a6.8 5.8 0 0 1 13.6 0V20M15 4.2a3.7 3.7 0 0 1 0 7.1m2.9 2.4c2.9.9 4.4 2.4 4.4 5.2v1.1"/>',
 book:'<path d="M12 6c-3-2-6-2-10-1v14c5-1 7-1 10 1 3-2 5-2 10-1V5c-4-1-7-1-10 1Zm0 0v14"/>',
 wheel:'<circle cx="12" cy="12" r="3.5"/><path d="M10 2h4l.7 2.4 2.1.9L19 4l2.7 3-1.5 2 .9 2 1.4.5v3l-2.5.8-1 2 .8 2-2.6 2.2-2.4-1.3-2 .7L12 23H9l-.5-2.7-2-.8-2.1 1-2.4-2.8L3.3 16l-.8-2-1.5-.8V10l2.3-.7.8-2-1.2-2L5.5 3l2.1 1 1.9-.7Z"/>',
 setup:'<path d="M3 6h5m5 0h8M3 17h10m5 0h3"/><circle cx="10.5" cy="6" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 full:'<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/>',
 exitfull:'<path d="M3 9h6V3m12 6h-6V3M9 21v-6H3m12 6v-6h6"/>',
 audio:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 4a11 11 0 0 1 0 16"/>',
 mute:'<path d="M2 9h4l5-4v14l-5-4H2zM16 9l6 6m0-6-6 6"/>',
 left:'<path d="M14.7 4.3 7 12l7.7 7.7"/>',
 right:'<path d="m9 4.3 7.7 7.7L9 19.7"/>',
 speed:'<path d="m4 5 7 7-7 7m9-14 7 7-7 7" stroke-width="3.8" stroke-linejoin="miter"/>',
 arrow:'<path d="M2 12h19m-7-7 7 7-7 7"/>',
 back:'<path d="M22 12H3m7-7-7 7 7 7"/>',
 close:'<path d="m5 5 14 14m0-14L5 19"/>',
 log:'<path d="m3 5 14-3 4 16-14 3z"/><path d="m6 16 3-6 3 3 3-5 5 5"/><circle cx="10" cy="7" r=".55"/>',
 chart:'<path d="M5 3h14l2 2v16H5c-3 0-3-4 0-4h16M3 19V5q0-2 2-2m2 0v14m4-10h6m-6 4h4"/>',
 star:'<path d="m12 2 3 6 7 1-5 5 1.2 7L12 18l-6.2 3L7 14 2 9l7-1Z" fill="currentColor" stroke-width="1.5"/>',
 restart:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
 pause:'<path d="M7.7 5v14m8.6-14v14" stroke-linecap="square" stroke-width="4"/>',
 home:'<path d="m2 11 10-9 10 9m-18-1v11h6v-7h4v7h6V10"/>',
 gamepad:'<path d="M7 5h10q4 0 5 12c0 3-3 3-7 0H9c-4 3-7 3-7 0Q3 5 7 5Z"/><path d="M6 11h4M8 9v4m7-1h.1m2.9-2h.1"/>',
 check:'<path d="M3 12l6 6 12-13" stroke-width="3"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="1.5"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
 mirror:'<path d="M12 2v20M8 6l-6 12h6Zm8 0 6 12h-6Z"/>',
 wing:'<g stroke="none" fill="currentColor"><path d="M0 5l8 2.4 4 5.6 4-5.6L24 5l-4.6 6.2L12 19l-7.4-7.8z"/><circle cx="12" cy="6" r="2.5"/></g>',
 helm:'<path d="M5 14 4 9q8-10 16 0l-1 5-7 5ZM2 21l3-2 4 2 3-2 3 2 4-2 3 2M6 9l6 4 6-4m-6 4v6"/>',
 medal:'<circle cx="12" cy="15" r="6.4"/><path d="m8 10-5-8h6l3 6 3-6h6l-5 8m-4 4v3"/>',
 boost:'<path d="M14 2 4 14h7l-1.4 8L20 10h-7z" fill="currentColor"/>',
 jump:'<path d="m4 12 8-8 8 8m-8-8v14M5 21h14"/>',
 stop:'<path d="M7 6v12m5-12v12m5-12v12M3 4a16 16 0 0 0 0 16M21 4a16 16 0 0 1 0 16"/>',
 camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9c0-4 7-4 6 .3-.3 2-3 2.1-3 4.1M12 17h.02"/>',
 note:'<path d="M9 17V6l12-3v11M9 9l12-3"/><ellipse cx="6" cy="17.7" rx="3.2" ry="2.6"/><ellipse cx="18" cy="14.7" rx="3.2" ry="2.6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 10v7m0-11h.02"/>'
};
export const icon=(name,cls='')=>'<svg viewBox="0 0 24 24" class="ico '+cls+'" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||paths.wing)+'</svg>';
const strokes=[
 // 浪
 'M2 4 28 11 23 26 0 17ZM0 32 24 38 20 53 0 46ZM2 89 15 58 29 61 17 99 0 99ZM47 1 66 1 71 12 93 12 93 61 50 61 50 80 65 75 65 91 31 100 31 12 51 12ZM50 25V31H76V25ZM50 42V48H76V42ZM53 62 71 62 76 70 88 61 98 72 86 81 99 88 90 101Q63 91 53 62Z',
 // 尖
 'M40 0H59V42L53 48H32L27 34H39Q40 34 40 31ZM18 5 35 11Q29 33 11 44L0 31Q13 21 18 5ZM63 12 78 4 99 32 83 43ZM-2 53H39V49H58V53H99L94 70H66Q75 82 100 85L89 101Q62 97 49 79Q38 95 5 101L-3 85Q22 82 32 70H-7Z',
 // 飞
 'M-3 8H60Q51 28 55 50Q60 76 76 80L80 65 98 75 91 96 80 101Q47 99 38 67Q31 48 36 26H-9ZM60 31 83 14 96 27 70 43ZM58 56 68 43 99 55 92 71Z',
 // 行
 'M23 0 42 5Q30 28 4 36L0 20Q16 14 23 0ZM25 28 42 33 30 51V99H12V62L3 67-3 50Q15 43 25 28ZM48 5H98L94 23H43ZM43 36H103L99 54H86V89L78 99H51L46 82H65Q67 82 67 79V54H38Z',
 // 社
 'M10 1H29L36 16 20 20H45L42 35 32 49 48 60 39 73 31 66V99H14V68L5 75-1 56Q14 48 24 36H1L5 20H18ZM61 0H79V29H100L96 46H79V80H101L97 97H36L40 80H61V46H44L48 29H61Z'
];
export function titleArt(){
 const glyphs=strokes.map((p,i)=>'<path id="type'+i+'" transform="translate('+(i*107)+','+(i===2?'-2':'0')+')" fill-rule="evenodd" d="'+p+'"/>').join('');
 return `<svg class="wordmark" viewBox="-10 -8 660 230" role="img" aria-label="浪尖飞行社 WINGTIDE">
 <defs><g id="typeface">${glyphs}</g></defs>
 <g transform="translate(4 53) rotate(-5)">
  <circle cx="327" cy="42" r="79" fill="#ff6428"/>
  <path fill="#ffae28" d="M255 12A79 79 0 0 1 402 14L344 11 367 7Z"/>
  <g fill="#fff"><path d="M358-19q20-6 32 3 8-12 36-13-23 6-34 22-12-10-34-12Zm57 12q12-1 18 6 8-7 22-6-15 3-23 12-6-8-17-12Z"/></g>
  <path fill="#ff5b25" d="M14 26 197 26 69 38ZM0 65 129 63 98 74ZM-10 102 261 94 85 114ZM420 89 630 63 499 96ZM236 113 573 90 523 129 296 143Z"/>
  <path fill="#082c4e" d="M41 114 183 98 580 74 553 111 478 124 446 149 21 138 130 126Z"/>
  <g transform="translate(78 0) skewX(-13)">
   <use href="#typeface" stroke="#082b4c" stroke-width="10" stroke-linejoin="round" y="10" fill="#092b4b"/>
   <use href="#typeface" stroke="#0a365a" stroke-width="10" stroke-linejoin="round" y="2" fill="#193c64"/>
   <use href="#typeface" fill="#72dfff" y="5"/>
   <use href="#typeface" fill="#fff"/>
   <use href="#type2" fill="#ffed4a"/>
  </g>
  <path fill="#ff5b26" d="M77 111H543L479 147 13 143Z"/>
  <path fill="#ffe829" d="M-1 122 126 118 109 128ZM69 134H127L104 140Z"/>
  <path fill="#092c50" d="M132 112H489L461 149H108Z"/>
  <g transform="translate(164 141) skewX(-19) scale(1.31 1)">
    <text x="0" y="0" fill="#fffbe7" font-family="Race,Impact,sans-serif" font-weight="900" font-size="38" textLength="211" lengthAdjust="spacingAndGlyphs" letter-spacing="3">WINGTIDE</text>
  </g>
  <path fill="#fff" d="M132 118h14l-9 9h-14zM444 134h12l-9 10h-12z"/>
  <path fill="#ffe92d" d="m475 138 20-22h15Z"/>
 </g></svg>`;
}
export const stamp=(got=true)=>'<span class="stamp '+(got?'got':'')+'">'+icon('wing')+'</span>';
export const badges=mask=>'<span class="badges">'+[1,2,4].map(x=>stamp(mask&x)).join('')+'</span>';
export function ribbon(color='#ffec43'){
 return '<svg aria-hidden="true" class="ribbon" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M4 6 100 0 96 94 0 100Z" fill="'+color+'"/></svg>';
}
