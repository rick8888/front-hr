<template>
  <div class="px-4 py-4 sm:px-8 sm:py-6 max-w-6xl mx-auto">
    <!-- Header -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
      <h1 class="text-xl font-semibold text-neutral-900 tracking-tight">{{ t("admin.employees.create.title") }}</h1>
      <nav
        class="text-sm text-neutral-500 flex items-center gap-1.5"
        :aria-label="t('common.breadcrumb')"
      >
        <RouterLink to="/" class="hover:text-secondary-600 inline-flex items-center gap-1">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M3 10.5L12 4l9 6.5M5 10v9a1 1 0 001 1h3m10-10v9a1 1 0 01-1 1h-3m-6 0h6m-6 0v-5a1 1 0 011-1h4a1 1 0 011 1v5"
            />
          </svg>
          {{ t("common.home") }}
        </RouterLink>
        <span>/</span>
        <RouterLink to="/employees" class="hover:text-secondary-600">{{ t("admin.employees.title") }}</RouterLink>
        <span>/</span>
        <span class="text-neutral-800 font-medium">{{ t("admin.employees.create.breadcrumb") }}</span>
      </nav>
    </div>

    <!-- Carte unique : stepper + steps + navigation -->
    <div class="rounded-xl border border-neutral-200 bg-white shadow-sm flex flex-col">
      <!-- Stepper -->
      <div
        class="flex flex-col sm:flex-row gap-3 sm:gap-6 p-4 sm:p-5 border-b border-neutral-200 bg-neutral-50/40"
      >
        <button
          v-for="s in steps"
          :key="s.id"
          type="button"
          class="flex items-center gap-3 flex-1 min-w-0 text-left rounded-lg px-3 py-2 transition-colors"
          :class="
            step === s.id
              ? 'bg-white ring-1 ring-secondary-200 shadow-sm'
              : step > s.id
                ? 'hover:bg-neutral-100'
                : ''
          "
          @click="goToStep(s.id)"
        >
          <span
            class="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 [&_svg]:w-5 [&_svg]:h-5"
            :class="
              step === s.id
                ? 'bg-secondary-500 text-white'
                : step > s.id
                  ? 'bg-secondary-100 text-secondary-600'
                  : 'bg-neutral-100 text-neutral-400'
            "
            v-html="s.icon"
          ></span>
          <span class="min-w-0">
            <span
              class="block font-semibold text-sm"
              :class="step === s.id ? 'text-secondary-600' : 'text-neutral-700'"
            >
              {{ s.title }}
            </span>
            <span class="block text-xs text-neutral-500 truncate">{{ s.sub }}</span>
          </span>
        </button>
      </div>

      <!-- Corps -->
      <div class="p-5 sm:p-8 flex-1 min-h-0">
        <!-- ============== STEP 1 : Personal Information ============== -->
        <NewEmployeeStepPersonal v-show="step === 1" />

        <!-- ============== STEP 2 : Employment & Account ============== -->
        <NewEmployeeStepEmployment v-show="step === 2" />

        <!-- ============== STEP 3 : Review & Create ============== -->
        <div v-show="step === 3" class="space-y-6">
          <div>
            <h2 class="text-xl font-semibold text-neutral-900">{{ t("admin.employees.create.reviewTitle") }}</h2>
            <p class="text-sm text-neutral-500 mt-1">
              {{ t("admin.employees.create.step3.intro") }}
            </p>
          </div>

          <div
            v-if="submitError"
            class="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700"
          >
            {{ submitError }}
          </div>

          <ReviewSection :title="t('admin.employees.create.step1.title')" icon="user">
            <ReviewRow :label="t('admin.employees.create.firstName')" :value="form.firstName" />
            <ReviewRow :label="t('admin.employees.create.lastName')" :value="form.lastName" />
            <ReviewRow :label="t('admin.employees.create.code')" :value="form.employeeCode" />
            <ReviewRow :label="t('admin.employees.create.email')" :value="form.email" />
            <ReviewRow :label="t('admin.employees.create.review.phone')" :value="form.phone" />
            <ReviewRow :label="t('admin.employees.create.altPhone')" :value="form.alternativePhone" />
            <ReviewRow :label="t('admin.employees.create.gender')" :value="genderLabel" />
            <ReviewRow :label="t('admin.employees.create.dob')" :value="form.dateOfBirth" />
            <ReviewRow :label="t('admin.employees.create.address')" :value="form.address" />
          </ReviewSection>

          <ReviewSection :title="t('admin.employees.create.employment')" icon="briefcase">
            <ReviewRow :label="t('admin.employees.create.joiningDate')" :value="form.dateOfJoining" />
            <ReviewRow :label="t('admin.employees.create.designation')" :value="form.designation" />
            <ReviewRow :label="t('admin.employees.create.team')" :value="form.team" />
            <ReviewRow :label="t('admin.employees.create.manager')" :value="form.reportingManager" />
            <ReviewRow :label="t('admin.employees.create.shift')" :value="shiftLabel" />
            <ReviewRow :label="t('admin.employees.create.department')" :value="form.department" />
            <ReviewRow :label="t('admin.employees.create.site')" :value="sites.find((s) => String(s.id) === String(form.siteId))?.name" />
          </ReviewSection>

          <ReviewSection :title="t('admin.employees.create.account')" icon="lock">
            <ReviewRow :label="t('admin.employees.create.role')" :value="roleLabel" />
            <ReviewRow
              :label="t('admin.employees.create.review.password')"
              :value="form.useDefaultPassword ? t('admin.employees.create.review.defaultPassword') : form.password ? '••••••••' : ''"
            />
          </ReviewSection>

          <ReviewSection :title="t('admin.employees.create.attendance')" icon="calendar">
            <ReviewRow :label="t('admin.employees.create.attendanceType')" :value="attendanceTypeLabel" />
            <ReviewRow :label="t('admin.employees.create.devicePin')" :value="form.devicePin" />
            <ReviewRow :label="t('admin.employees.create.review.configuration')" :value="attendanceConfigLabel" />
          </ReviewSection>

          <ReviewSection :title="t('admin.employees.create.probation')" icon="clock">
            <ReviewRow :label="t('admin.employees.create.review.duration')" :value="probationDurationLabel" />
            <ReviewRow :label="t('admin.employees.create.review.endDate')" :value="probationEndDate" />
          </ReviewSection>

          <ReviewSection :title="t('statutory.employee.section')" icon="lock">
            <ReviewRow :label="t('statutory.employee.nationality')" :value="form.nationality.toUpperCase()" />
            <ReviewRow :label="t('statutory.employee.maritalStatus')" :value="form.maritalStatus ? t(`statutory.employee.marital.${form.maritalStatus}`) : ''" />
            <ReviewRow :label="t('statutory.employee.expatriateShort')" :value="form.isExpatriate ? t('common.yes') : t('common.no')" />
            <ReviewRow :label="t('statutory.employee.paymentMethod')" :value="paymentSummary" />
          </ReviewSection>
        </div>
      </div>

      <!-- Navigation -->
      <div
        class="flex flex-row justify-between items-center gap-4 px-5 sm:px-8 py-4 border-t border-neutral-200 bg-white"
      >
        <button
          v-if="step === 1"
          type="button"
          class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          @click="backToList"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M15 19l-7-7 7-7"
            />
          </svg>
          {{ t("admin.employees.create.backToList") }}
        </button>
        <button
          v-else
          type="button"
          class="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
          @click="prevStep"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M15 19l-7-7 7-7"
            />
          </svg>
          {{ t("common.previous") }}
        </button>

        <button
          v-if="step < 3"
          type="button"
          class="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg bg-secondary-500 hover:bg-secondary-600 text-white shadow-sm"
          @click="nextStep"
        >
          {{ step === 1 ? t("common.next") : t("admin.employees.create.review") }}
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 5l7 7-7 7"
            />
          </svg>
        </button>
        <button
          v-else
          type="button"
          class="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg bg-success-600 hover:bg-success-700 text-white shadow-sm disabled:opacity-50"
          :disabled="saving"
          @click="createEmployee"
        >
          <span
            v-if="saving"
            class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
          />
          <svg
            v-else
            class="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M5 13l4 4L19 7"
            />
          </svg>
          {{ saving ? t("admin.employees.create.creating") : t("admin.employees.create.submit") }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, provide } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "../i18n/index.js";
import { useNewEmployeeResources } from "./employees/composables/useNewEmployeeResources.js";
import { employeesApiService } from "./employees/services/employees.api.service.js";
import { parseApiError } from "../utils/apiErrors.js";
import { MOBILE_MONEY_OPERATORS } from "../config/mobileMoneyOperators.js";
import NewEmployeeStepPersonal from "./employees/new/NewEmployeeStepPersonal.vue";
import NewEmployeeStepEmployment from "./employees/new/NewEmployeeStepEmployment.vue";
import { NEW_EMPLOYEE_FORM, ReviewRow, ReviewSection } from "./employees/new/formParts.js";

const MARITAL_STATUSES = ["single", "married", "divorced", "widowed", "cohabiting"];
const PAYMENT_METHODS = ["bank", "mobile_money", "cash"];

const { t } = useI18n();
const router = useRouter();

const {
  loading: resourcesLoading,
  error: resourcesError,
  teams,
  designations,
  shifts,
  managers,
  departments,
  sites,
  attendanceTypes,
  roleOptions,
  existingEmails,
  existingCodes,
  loadResources,
} = useNewEmployeeResources();

onMounted(async () => {
  await loadResources();
  const employeeRole = roleOptions.value.find((role) =>
    ["employee", "employe"].includes(role.slug.toLowerCase())
  );
  if (employeeRole && !form.value.role) {
    form.value.role = employeeRole.slug;
  }
});

const step = ref(1);
const saving = ref(false);
const submitError = ref("");

const steps = computed(() => [
  {
    id: 1,
    title: t("admin.employees.create.step1.title"),
    sub: t("admin.employees.create.step1.sub"),
    icon: `<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>`,
  },
  {
    id: 2,
    title: t("admin.employees.create.step2.title"),
    sub: t("admin.employees.create.step2.sub"),
    icon: `<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>`,
  },
  {
    id: 3,
    title: t("admin.employees.create.step3.title"),
    sub: t("admin.employees.create.step3.sub"),
    icon: `<svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`,
  },
]);

function emptyForm() {
  return {
    // Personal
    employeeCode: "",
    email: "",
    phone: "",
    firstName: "",
    lastName: "",
    gender: "",
    dateOfBirth: "",
    bloodGroup: "",
    alternativePhone: "",
    address: "",
    emergencyContactName: "",
    emergencyRelationship: "",
    emergencyContactPhone: "",
    emergencyContactAddress: "",
    // Employment
    dateOfJoining: "",
    designation: "",
    team: "",
    reportingManager: "",
    shiftId: "",
    department: "",
    // Account
    role: "",
    useDefaultPassword: true,
    password: "",
    sendWelcomeEmail: true,
    // Attendance
    attendanceType: "open",
    devicePin: "",
    siteId: "",
    // Probation
    probationMonths: 0,
    probationNotes: "",
    // Fiscalité & paiement
    nationality: "",
    maritalStatus: "",
    isExpatriate: false,
    paymentMethod: "bank",
    bankAccount: "",
    mobileMoneyOperator: "",
    mobileMoneyNumber: "",
  };
}

const form = ref(emptyForm());
const errors = ref({});
const profilePhoto = ref(null);
const profilePhotoPreview = ref("");

// Listes statiques (hors API)
const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const relationships = computed(() => [
  { value: "Father", label: t("admin.employees.create.rel.father") },
  { value: "Mother", label: t("admin.employees.create.rel.mother") },
  { value: "Spouse", label: t("admin.employees.create.rel.spouse") },
  { value: "Sibling", label: t("admin.employees.create.rel.sibling") },
  { value: "Friend", label: t("admin.employees.create.rel.friend") },
  { value: "Other", label: t("admin.employees.create.rel.other") },
]);

// === Computeds ===

const mobileMoneyPlaceholder = computed(
  () => MOBILE_MONEY_OPERATORS.find((op) => op.id === form.value.mobileMoneyOperator)?.phonePlaceholder ?? "+243",
);

const paymentSummary = computed(() => {
  const f = form.value;
  const method = t(`statutory.batches.method.${f.paymentMethod}`);
  if (f.paymentMethod === "mobile_money") {
    const op = MOBILE_MONEY_OPERATORS.find((o) => o.id === f.mobileMoneyOperator)?.label ?? "";
    return [method, op, f.mobileMoneyNumber].filter(Boolean).join(" · ");
  }
  if (f.paymentMethod === "bank" && f.bankAccount) return `${method} · ${f.bankAccount}`;
  return method;
});

const genderLabel = computed(() => {
  const map = {
    male: t("admin.employees.create.gender.male"),
    female: t("admin.employees.create.gender.female"),
    other: t("admin.employees.create.gender.other"),
  };
  return map[form.value.gender] || "";
});

const attendanceTypeLabel = computed(() => {
  const found = attendanceTypes.value.find((t) => t.code === form.value.attendanceType);
  return found?.name || form.value.attendanceType || "";
});

const roleLabel = computed(() => {
  const found = roleOptions.value.find((r) => r.slug === form.value.role);
  return found?.name || form.value.role || "";
});

const shiftLabel = computed(() => {
  const found = shifts.value.find((s) => String(s.id) === String(form.value.shiftId));
  return found?.label || "";
});

const attendanceConfigLabel = computed(() =>
  form.value.attendanceType === "open"
    ? t("admin.employees.create.attendanceOpen")
    : t("admin.employees.create.attendanceRestricted")
);

const probationDurationLabel = computed(() => {
  const m = form.value.probationMonths;
  if (!m) return t("admin.employees.create.noProbation");
  return t("admin.employees.create.months", { n: m });
});

const probationEndDate = computed(() => {
  if (!form.value.probationMonths || !form.value.dateOfJoining) return "";
  const raw = String(form.value.dateOfJoining).slice(0, 10);
  const [year, month, day] = raw.split("-").map(Number);
  if (!year || !month || !day) return "";
  const d = new Date(year, month - 1, day);
  if (Number.isNaN(d.getTime())) return "";
  d.setMonth(d.getMonth() + Number(form.value.probationMonths));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
});

// === Validation ===

function validateStep1() {
  const e = {};
  if (!form.value.employeeCode.trim()) e.employeeCode = t("admin.employees.create.error.codeRequired");
  else if (existingCodes.value.includes(form.value.employeeCode.trim().toUpperCase()))
    e.employeeCode = t("admin.employees.create.error.codeExists");

  if (!form.value.email.trim()) e.email = t("admin.employees.create.error.emailRequired");
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.value.email))
    e.email = t("admin.employees.create.error.emailInvalid");
  else if (existingEmails.value.includes(form.value.email.trim().toLowerCase()))
    e.email = t("admin.employees.create.error.emailExists");

  if (!form.value.phone.trim()) e.phone = t("admin.employees.create.error.phoneRequired");

  if (!form.value.firstName.trim()) e.firstName = t("admin.employees.create.error.firstNameRequired");
  if (!form.value.lastName.trim()) e.lastName = t("admin.employees.create.error.lastNameRequired");
  if (!form.value.gender) e.gender = t("admin.employees.create.error.genderRequired");
  if (!form.value.dateOfBirth) e.dateOfBirth = t("admin.employees.create.error.dobRequired");

  errors.value = e;
  return Object.keys(e).length === 0;
}

function validateStep2() {
  const e = {};
  if (!form.value.dateOfJoining) e.dateOfJoining = t("admin.employees.create.error.joiningRequired");
  if (!form.value.designation) e.designation = t("admin.employees.create.error.designationRequired");
  if (!form.value.team) e.team = t("admin.employees.create.error.teamRequired");
  if (!form.value.shiftId) e.shiftId = t("admin.employees.create.error.shiftRequired");
  if (!form.value.department) e.department = t("admin.employees.create.error.departmentRequired");
  if (!form.value.role) e.role = t("admin.employees.create.error.roleRequired");
  if (!form.value.useDefaultPassword) {
    if (!form.value.password || form.value.password.length < 8)
      e.password = t("admin.employees.create.error.passwordMin");
  }
  if (form.value.nationality && !/^[A-Za-z]{2}$/.test(form.value.nationality.trim()))
    e.nationality = t("statutory.employee.error.nationality");
  if (form.value.paymentMethod === "mobile_money") {
    if (!form.value.mobileMoneyOperator) e.mobileMoneyOperator = t("statutory.employee.error.operatorRequired");
    if (!form.value.mobileMoneyNumber.trim()) e.mobileMoneyNumber = t("statutory.employee.error.numberRequired");
  }
  errors.value = e;
  return Object.keys(e).length === 0;
}

// === Navigation ===

function nextStep() {
  if (step.value === 1 && !validateStep1()) return;
  if (step.value === 2 && !validateStep2()) return;
  if (step.value < 3) step.value += 1;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function prevStep() {
  if (step.value > 1) step.value -= 1;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goToStep(target) {
  if (target === step.value) return;
  if (target < step.value) {
    step.value = target;
    return;
  }
  if (target === 2 && validateStep1()) step.value = 2;
  else if (target === 3 && validateStep1() && validateStep2()) step.value = 3;
}

function backToList() {
  router.push("/employees");
}

async function createEmployee() {
  if (!validateStep1() || !validateStep2()) {
    step.value = !validateStep1() ? 1 : 2;
    return;
  }
  if (saving.value) return;

  saving.value = true;
  submitError.value = "";

  const selectedShift = shifts.value.find(
    (s) => String(s.id) === String(form.value.shiftId),
  );
  const selectedManager = managers.value.find(
    (m) => m.name === form.value.reportingManager,
  );

  const payload = {
    matricule: form.value.employeeCode.trim(),
    device_pin: form.value.devicePin.trim() || null,
    first_name: form.value.firstName.trim(),
    last_name: form.value.lastName.trim(),
    email: form.value.email.trim(),
    phone: form.value.phone.trim() || null,
    date_of_birth: form.value.dateOfBirth || null,
    hired_at: form.value.dateOfJoining || null,
    job_title: form.value.designation || null,
    department: form.value.department || null,
    site_id: form.value.siteId ? Number(form.value.siteId) : null,
    role: form.value.role,
    create_user: true,
    use_default_password: !!form.value.useDefaultPassword,
    password: form.value.useDefaultPassword ? null : form.value.password,
    notify_by_email: !!form.value.sendWelcomeEmail,
    nationality: form.value.nationality.trim().toUpperCase() || null,
    marital_status: form.value.maritalStatus || null,
    is_expatriate: !!form.value.isExpatriate,
    payment_method: form.value.paymentMethod,
    bank_account: form.value.paymentMethod === "bank" ? form.value.bankAccount.trim() || null : null,
    mobile_money_operator: form.value.paymentMethod === "mobile_money" ? form.value.mobileMoneyOperator : null,
    mobile_money_number: form.value.paymentMethod === "mobile_money" ? form.value.mobileMoneyNumber.trim() : null,
    metadata: {
      gender: form.value.gender || null,
      blood_group: form.value.bloodGroup || null,
      alternative_phone: form.value.alternativePhone || null,
      address: form.value.address || null,
      emergency_contact_name: form.value.emergencyContactName || null,
      emergency_relationship: form.value.emergencyRelationship || null,
      emergency_contact_phone: form.value.emergencyContactPhone || null,
      emergency_contact_address: form.value.emergencyContactAddress || null,
      designation: form.value.designation || null,
      team: form.value.team || null,
      reporting_manager: form.value.reportingManager || null,
      reporting_manager_id: selectedManager?.id ?? null,
      shift: selectedShift?.name || selectedShift?.label || null,
      shift_id: selectedShift?.id ?? null,
      attendance_type: form.value.attendanceType || null,
      probation_months: Number(form.value.probationMonths) || 0,
      probation_notes: form.value.probationNotes || null,
      probation_end_date: probationEndDate.value || null,
    },
  };

  try {
    const created = await employeesApiService.create(payload);

    if (profilePhoto.value && created?.id) {
      await employeesApiService.updateAvatar(created.id, profilePhoto.value);
    }

    router.push("/employees");
  } catch (e) {
    submitError.value = parseApiError(e) || t("admin.employees.create.error.submit");
  } finally {
    saving.value = false;
  }
}

// === Photo ===

function handlePhotoUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) {
    alert(t("admin.employees.create.error.fileSize"));
    return;
  }
  profilePhoto.value = file;
  const reader = new FileReader();
  reader.onload = (ev) => (profilePhotoPreview.value = ev.target.result);
  reader.readAsDataURL(file);
}

function clearPhoto() {
  profilePhoto.value = null;
  profilePhotoPreview.value = "";
}


// État partagé avec les étapes 1 et 2 (composants enfants).
provide(NEW_EMPLOYEE_FORM, {
  form,
  errors,
  profilePhotoPreview,
  bloodGroups,
  relationships,
  handlePhotoUpload,
  clearPhoto,
  MARITAL_STATUSES,
  PAYMENT_METHODS,
  MOBILE_MONEY_OPERATORS,
  resourcesLoading,
  resourcesError,
  teams,
  designations,
  shifts,
  managers,
  departments,
  sites,
  attendanceTypes,
  roleOptions,
  loadResources,
  mobileMoneyPlaceholder,
  probationEndDate,
});
</script>
