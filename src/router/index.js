import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/authStore";
import { translate } from "../i18n/index.js";
import { isPublicPath } from "./publicRoutes.js";
const LandingPage = () => import("../pages/landing/LandingPage.vue");
const Dashboard = () => import("../pages/Dashboard.vue");
const Dashboard2 = () => import("../pages/Dashboard2.vue");
const Employees = () => import("../pages/Employees.vue");
const EmployeeOnboarding = () => import("../pages/EmployeeOnboarding.vue");
const EmployeeOffboarding = () => import("../pages/EmployeeOffboarding.vue");
const EmployeeView = () => import("../pages/EmployeeView.vue");
const NewEmployee = () => import("../pages/NewEmployee.vue");
const Attendance = () => import("../pages/Attendance.vue");
const Shifts = () => import("../pages/attendance/Shifts.vue");
const AttendanceTypes = () => import("../pages/attendance/AttendanceTypes.vue");
const Regularizations = () => import("../pages/attendance/Regularizations.vue");
const AttendanceDevices = () => import("../pages/attendance/AttendanceDevices.vue");
const DailyAttendanceReport = () => import("../pages/attendance/reports/DailyAttendanceReport.vue");
const MonthlyAttendanceSummary = () => import("../pages/attendance/reports/MonthlyAttendanceSummary.vue");
const LateArrivalsReport = () => import("../pages/attendance/reports/LateArrivalsReport.vue");
const OvertimeReport = () => import("../pages/attendance/reports/OvertimeReport.vue");
const DepartmentComparison = () => import("../pages/attendance/reports/DepartmentComparison.vue");
const Payroll = () => import("../pages/Payroll.vue");
const PayrollLayout = () => import("../pages/payroll/PayrollLayout.vue");
const PayrollDashboard = () => import("../pages/payroll/PayrollDashboard.vue");
const PayrollRegisterReport = () => import("../pages/payroll/reports/PayrollRegisterReport.vue");
const DepartmentSummaryReport = () => import("../pages/payroll/reports/DepartmentSummaryReport.vue");
const TaxSummaryReport = () => import("../pages/payroll/reports/TaxSummaryReport.vue");
const EmployeeHistoryReport = () => import("../pages/payroll/reports/EmployeeHistoryReport.vue");
const PayrollComponents = () => import("../pages/payroll/PayrollComponents.vue");
const PayrollModifiers = () => import("../pages/payroll/PayrollModifiers.vue");
const PayrollSalaryStructures = () => import("../pages/payroll/PayrollSalaryStructures.vue");
const PayrollSalaryStructureBuilder = () => import("../pages/payroll/PayrollSalaryStructureBuilder.vue");
const PayrollSettings = () => import("../pages/payroll/PayrollSettings.vue");
const PayrollShow = () => import("../pages/payroll/PayrollShow.vue");
const PayrollAdjustments = () => import("../pages/payroll/PayrollAdjustments.vue");
const PayrollSimulator = () => import("../pages/payroll/PayrollSimulator.vue");
const PayrollExchangeRates = () => import("../pages/payroll/PayrollExchangeRates.vue");
const PayrollPaymentBatches = () => import("../pages/payroll/PayrollPaymentBatches.vue");
const PayrollFinalSettlements = () => import("../pages/payroll/PayrollFinalSettlements.vue");
const PayrollAccountingExport = () => import("../pages/payroll/PayrollAccountingExport.vue");
const PayrollClosures = () => import("../pages/payroll/PayrollClosures.vue");
const PayrollSalarySimulator = () => import("../pages/payroll/PayrollSalarySimulator.vue");
const PayrollAnnualSummary = () => import("../pages/payroll/PayrollAnnualSummary.vue");
const TenantDeadlines = () => import("../pages/tenant/TenantDeadlines.vue");
const Settings = () => import("../pages/Settings.vue");
const LeaveRequests = () => import("../pages/LeaveRequests.vue");
const NewAbsenceRequest = () => import("../pages/NewAbsenceRequest.vue");
const PaySlip = () => import("../pages/PaySlip.vue");
const PerformanceReviews = () => import("../pages/PerformanceReviews.vue");
const Training = () => import("../pages/Training.vue");
const AdminTrainings = () => import("../pages/AdminTrainings.vue");
const AdminEquipments = () => import("../pages/AdminEquipments.vue");
const HrAnalytics = () => import("../pages/reports/HrAnalytics.vue");
const Departments = () => import("../pages/organization/Departments.vue");
const DepartmentDetail = () => import("../pages/DepartmentDetail.vue");
const Recruitment = () => import("../pages/Recruitment.vue");
const CandidateManagement = () => import("../pages/CandidateManagement.vue");
const CompanyInfo = () => import("../pages/CompanyInfo.vue");
const Holidays = () => import("../pages/Holidays.vue");
const Login = () => import("../pages/Login.vue");
const ForgotPassword = () => import("../pages/ForgotPassword.vue");
const ResetPassword = () => import("../pages/ResetPassword.vue");
const Profile = () => import("../pages/Profile.vue");
const Documents = () => import("../pages/Documents.vue");
const Equipment = () => import("../pages/Equipment.vue");
const Notifications = () => import("../pages/Notifications.vue");
const EmployeeCalendar = () => import("../pages/EmployeeCalendar.vue");
const Team = () => import("../pages/organization/Team.vue");
const Designation = () => import("../pages/organization/Designation.vue");
const Sites = () => import("../pages/organization/Sites.vue");
const EmployeeCategoryList = () => import("../pages/employees/EmployeeCategoryList.vue");
const EmployeeProbation = () => import("../pages/EmployeeProbation.vue");
const LeaveTypes = () => import("../pages/leave-management/LeaveTypes.vue");
const CompensatoryOffs = () => import("../pages/leave-management/CompensatoryOffs.vue");
const Expenses = () => import("../pages/expenses/Expenses.vue");
const EmployeeDocuments = () => import("../pages/employee-documents/EmployeeDocuments.vue");
const LeaveBalance = () => import("../pages/leave-management/LeaveBalance.vue");
const LeaveBalanceDetail = () => import("../pages/leave-management/LeaveBalanceDetail.vue");
const LeaveBalanceReport = () => import("../pages/leave-management/reports/LeaveBalanceReport.vue");
const LeaveHistoryReport = () => import("../pages/leave-management/reports/LeaveHistoryReport.vue");
const LeaveComplianceReport = () => import("../pages/leave-management/reports/LeaveComplianceReport.vue");
const LeaveDepartmentStatisticsReport = () => import("../pages/leave-management/reports/LeaveDepartmentStatisticsReport.vue");
const LeaveAnalyticsDashboard = () => import("../pages/leave-management/reports/LeaveAnalyticsDashboard.vue");
const TeamCalendar = () => import("../pages/leave-management/TeamCalendar.vue");
const MyAttendance = () => import("../pages/self-service/MyAttendance.vue");
const MyRegularization = () => import("../pages/self-service/MyRegularization.vue");
const MyLeaveRequests = () => import("../pages/self-service/MyLeaveRequests.vue");
const ApplyForLeave = () => import("../pages/self-service/ApplyForLeave.vue");
const MyLeaveBalance = () => import("../pages/self-service/MyLeaveBalance.vue");
const MyCompensatoryOffs = () => import("../pages/self-service/MyCompensatoryOffs.vue");
const MyExpenses = () => import("../pages/self-service/MyExpenses.vue");
const SubmitExpense = () => import("../pages/self-service/SubmitExpense.vue");
const MyPayslips = () => import("../pages/self-service/MyPayslips.vue");
const MyPayslipShow = () => import("../pages/self-service/MyPayslipShow.vue");
const MyDocuments = () => import("../pages/self-service/MyDocuments.vue");
const MyDocumentRequests = () => import("../pages/self-service/MyDocumentRequests.vue");
const RequestDocument = () => import("../pages/self-service/RequestDocument.vue");
const MyHolidays = () => import("../pages/self-service/MyHolidays.vue");
const RequestLoan = () => import("../pages/self-service/RequestLoan.vue");
const MyLoans = () => import("../pages/self-service/MyLoans.vue");
const MyNotes = () => import("../pages/self-service/MyNotes.vue");
const MyReports = () => import("../pages/self-service/MyReports.vue");
const TenantDashboard = () => import("../pages/tenant/TenantDashboard.vue");
const TenantSubscription = () => import("../pages/tenant/TenantSubscription.vue");
const TenantSubscriptionChange = () => import("../pages/tenant/TenantSubscriptionChange.vue");
const TenantBillings = () => import("../pages/tenant/TenantBillings.vue");
const TenantInvoiceView = () => import("../pages/tenant/TenantInvoiceView.vue");
const TenantUsage = () => import("../pages/tenant/TenantUsage.vue");
const TenantCompanyProfile = () => import("../pages/tenant/TenantCompanyProfile.vue");
const TenantSupport = () => import("../pages/tenant/TenantSupport.vue");
const TenantUsers = () => import("../pages/tenant/TenantUsers.vue");
const ChatPage = () => import("../pages/ChatPage.vue");
import SupAdminLayout from "../components/layout/SupAdminLayout.vue";
const EntreprisesPage = () => import("../pages/sup-admin/entreprises/EntreprisesPage.vue");
const FiscalitesPage = () => import("../pages/sup-admin/fiscalites/FiscalitesPage.vue");
const CotisationsPage = () => import("../pages/sup-admin/cotisations/CotisationsPage.vue");
const CountryRulesPage = () => import("../pages/sup-admin/regles-pays/CountryRulesPage.vue");
const DeclarationsPage = () => import("../pages/sup-admin/declarations/DeclarationsPage.vue");
const PlansPage = () => import("../pages/sup-admin/plans/PlansPage.vue");
const FacturationPage = () => import("../pages/sup-admin/facturation/FacturationPage.vue");
const ParametresPage = () => import("../pages/sup-admin/parametres/ParametresPage.vue");
const StatutsPage = () => import("../pages/sup-admin/statuts/StatutsPage.vue");
const ContactRequestsPage = () => import("../pages/sup-admin/contacts/ContactRequestsPage.vue");
const Forbidden = () => import("../pages/Forbidden.vue");

// Admin-only routes (fallback rôle employé — les permissions affinent ensuite)
const adminOnlyRoutes = [
  "/employees",
  "/employees/new",
  "/employees/edit",
  "/organization",
  "/payroll",
  "/recruitment",
  "/candidates",
  "/settings",
  "/reports",
  "/performance-reviews",
  "/company-info",
  "/entreprise",
  "/holidays",
  "/admin-trainings",
  "/admin-equipments",
  "/leave-management",
  "/attendance",
  "/expenses",
  "/employee-documents",
  "/leave-requests",
  "/departments",
  "/teams",
  "/designations",
  "/sites",
];

/** Préfixe de route → au moins une permission requise */
const routePermissionRules = [
  { prefix: "/sup-admin", anyOf: ["platform.manage", "platform.billing", "platform.roles"] },
  { prefix: "/payroll", anyOf: ["payroll.view", "payroll.manage"] },
  { prefix: "/employees/offboarding", anyOf: ["employees.manage"] },
  { prefix: "/employees/probation", anyOf: ["employees.manage"] },
  { prefix: "/employees", anyOf: ["employees.view", "employees.manage"] },
  { prefix: "/performance-reviews", anyOf: ["employees.view", "employees.manage"] },
  { prefix: "/organization", anyOf: ["organization.manage"] },
  { prefix: "/departments", anyOf: ["organization.manage"] },
  { prefix: "/teams", anyOf: ["organization.manage"] },
  { prefix: "/designations", anyOf: ["organization.manage"] },
  { prefix: "/sites", anyOf: ["organization.manage"] },
  { prefix: "/attendance", anyOf: ["attendance.manage"] },
  { prefix: "/holidays", anyOf: ["organization.manage", "attendance.manage"] },
  { prefix: "/leave-management", anyOf: ["leave.manage"] },
  { prefix: "/leave-requests", anyOf: ["leave.manage"] },
  { prefix: "/expenses", anyOf: ["leave.manage", "payroll.view"] },
  { prefix: "/employee-documents", anyOf: ["leave.manage", "employees.manage"] },
  { prefix: "/recruitment", anyOf: ["organization.manage", "employees.manage"] },
  { prefix: "/candidates", anyOf: ["organization.manage", "employees.manage"] },
  { prefix: "/admin-trainings", anyOf: ["organization.manage", "employees.manage"] },
  { prefix: "/admin-equipments", anyOf: ["organization.manage", "employees.manage"] },
  { prefix: "/settings", anyOf: ["settings.manage"] },
  { prefix: "/reports", anyOf: ["reports.view"] },
  { prefix: "/reports/hr", anyOf: ["reports.view", "payroll.view", "payroll.manage"] },
  { prefix: "/compliance", anyOf: ["reports.view"] },
  { prefix: "/entreprise", anyOf: ["settings.manage"] },
  { prefix: "/company-info", anyOf: ["settings.manage"] },
];

function requiredPermissionsForPath(path) {
  const rule = routePermissionRules
    .filter((r) => path === r.prefix || path.startsWith(`${r.prefix}/`))
    .sort((a, b) => b.prefix.length - a.prefix.length)[0];
  return rule?.anyOf ?? null;
}
const routes = [
  {
    path: "/login",
    name: "Login",
    component: Login,
  },
  {
    path: "/register",
    redirect: { path: "/", hash: "#inscription" },
  },
  {
    path: "/forgot-password",
    name: "ForgotPassword",
    component: ForgotPassword,
  },
  {
    path: "/reset-password",
    name: "ResetPassword",
    component: ResetPassword,
  },
  {
    path: "/tenant",
    redirect: "/tenant/dashboard",
  },
  {
    path: "/tenant/dashboard",
    name: "TenantPortalDashboard",
    component: TenantDashboard,
    meta: { title: "Portal dashboard" },
  },
  {
    path: "/tenant/subscription/change",
    name: "TenantSubscriptionChange",
    component: TenantSubscriptionChange,
    meta: { title: "Change Subscription Plan" },
  },
  {
    path: "/tenant/subscription",
    name: "TenantSubscription",
    component: TenantSubscription,
    meta: { title: "Subscription" },
  },
  {
    path: "/tenant/billings",
    name: "TenantBillings",
    component: TenantBillings,
    meta: { title: "Billings" },
  },
  {
    path: "/tenant/billings/invoice/:id",
    name: "TenantBillingInvoiceView",
    component: TenantInvoiceView,
    meta: { title: "Invoice" },
  },
  {
    path: "/tenant/usage",
    name: "TenantUsage",
    component: TenantUsage,
    meta: { title: "Usage" },
  },
  {
    path: "/tenant/company-profile",
    redirect: "/tenant/profile",
  },
  {
    path: "/tenant/profile",
    name: "TenantCompanyProfile",
    component: TenantCompanyProfile,
    meta: { title: "Company Profile" },
  },
  {
    path: "/tenant/support",
    name: "TenantSupport",
    component: TenantSupport,
    meta: { title: "Support" },
  },
  {
    path: "/tenant/chat",
    name: "TenantChat",
    component: ChatPage,
    meta: { titleKey: "chat.title" },
  },
  {
    path: "/tenant/echeances",
    name: "TenantDeadlines",
    component: TenantDeadlines,
    meta: { title: "Mes échéances" },
  },
  {
    path: "/tenant/utilisateurs",
    name: "TenantUsers",
    component: TenantUsers,
    meta: { title: "Utilisateurs" },
  },
  {
    path: "/",
    name: "Landing",
    component: LandingPage,
    meta: { titleKey: "landing.meta.title" },
  },
  {
    path: "/dashboard",
    name: "Dashboard",
    component: Dashboard,
  },
  {
    path: "/dashboard-2",
    name: "Dashboard2",
    component: Dashboard2,
    meta: { title: "Dashboard 2" },
  },
  {
    path: "/chat",
    name: "Chat",
    component: ChatPage,
    meta: { titleKey: "chat.title" },
  },
  {
    path: "/employees",
    name: "Employees",
    component: Employees,
    meta: { titleKey: "admin.employees.title" },
  },
  {
    path: "/employees/new",
    name: "NewEmployee",
    component: NewEmployee,
    meta: { titleKey: "admin.employees.create.title" },
  },
  {
    path: "/employees/categories",
    redirect: "/employees/categories/onboarding",
  },
  {
    path: "/employees/categories/:category",
    name: "EmployeeCategoryList",
    component: EmployeeCategoryList,
    props: true,
    meta: { titleKey: "admin.employees.categories.title" },
  },
  {
    path: "/employees/probation",
    name: "EmployeeProbation",
    component: EmployeeProbation,
    meta: { titleKey: "admin.employees.probation.title" },
  },
  {
    path: "/employees/view/:id",
    name: "EmployeeView",
    component: EmployeeView,
    meta: { titleKey: "admin.employees.view.title" },
  },
  {
    path: "/employees/offboarding",
    name: "EmployeeOffboarding",
    component: EmployeeOffboarding,
  },
  {
    path: "/employees/:id/onboarding",
    name: "EmployeeOnboarding",
    component: EmployeeOnboarding,
    meta: { titleKey: "admin.employees.onboarding.title" },
  },
  {
    // Ancienne maquette EmployeeShow (supprimée) : on renvoie vers la fiche réelle.
    path: "/employees/:id(\\d+)",
    name: "EmployeeShow",
    redirect: (to) => ({ path: `/employees/view/${to.params.id}`, query: to.query }),
  },
  {
    // Ancien formulaire EditEmployee (maquette supprimée) :
    // l'édition se fait depuis la fiche salarié (modales + onglet Fiscalité & paiement).
    path: "/employees/edit/:id",
    name: "EditEmployee",
    redirect: (to) => ({
      path: `/employees/view/${to.params.id}`,
      query: to.query.section ? { tab: to.query.section } : {},
    }),
  },
  {
    path: "/attendance",
    name: "Attendance",
    component: Attendance,
    meta: { titleKey: "admin.attendance.title" },
  },
  {
    path: "/attendance/shifts",
    name: "AttendanceShifts",
    component: Shifts,
    meta: { titleKey: "admin.attendance.shifts.title" },
  },
  {
    path: "/attendance/types",
    name: "AttendanceTypes",
    component: AttendanceTypes,
    meta: { titleKey: "admin.attendance.types.title" },
  },
  {
    path: "/attendance/regularizations",
    name: "AttendanceRegularizations",
    component: Regularizations,
    meta: { titleKey: "admin.attendance.regularizations.title" },
  },
  {
    path: "/attendance/devices",
    name: "AttendanceDevices",
    component: AttendanceDevices,
    meta: { titleKey: "admin.attendance.devices.title" },
  },
  {
    path: "/attendance/reports/daily",
    name: "AttendanceReportDaily",
    component: DailyAttendanceReport,
    meta: { titleKey: "admin.attendance.reports.daily.title" },
  },
  {
    path: "/attendance/reports/monthly-summary",
    name: "AttendanceReportMonthlySummary",
    component: MonthlyAttendanceSummary,
    meta: { titleKey: "admin.attendance.reports.monthly.title" },
  },
  {
    path: "/attendance/reports/late-arrivals",
    name: "AttendanceReportLateArrivals",
    component: LateArrivalsReport,
    meta: { titleKey: "admin.attendance.reports.late.title" },
  },
  {
    path: "/attendance/reports/overtime",
    name: "AttendanceReportOvertime",
    component: OvertimeReport,
    meta: { titleKey: "admin.attendance.reports.overtime.title" },
  },
  {
    path: "/attendance/reports/department-comparison",
    name: "AttendanceReportDepartmentComparison",
    component: DepartmentComparison,
    meta: { titleKey: "admin.attendance.reports.dept.title" },
  },
  {
    path: "/attendance/reports",
    redirect: "/attendance/reports/daily",
  },
  {
    path: "/payroll",
    component: PayrollLayout,
    redirect: "/payroll/dashboard",
    children: [
      {
        path: "dashboard",
        name: "PayrollDashboard",
        component: PayrollDashboard,
        meta: { titleKey: "admin.payroll.dashboard.title" },
      },
      {
        path: "records",
        name: "PayrollRecords",
        component: Payroll,
        meta: { titleKey: "admin.payroll.title" },
      },
      {
        path: "show/:id",
        name: "PayrollShow",
        component: PayrollShow,
        meta: { titleKey: "admin.payroll.show.title" },
      },
      {
        path: ":id/adjustments",
        name: "PayrollAdjustments",
        component: PayrollAdjustments,
        meta: { titleKey: "admin.payroll.adjustments.title" },
      },
      {
        path: "components",
        name: "PayrollComponents",
        component: PayrollComponents,
        meta: { titleKey: "admin.payroll.components.title" },
      },
      {
        path: "modifiers",
        name: "PayrollModifiers",
        component: PayrollModifiers,
        meta: { titleKey: "admin.payroll.modifiers.title" },
      },
      {
        path: "salary-structures/builder",
        name: "PayrollSalaryStructureBuilder",
        component: PayrollSalaryStructureBuilder,
        meta: { titleKey: "admin.payroll.builder.title" },
      },
      {
        path: "salary-structures",
        name: "PayrollSalaryStructures",
        component: PayrollSalaryStructures,
        meta: { titleKey: "admin.payroll.structures.title" },
      },
      {
        path: "reports/payroll-register",
        name: "PayrollReportRegister",
        component: PayrollRegisterReport,
        meta: { titleKey: "admin.payroll.reports.register.title" },
      },
      {
        path: "reports/department-summary",
        name: "PayrollReportDepartmentSummary",
        component: DepartmentSummaryReport,
        meta: { titleKey: "admin.payroll.reports.dept.title" },
      },
      {
        path: "reports/tax-summary",
        name: "PayrollReportTaxSummary",
        component: TaxSummaryReport,
        meta: { titleKey: "admin.payroll.reports.tax.title" },
      },
      {
        path: "reports/employee-history",
        name: "PayrollReportEmployeeHistory",
        component: EmployeeHistoryReport,
        meta: { titleKey: "admin.payroll.reports.history.title" },
      },
      {
        path: "reports",
        redirect: "/payroll/reports/payroll-register",
      },
      {
        path: "settings",
        name: "PayrollSettings",
        component: PayrollSettings,
        meta: { titleKey: "admin.payroll.settings.title" },
      },
      {
        path: "simulator",
        name: "PayrollSimulator",
        component: PayrollSimulator,
        meta: { titleKey: "admin.payroll.simulator.title" },
      },
      {
        path: "exchange-rates",
        name: "PayrollExchangeRates",
        component: PayrollExchangeRates,
        meta: { titleKey: "statutory.rates.title" },
      },
      {
        path: "payment-batches",
        name: "PayrollPaymentBatches",
        component: PayrollPaymentBatches,
        meta: { titleKey: "statutory.batches.title" },
      },
      {
        path: "final-settlements",
        name: "PayrollFinalSettlements",
        component: PayrollFinalSettlements,
        meta: { titleKey: "statutory.settlement.title" },
      },
      {
        path: "accounting-export",
        name: "PayrollAccountingExport",
        component: PayrollAccountingExport,
        meta: { titleKey: "statutory.accounting.title" },
      },
      {
        path: "closures",
        name: "PayrollClosures",
        component: PayrollClosures,
        meta: { titleKey: "statutory.closure.title" },
      },
      {
        path: "salary-simulator",
        name: "PayrollSalarySimulator",
        component: PayrollSalarySimulator,
        meta: { titleKey: "statutory.simulator.title" },
      },
      {
        path: "annual-summary",
        name: "PayrollAnnualSummary",
        component: PayrollAnnualSummary,
        meta: { titleKey: "statutory.annual.title" },
      },
    ],
  },
  {
    path: "/leave-requests",
    name: "LeaveRequests",
    component: LeaveRequests,
    meta: { titleKey: "admin.leave.title" },
  },
  {
    path: "/leave-requests/new",
    name: "NewAbsenceRequest",
    component: NewAbsenceRequest,
    meta: { titleKey: "admin.leave.newRequest.title" },
  },
  {
    path: "/leave-management/compensatory-offs",
    name: "LeaveManagementCompensatoryOffs",
    component: CompensatoryOffs,
    meta: { titleKey: "admin.leave.compOff.title" },
  },
  {
    path: "/expenses",
    name: "Expenses",
    component: Expenses,
    meta: { titleKey: "admin.leave.expenses.title" },
  },
  {
    path: "/employee-documents",
    name: "EmployeeDocuments",
    component: EmployeeDocuments,
    meta: { titleKey: "admin.leave.documents.title" },
  },
  {
    path: "/employee-documentsActions",
    redirect: "/employee-documents",
  },
  {
    path: "/leave-management/team-calendar",
    name: "LeaveManagementTeamCalendar",
    component: TeamCalendar,
    meta: { titleKey: "admin.leave.calendar.title" },
  },
  {
    path: "/leave-management/types",
    name: "LeaveManagementTypes",
    component: LeaveTypes,
    meta: { titleKey: "admin.leave.types.title" },
  },
  {
    path: "/leave-management/balance",
    name: "LeaveManagementBalance",
    component: LeaveBalance,
    meta: { titleKey: "admin.leave.balances.title" },
  },
  {
    path: "/leave-management/balance/:employeeCode",
    name: "LeaveManagementBalanceDetail",
    component: LeaveBalanceDetail,
    meta: { titleKey: "admin.leave.balances.detailTitle" },
  },
  {
    path: "/leave-management/reports/dashboard",
    name: "LeaveManagementReportDashboard",
    component: LeaveAnalyticsDashboard,
    meta: { titleKey: "admin.leave.reports.dashboard.title" },
  },
  {
    path: "/leave-management/reports/leave-balance",
    name: "LeaveManagementReportLeaveBalance",
    component: LeaveBalanceReport,
    meta: { titleKey: "admin.leave.reports.balance.title" },
  },
  {
    path: "/leave-management/reports/leave-history",
    name: "LeaveManagementReportLeaveHistory",
    component: LeaveHistoryReport,
    meta: { titleKey: "admin.leave.reports.history.title" },
  },
  {
    path: "/leave-management/reports/department-statistics",
    name: "LeaveManagementReportDepartmentStatistics",
    component: LeaveDepartmentStatisticsReport,
    meta: { titleKey: "admin.leave.reports.dept.title" },
  },
  {
    path: "/leave-management/reports/compliance",
    name: "LeaveManagementReportCompliance",
    component: LeaveComplianceReport,
    meta: { titleKey: "admin.leave.reports.compliance.title" },
  },
  {
    path: "/leave-management/reports",
    redirect: "/leave-management/reports/dashboard",
  },
  {
    path: "/mon-calendrier",
    name: "EmployeeCalendar",
    component: EmployeeCalendar,
  },
  {
    path: "/holidays",
    name: "Holidays",
    component: Holidays,
    meta: { titleKey: "admin.attendance.holidays.title" },
  },
  {
    path: "/payslip",
    name: "PaySlip",
    component: PaySlip,
  },
  {
    path: "/performance-reviews",
    name: "PerformanceReviews",
    component: PerformanceReviews,
  },
  {
    path: "/training",
    name: "Training",
    component: Training,
  },
  {
    path: "/admin-trainings",
    name: "AdminTrainings",
    component: AdminTrainings,
  },
  {
    path: "/admin-equipments",
    name: "AdminEquipments",
    component: AdminEquipments,
  },
  {
    path: "/reports",
    redirect: "/reports/hr",
  },
  {
    path: "/reports/hr",
    name: "HrAnalytics",
    component: HrAnalytics,
    meta: { titleKey: "reports.hr.title" },
  },
  {
    path: "/compliance/declarations",
    name: "CompanyComplianceDeclarations",
    component: TenantDeadlines,
    props: { audience: "company_admin" },
    meta: { title: "Déclarations fiscales et sociales" },
  },
  {
    path: "/departments",
    redirect: "/organization/departments",
  },
  {
    path: "/organization/departments",
    name: "OrganizationDepartments",
    component: Departments,
    meta: { titleKey: "admin.org.departments.title" },
  },
  {
    path: "/organization/team",
    name: "OrganizationTeam",
    component: Team,
    meta: { titleKey: "admin.org.teams.title" },
  },
  {
    path: "/organization/designation",
    name: "OrganizationDesignation",
    component: Designation,
    meta: { titleKey: "admin.org.designations.title" },
  },
  {
    path: "/organization/sites",
    name: "OrganizationSites",
    component: Sites,
    meta: { titleKey: "admin.org.sites.title" },
  },
  {
    path: "/departments/:id",
    redirect: (to) => `/organization/departments/${to.params.id}`,
  },
  {
    path: "/organization/departments/:id",
    name: "DepartmentDetail",
    component: DepartmentDetail,
    meta: { titleKey: "admin.org.departments.title" },
  },
  {
    path: "/recruitment",
    name: "Recruitment",
    component: Recruitment,
    meta: { titleKey: "admin.recruitment.title" },
  },
  {
    path: "/candidates",
    name: "Candidates",
    component: CandidateManagement,
  },
  {
    path: "/company-info",
    name: "CompanyInfo",
    component: CompanyInfo,
  },
  {
    // Ancienne maquette « Entreprise » (supprimée) : vers la vraie page.
    path: "/entreprise",
    name: "Entreprise",
    redirect: "/company-info",
  },
  {
    path: "/settings",
    name: "Settings",
    component: Settings,
  },
  {
    path: "/profile",
    name: "Profile",
    component: Profile,
  },
  {
    path: "/documents",
    name: "Documents",
    component: Documents,
  },
  {
    path: "/equipment",
    name: "Equipment",
    component: Equipment,
  },
  {
    path: "/notifications",
    name: "Notifications",
    component: Notifications,
  },
  // Self Service — toutes les routes du menu Self Service sous /self-service/*
  {
    path: "/self-service/profile",
    name: "SelfServiceProfile",
    component: Profile,
    meta: { title: "My Profile" },
  },
  {
    path: "/self-service/leave-requests",
    name: "SelfServiceLeaveRequests",
    component: MyLeaveRequests,
    meta: { title: "My Leave Requests" },
  },
  {
    path: "/self-service/leave-requests/new",
    name: "SelfServiceLeaveRequestsNew",
    component: ApplyForLeave,
    meta: { title: "Apply for Leave" },
  },
  {
    path: "/self-service/payslips",
    name: "SelfServicePayslips",
    component: MyPayslips,
    meta: { title: "My Payslips" },
  },
  {
    path: "/self-service/payslips/:id",
    name: "SelfServicePayslipShow",
    component: MyPayslipShow,
    meta: { title: "Payslip Details" },
  },
  {
    path: "/self-service/documents",
    name: "SelfServiceDocuments",
    component: MyDocuments,
    meta: { title: "My Documents" },
  },
  {
    path: "/self-service/my-attendance",
    name: "SelfServiceMyAttendance",
    component: MyAttendance,
    meta: { title: "My Attendance" },
  },
  {
    path: "/self-service/my-regularization",
    name: "SelfServiceMyRegularization",
    component: MyRegularization,
    meta: { title: "My Regularization" },
  },
  {
    path: "/self-service/my-leave-balance",
    name: "SelfServiceMyLeaveBalance",
    component: MyLeaveBalance,
    meta: { title: "My Leave Balance" },
  },
  {
    path: "/self-service/my-compensatory-offs",
    name: "SelfServiceMyCompensatoryOffs",
    component: MyCompensatoryOffs,
    meta: { title: "My Compensatory Offs" },
  },
  {
    path: "/self-service/expenses",
    name: "SelfServiceExpenses",
    component: MyExpenses,
    meta: { title: "My Expenses" },
  },
  {
    path: "/self-service/expenses/new",
    name: "SelfServiceExpensesNew",
    component: SubmitExpense,
    meta: { title: "Submit Expense Request" },
  },
  {
    path: "/self-service/loans",
    name: "SelfServiceLoans",
    component: MyLoans,
    meta: { title: "My Loans" },
  },
  {
    path: "/self-service/loans/request",
    name: "SelfServiceLoansRequest",
    component: RequestLoan,
    meta: { title: "Request New Loan" },
  },
  {
    path: "/self-service/document-requests",
    name: "SelfServiceDocumentRequests",
    component: MyDocumentRequests,
    meta: { title: "My Document Requests" },
  },
  {
    path: "/self-service/documents/request",
    name: "SelfServiceDocumentsRequest",
    component: RequestDocument,
    meta: { title: "Request Document" },
  },
  {
    path: "/self-service/holidays",
    name: "SelfServiceHolidays",
    component: MyHolidays,
    meta: { title: "My Holidays" },
  },
  {
    path: "/notes",
    name: "MyNotes",
    component: MyNotes,
    meta: { title: "My Notes" },
  },
  {
    path: "/self-service/reports",
    name: "SelfServiceReports",
    component: MyReports,
    meta: { title: "Attendance Reports" },
  },
  {
    path: "/sup-admin",
    component: SupAdminLayout,
    redirect: "/sup-admin/entreprises",
    children: [
      {
        path: "entreprises",
        name: "SupAdminEntreprises",
        component: EntreprisesPage,
        meta: { title: "Entreprises" },
      },
      {
        path: "fiscalites",
        name: "SupAdminFiscalites",
        component: FiscalitesPage,
        meta: { title: "Fiscalités" },
      },
      {
        path: "cotisations",
        name: "SupAdminCotisations",
        component: CotisationsPage,
        meta: { title: "Cotisations légales" },
      },
      {
        path: "regles-pays",
        name: "SupAdminCountryRules",
        component: CountryRulesPage,
        meta: { title: "Règles pays" },
      },
      {
        path: "declarations",
        name: "SupAdminDeclarations",
        component: DeclarationsPage,
        meta: { title: "Déclarations par pays" },
      },
      {
        path: "plans",
        name: "SupAdminPlans",
        component: PlansPage,
        meta: { title: "Plans d'abonnement" },
      },
      {
        path: "facturation",
        name: "SupAdminFacturation",
        component: FacturationPage,
        meta: { title: "Facturation" },
      },
      {
        path: "statuts",
        name: "SupAdminStatuts",
        component: StatutsPage,
        meta: { title: "Statuts" },
      },
      {
        path: "parametres",
        name: "SupAdminParametres",
        component: ParametresPage,
        meta: { title: "Paramètres plateforme" },
      },
      {
        path: "contacts",
        name: "SupAdminContacts",
        component: ContactRequestsPage,
        meta: { title: "Demandes de contact" },
      },
      {
        path: "chat",
        name: "SupAdminChat",
        component: ChatPage,
        meta: { titleKey: "chat.title" },
      },
    ],
  },
  {
    path: "/forbidden",
    name: "Forbidden",
    component: Forbidden,
    meta: { title: "Accès interdit" },
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

// Navigation guard
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore();
  
  if (!authStore.user && localStorage.getItem("user")) {
    authStore.hydrateAuth();
  }

  const publicPage = isPublicPath(to.path);

  if (!authStore.isAuthenticated && !publicPage) {
    next("/login");
    return;
  }

  if (authStore.isAuthenticated && publicPage) {
    next(authStore.homePath);
    return;
  }

  if (authStore.isEmployee && to.path === "/dashboard") {
    next("/dashboard-2");
    return;
  }

  if (authStore.isTenant && !to.path.startsWith("/tenant")) {
    next("/tenant/dashboard");
    return;
  }

  if (
    authStore.isAuthenticated &&
    !authStore.isTenant &&
    to.path.startsWith("/tenant")
  ) {
    next(authStore.isEmployee ? "/dashboard-2" : "/dashboard");
    return;
  }

  // Check if route is admin-only and user is employee
  const isAdminOnlyRoute = adminOnlyRoutes.some(route => to.path.startsWith(route));
  if (isAdminOnlyRoute && authStore.isEmployee) {
    // Redirect employee to dashboard if trying to access admin routes
    next("/dashboard-2");
    return;
  }

  // Permissions fines (team_manager, admin partiel, etc.)
  const requiredPermissions = requiredPermissionsForPath(to.path);
  if (
    requiredPermissions &&
    authStore.isAuthenticated &&
    !authStore.isTenant &&
    !authStore.can(...requiredPermissions)
  ) {
    next("/forbidden");
    return;
  }

  // Super Admin : accès réservé au préfixe /sup-admin
  if (
    authStore.isSuperAdmin &&
    !publicPage &&
    to.path !== "/forbidden" &&
    !to.path.startsWith("/sup-admin")
  ) {
    next("/sup-admin/entreprises");
    return;
  }

  if (to.path.startsWith("/sup-admin") && !authStore.isSuperAdmin) {
    next("/forbidden");
    return;
  }

  next();
});

router.afterEach((to) => {
  if (typeof to.meta.titleKey === "string") {
    document.title = `${translate(to.meta.titleKey)} · ${translate("app.name")}`;
  }
});

export default router;
