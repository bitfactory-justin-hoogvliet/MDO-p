// Pure show: vinkt de verwerkingsstappen één voor één af en gaat dan door naar het controlescherm.
(function () {
  // Een nieuwe verwerking begint altijd met een schone controle-toestand.
  try { sessionStorage.removeItem('mdo:' + window.MDO.slug); } catch (e) { /* sessionStorage niet beschikbaar */ }

  var items = document.querySelectorAll('#process li');
  var next = document.getElementById('process-next');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var delay = reduce ? 150 : 800;
  var i = 0;

  function tick() {
    if (i > 0) { items[i - 1].classList.remove('busy'); items[i - 1].classList.add('done'); }
    if (i >= items.length) {
      document.getElementById('process-note').textContent = 'Klaar. De resultaten zijn een voorstel dat u gaat controleren.';
      next.hidden = false;
      next.focus();
      setTimeout(function () { window.location.href = window.MDO.next; }, reduce ? 600 : 1500);
      return;
    }
    items[i].classList.add('busy');
    i++;
    setTimeout(tick, delay);
  }
  tick();
})();
