/* CoraNova shared icons: simple, consistent inline SVG (24x24, 2px stroke, currentColor).
   Used by citizen/app.js and staff/app.js. Icons are decorative (aria-hidden) and are
   always shown next to a text label. If this file fails to load, the pages still work
   (they fall back to text only). */
(function () {
  'use strict';
  var P = {
    // Report categories
    water_colour: '<path d="M12 3.5c3 3.6 6 7.1 6 10.5a6 6 0 0 1-12 0c0-3.4 3-6.9 6-10.5z"/><path d="M8.3 14.6c1.2-.9 2.4-.9 3.7 0s2.4.9 3.7 0"/>',
    dead_fish: '<path d="M2.5 12c2.6-3.4 6.1-5 9.6-5 2.9 0 5.1 1.5 6.4 3.1L21.5 8v8l-3-2.1C17.2 15.5 15 17 12.1 17c-3.5 0-7-1.6-9.6-5z"/><path d="M6.6 10.4l2 2m0-2l-2 2"/>',
    marine_animal: '<ellipse cx="12" cy="13" rx="5.2" ry="4.6"/><circle cx="12" cy="5.6" r="1.9"/><path d="M12 7.5v1M7.6 10.4L4.6 8.4M16.4 10.4l3-2M7.6 15.6l-3 2M16.4 15.6l3 2M12 17.6v2.2M9.6 13h4.8"/>',
    oil_tar: '<path d="M12 3c2.2 2.6 4 4.9 4 7a4 4 0 0 1-8 0c0-2.1 1.8-4.4 4-7z"/><path d="M2.5 17.5c1.6-1.2 3.2-1.2 4.8 0s3.2 1.2 4.8 0 3.2-1.2 4.8 0 3.2 1.2 4.6 0"/><path d="M2.5 21c1.6-1.2 3.2-1.2 4.8 0s3.2 1.2 4.8 0 3.2-1.2 4.8 0 3.2 1.2 4.6 0"/>',
    litter: '<path d="M10 2.5h4"/><path d="M10.5 2.5v3.3L8.6 8.4A3 3 0 0 0 8 10.2V20a1.5 1.5 0 0 0 1.5 1.5h5A1.5 1.5 0 0 0 16 20v-9.8a3 3 0 0 0-.6-1.8l-1.9-2.6V2.5"/><path d="M8 13.5h8"/>',
    other: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.9"/><path d="M12 17.3h.01"/>',

    // Interface
    arrow_back: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
    arrow_forward: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    camera: '<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.5"/>',
    check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
    check_circle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.7 2.7L16.2 9.5"/>',
    alert: '<path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.5"/><path d="M12 17.3h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.7h.01"/>',
    satellite: '<path d="M8.5 11.5l3-3 4 4-3 3z"/><path d="M10 10L6.5 6.5M14 14l3.5 3.5"/><path d="M4 9l2.5-2.5L4 4 1.5 6.5zM20 15l2.5 2.5L20 20l-2.5-2.5z"/><path d="M14.5 20.5a5 5 0 0 0 6-6"/>',
    shield: '<path d="M12 3l7 3v5.5c0 4.6-3 8.1-7 9.5-4-1.4-7-4.9-7-9.5V6l7-3z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
    send: '<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4 18-7z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    dot: '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
    minus_circle: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    x_circle: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6m0-6l-6 6"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    flask: '<path d="M9 3h6"/><path d="M10 3v6L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7.5 15h9"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h11"/>',
    qr: '<rect x="3.5" y="3.5" width="6" height="6" rx="1"/><rect x="14.5" y="3.5" width="6" height="6" rx="1"/><rect x="3.5" y="14.5" width="6" height="6" rx="1"/><path d="M14.5 14.5h2.5v2.5h-2.5zM18.5 18.5h2v2h-2zM14.5 19.5h1.5M20.5 14.5v2"/>',
    inbox: '<path d="M3 13l3-8h12l3 8"/><path d="M3 13v6a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-6h-5l-1.5 2.5h-5L8 13H3z"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="M8.5 10.5l1.5 1.5 3-3M8.5 16h7"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6"/>',
    map: '<path d="M9 4L3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4z"/><path d="M9 4v13.5M15 6.5V20"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>'
  };

  function icon(name, cls) {
    var p = P[name];
    if (!p) return '';
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
  }

  // CoraNova mark: Earth seen from orbit. A satellite at the edge aims its beam at one marked
  // bloom on the water, just off the sandy shore. Same drawing as shared/assets/logo-mark.svg.
  function mark(cls) {
    return '<svg class="cn-mark' + (cls ? ' ' + cls : '') + '" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle class="cn-mark-se" cx="32" cy="39" r="22"/><path class="cn-mark-la" d="M10.33 42.8C19 44.3 27.5 48.2 33 52.4s7.8 4.6 10 5.65A22 22 0 0 1 10.33 42.8z"/><path class="cn-mark-co" d="M10.33 42.8C19 44.3 27.5 48.2 33 52.4s7.8 4.6 10 5.65"/><path class="cn-mark-cn" d="M33 18h2.93l-2.23 25H19.3z"/><path class="cn-mark-bm" d="M33 18L19.6 42.6M35.93 18L33.5 42.6"/><path class="cn-mark-bl" transform="translate(.5 1.8)" d="M20.6 41.8c.4-1.6 2.6-2.4 4.6-1.8 1.4-.9 3.8-.6 4.6.7 1.6.3 2 2 .6 2.8-.8 1.4-3.2 1.6-4.6.9-1.6.8-4 .5-4.8-.6-.6-.4-.6-1.4-.4-2z"/><ellipse class="cn-mark-rg" cx="26.5" cy="43.4" rx="7.6" ry="3.2"/><circle class="cn-mark-ri" cx="32" cy="39" r="22"/><g transform="translate(35 8.5) rotate(-30) scale(.85) translate(-39.4 -10)"><rect class="cn-mark-sa" x="35.9" y="6.5" width="7" height="7" rx="1.2"/><rect class="cn-mark-sa" x="23.4" y="7.6" width="10" height="4.8" rx="1"/><rect class="cn-mark-sa" x="45.4" y="7.6" width="10" height="4.8" rx="1"/><rect class="cn-mark-sa" x="33" y="9.2" width="3.2" height="1.6"/><rect class="cn-mark-sa" x="42.6" y="9.2" width="3.2" height="1.6"/><circle class="cn-mark-dt" cx="39.4" cy="10" r="1.7"/></g></svg>';
  }

  window.CN_ICONS = { icon: icon, mark: mark, names: Object.keys(P) };
})();
