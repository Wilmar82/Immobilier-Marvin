// Marvin Garcia - menu mobile et envoi des formulaires

// Cle Web3Forms : collez-la entre les apostrophes pour utiliser ce service.
// Tant qu'elle est vide, les formulaires passent par FormSubmit.
var CLE_WEB3FORMS = '51b4efe5-017f-44e1-87cb-2ce8526a765f';

// Au-dela de ce delai (en secondes), le visiteur peut envoyer sa demande par WhatsApp ou e-mail.
var DELAI = 8;

(function () {
  var bouton = document.getElementById('menu'), nav = document.getElementById('nav');
  function basculer(ouvrir) {
    nav.classList.toggle('ouvert', ouvrir);
    bouton.setAttribute('aria-expanded', String(ouvrir));
    bouton.textContent = ouvrir ? 'Fermer' : 'Menu';
  }
  bouton.addEventListener('click', function () { basculer(!nav.classList.contains('ouvert')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') basculer(false); });

  // Prepare la demande pour le service choisi
  function preparer(form) {
    var donnees = new FormData(form);
    if (!CLE_WEB3FORMS) return { url: form.action, donnees: donnees };
    // Objet propre a chaque demande, pour que la messagerie ne les regroupe pas
    var sujet = donnees.get('_subject') + ' : ' + [donnees.get('Nom') || donnees.get('Apporteur_nom'), donnees.get('Commune')].filter(Boolean).join(', ');
    ['_subject', '_template', '_captcha', '_honey'].forEach(function (n) { donnees.delete(n); });
    if (!donnees.get('email')) donnees.delete('email');
    donnees.append('access_key', CLE_WEB3FORMS);
    donnees.append('subject', sujet);
    return { url: 'https://api.web3forms.com/submit', donnees: donnees };
  }

  // Redige la meme demande en texte, pour WhatsApp et l'e-mail
  function rediger(form) {
    var lignes = ['Bonjour Marvin,', ''];
    new FormData(form).forEach(function (valeur, nom) {
      if (nom.charAt(0) !== '_' && valeur) lignes.push(nom.replace(/_/g, ' ') + ' : ' + valeur);
    });
    return lignes.join('\n');
  }

  function lien(texte, adresse, style) {
    var a = document.createElement('a');
    a.className = 'b ' + style; a.href = adresse; a.textContent = texte;
    if (adresse.indexOf('https') === 0) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }

  document.querySelectorAll('form').forEach(function (form) {
    var envoi = form.querySelector('button'), statut = form.querySelector('.statut'), texte = envoi.textContent;
    var secours = document.createElement('div');
    secours.className = 'act t secours'; secours.hidden = true;
    statut.after(secours);

    function proposer(message) {
      var demande = encodeURIComponent(rediger(form)), sujet = encodeURIComponent(form.elements._subject.value);
      statut.textContent = message;
      secours.replaceChildren(
        lien('Envoyer par WhatsApp', 'https://wa.me/33687248964?text=' + demande, 'plein'),
        lien('Envoyer par e-mail', 'mailto:mgarcia@advance-immobilier.com?subject=' + sujet + '&body=' + demande.replace(/%0A/g, '%0D%0A'), 'trait'));
      secours.hidden = false;
      envoi.disabled = false; envoi.textContent = texte;
    }

    // Controle des champs avec un message toujours visible sous le bouton
    form.noValidate = true;
    function nomDuChamp(champ) { return champ.closest('label').firstChild.textContent.replace('*', '').trim(); }
    function verifier() {
      var fautifs = Array.prototype.filter.call(form.elements, function (c) { return c.willValidate && !c.checkValidity(); });
      Array.prototype.forEach.call(form.elements, function (c) { c.removeAttribute('aria-invalid'); });
      if (!fautifs.length) return true;
      fautifs.forEach(function (c) { c.setAttribute('aria-invalid', 'true'); });
      secours.hidden = true;
      var vides = fautifs.filter(function (c) { return c.validity.valueMissing && c.type !== 'checkbox'; }).map(nomDuChamp);
      var messages = [];
      if (vides.length) messages.push('Il manque : ' + vides.join(', ') + '.');
      if (fautifs.some(function (c) { return c.type === 'email'; })) messages.push("L'adresse e-mail n'est pas complète. Corrigez-la ou laissez ce champ vide.");
      if (fautifs.some(function (c) { return c.type === 'checkbox'; })) messages.push("Cochez la case pour confirmer l'accord de la personne.");
      statut.textContent = messages.join(' ');
      fautifs[0].focus({ preventScroll: true });
      return false;
    }
    form.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid'); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!verifier()) return;
      var envoiEnCours = form.dataset.numero = String(Number(form.dataset.numero || 0) + 1);
      var actuel = function () { return form.dataset.numero === envoiEnCours; };
      var requete = preparer(form);
      envoi.disabled = true; envoi.textContent = 'Envoi en cours…'; statut.textContent = ''; secours.hidden = true;
      var minuterie = setTimeout(function () {
        if (actuel()) proposer("L'envoi prend plus de temps que prévu. Votre demande est déjà rédigée : transmettez-la en un clic.");
      }, DELAI * 1000);

      fetch(requete.url, { method: 'POST', body: requete.donnees, headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .then(function (d) {
          if (String(d.success) !== 'true') throw new Error();
          clearTimeout(minuterie);
          if (!actuel()) return;
          statut.textContent = 'Merci, votre message est bien parti. Je vous recontacte rapidement.';
          secours.hidden = true; envoi.disabled = false; envoi.textContent = texte;
          form.reset();
        })
        .catch(function () {
          clearTimeout(minuterie);
          if (actuel()) proposer("L'envoi automatique n'a pas abouti. Votre demande est déjà rédigée : transmettez-la en un clic, ou appelez-moi au 06 87 24 89 64.");
        });
    });
  });
})();
