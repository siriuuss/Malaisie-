/* Localization. English is required by CrazyGames and is the fallback. */
(function () {
  'use strict';

  const STRINGS = {
    en: {
      hintDesktop: 'Move the mouse or use ← → to steer',
      hintTouch: 'Slide your finger to steer',
      hintGoal: 'Collect gems, avoid red rocks, reach the core!',
      fuel: 'FUEL', hull: 'HULL',
      garage: 'Garage',
      best: 'Best',
      goal: 'Core',
      drill: 'DRILL!',
      daily: 'Daily gift',
      dailyReady: 'Daily gift: +{n}',
      dailyDone: 'Next gift in {t}',
      dailyClaimed: 'Day {d} gift: +{n} coins!',
      dailyDouble: 'Watch an ad: x2 gift',
      outOfFuel: 'Out of fuel!',
      destroyed: 'Your drill broke down!',
      depth: 'Depth',
      newBest: 'New record!',
      earned: 'Coins earned',
      toGarage: 'Garage',
      doubleCoins: 'Watch an ad: +{n}',
      availableIn: 'Bonus ready in {t}',
      refuelQ: 'Refuel?',
      refuelSub: 'Keep drilling with a full tank',
      watchAd: 'Watch an ad',
      payCoins: 'Pay {n}',
      noThanks: 'No thanks',
      paused: 'Paused',
      resume: 'Resume',
      quit: 'End run',
      soundOn: 'Sound: On',
      soundOff: 'Sound: Off',
      lvl: 'Lv {n}',
      max: 'Max',
      locked: 'Reach {n} m',
      adNotAvailable: 'No ad available right now. Try again later!',
      adblockNotice: 'Ad rewards are turned off while an ad blocker is active.',
      reward: '+{n} coins!',
      notEnough: 'Not enough coins',
      newLayer: 'New layer: {name}!',
      victoryTitle: 'You reached the core!',
      victorySub: 'The planet has no secrets for you. Keep digging to beat your record!',
      victoryBonus: 'Core bonus',
      keepDrilling: 'Keep drilling',
      upgradeHint: 'Spend your coins on upgrades, then drill again!',
      rockHint: 'Red rocks are too hard: upgrade your Drill Power!',
      tier: 'Tier {n}',
      up: {
        fuel: 'Fuel Tank', speed: 'Engine', hull: 'Hull', power: 'Drill Power',
        cooling: 'Cooling', magnet: 'Gem Magnet', value: 'Gem Value', steer: 'Handling'
      },
      layers: ['Topsoil', 'Clay', 'Granite', 'Basalt', 'Magma', 'Core']
    },
    fr: {
      hintDesktop: 'Bouge la souris ou utilise ← → pour diriger',
      hintTouch: 'Glisse ton doigt pour diriger',
      hintGoal: 'Ramasse les gemmes, évite les roches rouges, atteins le noyau !',
      fuel: 'ESSENCE', hull: 'COQUE',
      garage: 'Garage',
      best: 'Record',
      goal: 'Noyau',
      drill: 'FORER !',
      daily: 'Cadeau du jour',
      dailyReady: 'Cadeau du jour : +{n}',
      dailyDone: 'Prochain cadeau dans {t}',
      dailyClaimed: 'Cadeau du jour {d} : +{n} pièces !',
      dailyDouble: 'Regarder une pub : cadeau x2',
      outOfFuel: 'Plus d’essence !',
      destroyed: 'Ta foreuse est cassée !',
      depth: 'Profondeur',
      newBest: 'Nouveau record !',
      earned: 'Pièces gagnées',
      toGarage: 'Garage',
      doubleCoins: 'Regarder une pub : +{n}',
      availableIn: 'Bonus prêt dans {t}',
      refuelQ: 'Refaire le plein ?',
      refuelSub: 'Continue à creuser avec le réservoir plein',
      watchAd: 'Regarder une pub',
      payCoins: 'Payer {n}',
      noThanks: 'Non merci',
      paused: 'Pause',
      resume: 'Reprendre',
      quit: 'Arrêter',
      soundOn: 'Son : activé',
      soundOff: 'Son : coupé',
      lvl: 'Niv. {n}',
      max: 'Max',
      locked: 'Atteins {n} m',
      adNotAvailable: 'Aucune pub disponible pour le moment. Réessaie plus tard !',
      adblockNotice: 'Les récompenses par pub sont désactivées avec un bloqueur de pubs.',
      reward: '+{n} pièces !',
      notEnough: 'Pas assez de pièces',
      newLayer: 'Nouvelle couche : {name} !',
      victoryTitle: 'Tu as atteint le noyau !',
      victorySub: 'La planète n’a plus de secret pour toi. Continue de creuser pour battre ton record !',
      victoryBonus: 'Bonus du noyau',
      keepDrilling: 'Continuer',
      upgradeHint: 'Dépense tes pièces en améliorations, puis repars forer !',
      rockHint: 'Les roches rouges sont trop dures : améliore ta Puissance !',
      tier: 'Niveau {n}',
      up: {
        fuel: 'Réservoir', speed: 'Moteur', hull: 'Coque', power: 'Puissance',
        cooling: 'Refroidissement', magnet: 'Aimant', value: 'Valeur des gemmes', steer: 'Maniabilité'
      },
      layers: ['Terre', 'Argile', 'Granit', 'Basalte', 'Magma', 'Noyau']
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
      if (vars && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
      return s;
    }
  };
})();
