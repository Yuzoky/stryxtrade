// Le nom simple de chaque signal, et ce qu'il raconte. Les chiffres viennent de modele.json, pas d'ici.
export const SIGNAUX = {
  double_creux: ['Double creux', 'Le prix est tombé deux fois au même endroit, puis il est repassé au-dessus du sommet entre les deux.'],
  double_sommet: ['Double sommet', 'Le prix a buté deux fois au même endroit, puis il est repassé sous le creux entre les deux.'],
  tete_epaules_inversee: ['Tête-épaules inversée', 'Trois creux, celui du milieu plus bas, puis le prix passe au-dessus de la ligne de cou.'],
  tete_epaules: ['Tête-épaules', 'Trois sommets, celui du milieu plus haut, puis le prix passe sous la ligne de cou.'],
  triangle_ascendant: ['Triangle ascendant', 'Un plafond plat et des creux de plus en plus hauts, puis le plafond casse.'],
  triangle_descendant: ['Triangle descendant', 'Un plancher plat et des sommets de plus en plus bas, puis le plancher casse.'],
  support_casse: ['Support cassé', 'Le prix ferme sous son dernier creux.'],
  support_repris: ['Support repris', 'Le prix était passé sous son dernier creux, il est déjà revenu au-dessus.'],
  marteau: ['Marteau', 'Après une baisse, une bougie avec une longue mèche en bas.'],
  etoile_filante: ['Étoile filante', 'Après une hausse, une bougie avec une longue mèche en haut.'],
  avalement_haussier: ['Avalement haussier', 'Une grande bougie verte recouvre la rouge de la veille.'],
  avalement_baissier: ['Avalement baissier', 'Une grande bougie rouge recouvre la verte de la veille.'],
  etoile_du_matin: ['Étoile du matin', 'Grande rouge, petite bougie, puis grande verte.'],
  trois_soldats: ['Trois bougies vertes', 'Trois jours de hausse de suite.'],
  doji: ['Doji', 'Le prix finit la journée là où il l’avait commencée : hésitation.'],
  croisement_dore: ['Croisement doré', 'La moyenne de 50 jours passe au-dessus de celle de 200 jours.'],
  croisement_de_la_mort: ['Croisement de la mort', 'La moyenne de 50 jours passe sous celle de 200 jours.'],
  au_dessus_moyenne_200: ['Au-dessus de la moyenne 200 jours', 'Le prix est plus haut que sa moyenne des 200 derniers jours.'],
  sous_moyenne_200: ['Sous la moyenne 200 jours', 'Le prix est plus bas que sa moyenne des 200 derniers jours.'],
  passe_dessus_moyenne_50: ['Repasse la moyenne 50 jours', 'Le prix vient de repasser au-dessus de sa moyenne de 50 jours.'],
  rsi_sous_30: ['RSI sous 30', 'Beaucoup de baisse en peu de temps (« survendu »).'],
  rsi_remonte_30: ['RSI remonte au-dessus de 30', 'La pression de vente vient de ralentir.'],
  rsi_sur_70: ['RSI au-dessus de 70', 'Beaucoup de hausse en peu de temps (« suracheté »).'],
  macd_monte: ['MACD croise vers le haut', 'L’élan récent devient plus fort que l’élan moyen.'],
  macd_baisse: ['MACD croise vers le bas', 'L’élan récent devient plus faible que l’élan moyen.'],
  sous_bande_bollinger: ['Sous la bande de Bollinger', 'Prix anormalement bas par rapport aux 20 derniers jours.'],
  sur_bande_bollinger: ['Au-dessus de la bande de Bollinger', 'Prix anormalement haut par rapport aux 20 derniers jours.'],
  bollinger_serre_puis_monte: ['Calme plat puis hausse', 'Après une longue période très calme, le prix sort par le haut.'],
  record_20_jours: ['Plus haut depuis 20 jours', 'Le prix dépasse tous ceux des 20 derniers jours.'],
  record_55_jours: ['Plus haut depuis 55 jours', 'Le prix dépasse tous ceux des 55 derniers jours.'],
  creux_20_jours: ['Plus bas depuis 20 jours', 'Le prix passe sous tous ceux des 20 derniers jours.'],
  chute_20_en_un_jour: ['Chute de 20 % en un jour', 'Un effondrement brutal.'],
  moitie_du_sommet_90j: ['Moitié du sommet', 'Le prix vaut moins de la moitié de son sommet des 90 derniers jours.'],
  monte_30_en_7j: ['+30 % en 7 jours', 'La montée est déjà faite, et très vite.'],
  volume_x3_en_hausse: ['Explosion des échanges en hausse', 'Trois fois plus d’échanges que d’habitude, et le prix monte.'],
  volume_x3_en_baisse: ['Explosion des échanges en baisse', 'Trois fois plus d’échanges que d’habitude, et le prix baisse.'],
};
/** Les seuls signaux qui ont fait perdre plus que la moyenne de façon nette, sur 30 jours. */
export const DANGERS = ['chute_20_en_un_jour', 'volume_x3_en_baisse', 'volume_x3_en_hausse', 'monte_30_en_7j'];

/** Ce que la mesure permet de dire, sans plus. m = bilan d'un signal. */
export function verdict(m) {
  if (!m) return ['pas mesuré', 'doux'];
  const [bas, haut] = m.mieux_marge;
  if (bas > 0) return ['mieux que la moyenne', 'hausse'];
  if (haut < 0) return ['moins bien que la moyenne', 'baisse'];
  return ['pas d’avantage prouvé', 'doux'];
}
