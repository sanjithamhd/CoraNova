/* CoraNova Investigations (staff page): tour steps (the engine is shared/tour.js).
   Signed in, the tour opens each tab in turn and points at its main tools; signed out, it explains the sign-in. */
(function () {
  'use strict';
  function signedIn() { var t = document.getElementById('tabs'); return !!t && !t.hidden; }
  function signedOut() { return !signedIn(); }
  function tab(name) { return function () { var b = document.querySelector('#tabs [data-tab="' + name + '"]'); if (b && !b.classList.contains('on')) b.click(); }; }
  function card(id) { return function () { var e = document.getElementById(id); return e && e.closest('.card'); }; }

  var STEPS = [
    { el: null,
      en: ['Welcome to Investigations', 'This is where rangers and scientists review satellite alerts and citizen reports, ask people on the shore to check a spot, and record field investigations.'] },
    { el: '.login', when: signedOut,
      en: ['Staff sign in', 'Sign in with a staff account to see the alerts, reports and investigations. Judges: use the account given in the submission form.'] },
    { el: null, when: signedOut,
      en: ['After you sign in', 'Start the tour again once you are signed in and it will walk you through each tab.'] },

    { el: '#tabs', when: signedIn,
      en: ['Four sections', 'Citizen reports, Satellite alerts, Verification requests and Investigations. The tour opens each one in turn.'] },

    { el: 'details.import', when: signedIn, before: tab('alerts'), wait: 500,
      en: ['Import satellite alerts', 'Alerts come from the Earth Engine console as a CSV file. Importing the same date again updates the numbers and keeps your notes.'] },
    { el: function () { var m = document.getElementById('main'); return m && m.querySelector('.filters'); }, when: signedIn, before: tab('alerts'), wait: 200,
      en: ['Filter the alerts', 'Choose a satellite date, a status or a confidence level. Try 2026-12-06 for the 17 real patches from 6 December 2026.'] },
    { el: '.mapcard', when: signedIn,
      en: ['Map of alerts', 'Each dot is an alert, coloured by confidence (high, medium, low). Citizen reports can be shown too. Click a dot for its details and history.'] },
    { el: function () { return document.querySelector('#alist .alert-card'); }, when: signedIn, wait: 400,
      en: ['An alert card', 'Each alert shows its confidence, the evidence score, how far each index is from normal, the evidence checks for and against, and a progress tracker from detection to response.'] },

    { el: function () { var e = document.getElementById('rid'); return e && e.closest('.card'); }, when: signedIn, before: tab('requests'), wait: 500,
      en: ['“Satellite asks you”', 'Turn an alert into a request for people near the spot: fill in the ID, place and date, then create it.'] },
    { el: '#rqr', when: signedIn,
      en: ['Link, QR code and WhatsApp', 'The request gets a link, a QR code to print at the harbour and a ready message in Arabic and English. Reports sent through it appear under Citizen reports with this ID.'] },

    { el: card('inew'), when: signedIn, before: tab('investigations'), wait: 500,
      en: ['Open an investigation', 'Enter the alert ID and who is going. The field checklist records findings, oxygen and gas readings, the lab result and the response.'] },
    { el: null, when: signedIn,
      en: ['Only a lab result confirms a bloom', 'CoraNova will not let anyone mark an alert “bloom confirmed” without a laboratory result. Satellite signals and reports are supporting evidence.'] },

    { el: function () { var m = document.getElementById('main'); return m && m.querySelector('.filters'); }, when: signedIn, before: tab('reports'), wait: 500,
      en: ['Citizen reports', 'Photos, places and smells sent by the public. Filter by request ID to see the answers to one “Satellite asks you” request.'] },
    { el: '#who', when: signedIn,
      en: ['Your account', 'Who is signed in, and the sign-out button. That is the tour.'] }
  ];

  CoraNovaTour({
    id: 'staff',
    steps: STEPS,
    invite: false,
    mount: function (btn) { var who = document.getElementById('who'); who.parentNode.insertBefore(btn, who); }
  });
})();
