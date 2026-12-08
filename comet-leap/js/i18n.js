/* Localization. English is required by CrazyGames and is the fallback.
   The language is chosen from the SDK's systemInfo locale (see game.js). */
(function () {
  'use strict';

  const STRINGS = {
    en: {
      hintDesktop: 'Click or press SPACE to leap!',
      hintTouch: 'Tap to leap!',
      hintGoal: 'Fly to the next planet!',
      best: 'Best',
      score: 'Score',
      newBest: 'New best!',
      continueQ: 'Continue?',
      watchAd: 'Watch an ad',
      payStars: 'Use {n} stars',
      noThanks: 'No thanks',
      playAgain: 'Play again',
      shop: 'Shop',
      doubleStars: 'Watch an ad: +{n}',
      availableIn: 'Bonus ready in {t}',
      paused: 'Paused',
      resume: 'Resume',
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      back: 'Back',
      comets: 'Comets',
      upgrades: 'Upgrades',
      magnet: 'Star Magnet',
      magnetDesc: 'Pulls nearby stars to you',
      stability: 'Stable Orbits',
      stabilityDesc: 'Planets last longer',
      equip: 'Equip',
      equipped: 'Equipped',
      max: 'Max',
      freeStars: 'Watch an ad: +{n}',
      adNotAvailable: 'No ad available right now. Try again later!',
      adblockNotice: 'Ad rewards are turned off while an ad blocker is active.',
      rewardStars: '+{n} ★',
      bought: 'Unlocked!',
      notEnough: 'Not enough stars',
      reasonCollapse: 'Your planet collapsed!',
      reasonLost: 'Lost in space!',
      reasonAsteroid: 'Hit by an asteroid!',
      reasonHole: 'Swallowed by a black hole!',
      skip: 'SKIP +{n}',
      revived: 'Back in orbit!',
      skins: ['Spark', 'Ember', 'Mint', 'Rose', 'Solar', 'Plasma', 'Aurora', 'Void']
    },
    fr: {
      hintDesktop: 'Clique ou appuie sur ESPACE pour sauter !',
      hintTouch: 'Touche l’écran pour sauter !',
      hintGoal: 'Vole jusqu’à la planète suivante !',
      best: 'Record',
      score: 'Score',
      newBest: 'Nouveau record !',
      continueQ: 'Continuer ?',
      watchAd: 'Regarder une pub',
      payStars: 'Utiliser {n} étoiles',
      noThanks: 'Non merci',
      playAgain: 'Rejouer',
      shop: 'Boutique',
      doubleStars: 'Regarder une pub : +{n}',
      availableIn: 'Bonus prêt dans {t}',
      paused: 'Pause',
      resume: 'Reprendre',
      soundOn: 'Son : activé',
      soundOff: 'Son : coupé',
      back: 'Retour',
      comets: 'Comètes',
      upgrades: 'Améliorations',
      magnet: 'Aimant à étoiles',
      magnetDesc: 'Attire les étoiles proches',
      stability: 'Orbites stables',
      stabilityDesc: 'Les planètes durent plus longtemps',
      equip: 'Équiper',
      equipped: 'Équipée',
      max: 'Max',
      freeStars: 'Regarder une pub : +{n}',
      adNotAvailable: 'Aucune pub disponible pour le moment. Réessaie plus tard !',
      adblockNotice: 'Les récompenses par pub sont désactivées avec un bloqueur de pubs.',
      rewardStars: '+{n} ★',
      bought: 'Débloqué !',
      notEnough: 'Pas assez d’étoiles',
      reasonCollapse: 'Ta planète s’est effondrée !',
      reasonLost: 'Perdu dans l’espace !',
      reasonAsteroid: 'Touché par un astéroïde !',
      reasonHole: 'Avalé par un trou noir !',
      skip: 'SAUT +{n}',
      revived: 'De retour en orbite !',
      skins: ['Étincelle', 'Braise', 'Menthe', 'Rose', 'Soleil', 'Plasma', 'Aurore', 'Néant']
    }
  };

  let lang = 'en';

  window.I18N = {
    setLocale(locale) {
      const code = String(locale || '').slice(0, 2).toLowerCase();
      lang = STRINGS[code] ? code : 'en';
      document.documentElement.lang = lang;
      return lang;
    },
    get lang() { return lang; },
    t(key, vars) {
      let s = STRINGS[lang][key];
      if (s === undefined) s = STRINGS.en[key];
      if (s === undefined) return key;
      if (vars && typeof s === 'string') {
        s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
      }
      return s;
    }
  };
})();
