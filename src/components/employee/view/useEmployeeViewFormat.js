import { useI18n } from "../../../i18n/index.js";

/**
 * Formatage partagé par la fiche employé et ses onglets : dates, libellés
 * et couleurs des statuts (présence, congé, contrat, formation).
 */
export function useEmployeeViewFormat() {
  const { t, bcp47 } = useI18n();

  function formatDate(dateStr) {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString(bcp47.value, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function displayRecordStatus(status) {
    const key = String(status || "")
      .toLowerCase()
      .replace(/[\s_-]+/g, "");
    const map = {
      present: t("admin.employees.view.att.present"),
      late: t("admin.employees.view.att.late"),
      halfday: t("admin.employees.view.att.halfDay"),
      leave: t("admin.employees.view.att.leave"),
      absent: t("admin.employees.view.att.absent"),
      weekend: t("admin.employees.view.att.weekend"),
      pending: t("admin.leave.status.pending"),
      approved: t("admin.leave.status.approved"),
      rejected: t("admin.employees.view.leaveStatus.rejected"),
      warning: t("admin.employees.view.leaveStatus.warning"),
      active: t("admin.employees.status.active"),
      inactive: t("admin.employees.status.inactive"),
      onleave: t("admin.employees.status.onLeave"),
      suspended: t("admin.employees.view.status.suspended"),
      terminated: t("admin.employees.status.terminated"),
      retired: t("admin.employees.status.retired"),
      enrolled: t("admin.performance.trainingStatus.enrolled"),
      inprogress: t("admin.performance.trainingStatus.in_progress"),
      completed: t("admin.performance.trainingStatus.completed"),
      cancelled: t("admin.performance.trainingStatus.cancelled"),
    };
    return map[key] || status;
  }

  return { formatDate, displayRecordStatus, statusBadge };
}

const STATUS_BADGES = {
  Present: "bg-success-50 text-success-700",
  Late: "bg-warning-50 text-warning-700",
  "Half Day": "bg-info-50 text-info-700",
  Leave: "bg-secondary-50 text-secondary-700",
  Absent: "bg-error-50 text-error-600",
  Weekend: "bg-neutral-100 text-neutral-500",
  Approved: "bg-success-50 text-success-700",
  Pending: "bg-warning-50 text-warning-700",
  Rejected: "bg-error-50 text-error-600",
  Cancelled: "bg-neutral-100 text-neutral-600",
  Warning: "bg-error-50 text-error-600",
  Assigned: "bg-info-50 text-info-700",
  Returned: "bg-success-50 text-success-700",
};

/** Classes de badge d'un statut (clé d'origine, puis libellé). */
export function statusBadge(kind, label) {
  return STATUS_BADGES[kind] || STATUS_BADGES[label] || "bg-neutral-100 text-neutral-600";
}
