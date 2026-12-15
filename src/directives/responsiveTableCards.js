/* Sur mobile, chaque ligne de tableau devient une carte de liste.
 * Chaque cellule reçoit son libellé de colonne (data-mobile-label) et un rôle
 * (data-mobile-role) : « id » (masqué), « title » (en-tête de carte), « actions » (pied de carte). */
const ID_RE = /^(id|#|n°|no\.?)$/i;
const ACTIONS_RE = /^(actions?|opérations?)$/i;

function cellRole(label, index, titleIndex) {
  if (ID_RE.test(label)) return "id";
  if (!label || ACTIONS_RE.test(label)) return "actions";
  if (index === titleIndex) return "title";
  return null;
}

function applyCellLabels(table) {
  const headers = Array.from(
    table.querySelectorAll("thead tr:last-child th"),
    (header) => header.textContent.trim().replace(/\s+/g, " "),
  );
  const wrapper = table.parentElement;

  if (!wrapper) return;

  if (!headers.length) {
    wrapper.classList.remove("mobile-table-cards");
    table.querySelectorAll("tbody td[data-mobile-label], tbody td[data-mobile-role]").forEach((cell) => {
      delete cell.dataset.mobileLabel;
      delete cell.dataset.mobileRole;
    });
    return;
  }

  // Première colonne « métier » (ni identifiant, ni actions, ni case à cocher) = titre de la carte.
  const titleIndex = headers.findIndex((label) => label && !ID_RE.test(label) && !ACTIONS_RE.test(label));

  wrapper.classList.add("mobile-table-cards");
  table.querySelectorAll("tbody tr").forEach((row) => {
    Array.from(row.cells).forEach((cell) => {
      const label = headers[cell.cellIndex];

      if (cell.colSpan > 1) {
        delete cell.dataset.mobileLabel;
        delete cell.dataset.mobileRole;
        return;
      }

      if (label) cell.dataset.mobileLabel = label;
      else delete cell.dataset.mobileLabel;

      const hasCheckboxOnly = !label && cell.querySelector('input[type="checkbox"]') && !cell.textContent.trim();
      const role = hasCheckboxOnly ? "select" : cellRole(label, cell.cellIndex, titleIndex);
      if (role) cell.dataset.mobileRole = role;
      else delete cell.dataset.mobileRole;
    });
  });
}

export const responsiveTableCards = {
  mounted: applyCellLabels,
  updated: applyCellLabels,
  unmounted(table) {
    table.parentElement?.classList.remove("mobile-table-cards");
  },
};
