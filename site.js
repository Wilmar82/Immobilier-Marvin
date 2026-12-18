// Marvin Garcia - menu mobile et envoi des formulaires
(function () {
  var bouton = document.getElementById('menu'), nav = document.getElementById('nav');
  function basculer(ouvrir) {
    nav.classList.toggle('ouvert', ouvrir);
    bouton.setAttribute('aria-expanded', String(ouvrir));
    bouton.textContent = ouvrir ? 'Fermer' : 'Menu';
  }
  bouton.addEventListener('click', function () { basculer(!nav.classList.contains('ouvert')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') basculer(false); });

  document.querySelectorAll('form').forEach(function (form) {
    var envoi = form.querySelector('button'), statut = form.querySelector('.statut'), texte = envoi.textContent;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      envoi.disabled = true; envoi.textContent = 'Envoi en cours…'; statut.textContent = '';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .then(function (d) {
          if (String(d.success) !== 'true') throw new Error();
          statut.textContent = 'Merci, votre message est bien parti. Je vous recontacte rapidement.';
          form.reset();
        })
        .catch(function () { statut.textContent = "Votre message n'a pas pu être envoyé. Appelez-moi au 06 87 24 89 64 ou écrivez à mgarcia@advance-immobilier.com."; })
        .finally(function () { envoi.disabled = false; envoi.textContent = texte; });
    });
  });
})();
