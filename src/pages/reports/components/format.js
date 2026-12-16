/** Montant arrondi à l'unité, avec la devise (les centimes n'apportent rien sur un tableau de bord). */
export function formatAmount(value, currency) {
  const n = Number(value || 0).toLocaleString("fr-FR", { maximumFractionDigits: 0 });
  return currency ? `${n} ${currency}` : n;
}
