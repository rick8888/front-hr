<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-xl font-semibold text-neutral-900">
        {{ t("admin.employees.create.step2.title") }}
      </h2>
      <p class="text-sm text-neutral-500 mt-1">
        {{ t("admin.employees.create.step2.intro") }}
      </p>
    </div>

    <div
      v-if="resourcesLoading"
      class="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-600"
    >
      {{ t("admin.employees.create.loadingResources") }}
    </div>
    <div
      v-else-if="resourcesError"
      class="rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-sm text-warning-800"
    >
      {{ resourcesError }}
      <button
        type="button"
        class="ml-2 underline font-medium"
        @click="loadResources"
      >
        {{ t("admin.employees.create.retry") }}
      </button>
    </div>

    <!-- Employment Details -->
    <div>
      <div class="flex items-center gap-2 mb-4 text-sm font-semibold text-secondary-600">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
        {{ t("admin.employees.create.employment") }}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <FieldLabel required>{{ t("admin.employees.create.joiningDate") }}</FieldLabel>
          <input
            v-model="form.dateOfJoining"
            type="date"
            class="input-base text-sm"
            :class="{ 'border-error-500': errors.dateOfJoining }"
          />
          <p v-if="errors.dateOfJoining" class="text-xs text-error-600 mt-1">
            {{ errors.dateOfJoining }}
          </p>
        </div>
        <div>
          <FieldLabel required>{{ t("admin.employees.create.designation") }}</FieldLabel>
          <select
            v-model="form.designation"
            class="input-base text-sm"
            :class="{ 'border-error-500': errors.designation }"
            :disabled="resourcesLoading"
          >
            <option value="">{{ t("admin.employees.create.selectDesignation") }}</option>
            <option v-for="d in designations" :key="d.id" :value="d.name">
              {{ d.label }}
            </option>
          </select>
          <p v-if="errors.designation" class="text-xs text-error-600 mt-1">
            {{ errors.designation }}
          </p>
        </div>
        <div>
          <FieldLabel required>{{ t("admin.employees.create.team") }}</FieldLabel>
          <select
            v-model="form.team"
            class="input-base text-sm"
            :class="{ 'border-error-500': errors.team }"
            :disabled="resourcesLoading"
          >
            <option value="">{{ t("admin.employees.create.selectTeam") }}</option>
            <option v-for="team in teams" :key="team.id" :value="team.name">
              {{ team.label }}
            </option>
          </select>
          <p v-if="errors.team" class="text-xs text-error-600 mt-1">
            {{ errors.team }}
          </p>
        </div>
        <div>
          <FieldLabel>{{ t("admin.employees.create.manager") }}</FieldLabel>
          <select
            v-model="form.reportingManager"
            class="input-base text-sm"
            :class="{ 'border-error-500': errors.reportingManager }"
            :disabled="resourcesLoading"
          >
            <option value="">{{ t("admin.employees.create.selectManager") }}</option>
            <option v-for="m in managers" :key="m.id" :value="m.name">
              {{ m.label }}
            </option>
          </select>
          <p v-if="errors.reportingManager" class="text-xs text-error-600 mt-1">
            {{ errors.reportingManager }}
          </p>
        </div>
        <div>
          <FieldLabel required>{{ t("admin.employees.create.shift") }}</FieldLabel>
          <select
            v-model="form.shiftId"
            class="input-base text-sm"
            :class="{ 'border-error-500': errors.shiftId }"
            :disabled="resourcesLoading"
          >
            <option value="">{{ t("admin.employees.create.selectShift") }}</option>
            <option v-for="s in shifts" :key="s.id" :value="String(s.id)">
              {{ s.label }}
            </option>
          </select>
          <p v-if="errors.shiftId" class="text-xs text-error-600 mt-1">
            {{ errors.shiftId }}
          </p>
        </div>
        <div>
          <FieldLabel required>{{ t("admin.employees.create.department") }}</FieldLabel>
          <select
            v-model="form.department"
            class="input-base text-sm"
            :class="{ 'border-error-500': errors.department }"
            :disabled="resourcesLoading"
          >
            <option value="">{{ t("admin.employees.create.selectDepartment") }}</option>
            <option v-for="d in departments" :key="d.id" :value="d.name">
              {{ d.label }}
            </option>
          </select>
          <p v-if="!resourcesLoading && !departments.length" class="text-xs text-neutral-500 mt-1">
            {{ t("admin.employees.create.noDepartments") }}
          </p>
          <p v-if="errors.department" class="text-xs text-error-600 mt-1">
            {{ errors.department }}
          </p>
        </div>
      </div>
    </div>

    <!-- Account Settings -->
    <div class="pt-6 border-t border-neutral-100">
      <div class="flex items-center gap-2 mb-4 text-sm font-semibold text-secondary-600">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M12 11c1.657 0 3-1.343 3-3V6a3 3 0 10-6 0v2c0 1.657 1.343 3 3 3zm-7 8a2 2 0 002 2h10a2 2 0 002-2v-5a2 2 0 00-2-2H7a2 2 0 00-2 2v5z"
          />
        </svg>
        {{ t("admin.employees.create.account") }}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div>
          <FieldLabel required>{{ t("admin.employees.create.role") }}</FieldLabel>
          <select
            v-model="form.role"
            class="input-base text-sm"
            :class="{ 'border-error-500': errors.role }"
            :disabled="resourcesLoading"
          >
            <option value="">{{ t("admin.employees.create.selectRole") }}</option>
            <option v-for="r in roleOptions" :key="r.slug" :value="r.slug">
              {{ r.name }}
            </option>
          </select>
          <p v-if="!resourcesLoading && !roleOptions.length" class="text-xs text-neutral-500 mt-1">
            {{ t("admin.employees.create.noRoles") }}
          </p>
          <p v-if="errors.role" class="text-xs text-error-600 mt-1">
            {{ errors.role }}
          </p>
          <p v-else class="text-xs text-neutral-400 mt-1">
            {{ t("admin.employees.create.roleHint") }}
          </p>
        </div>
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <div class="flex items-center gap-3">
              <button
                type="button"
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                :class="form.useDefaultPassword ? 'bg-secondary-500' : 'bg-neutral-300'"
                @click="form.useDefaultPassword = !form.useDefaultPassword"
              >
                <span
                  class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform"
                  :class="form.useDefaultPassword ? 'translate-x-6' : 'translate-x-1'"
                ></span>
              </button>
              <span class="text-sm font-medium text-neutral-700">
                {{ t("admin.employees.create.useDefaultPassword") }}
              </span>
            </div>
          </div>
          <p v-if="form.useDefaultPassword" class="text-xs text-neutral-500">
            {{ t("admin.employees.create.defaultPassword") }} <span class="font-mono text-neutral-700">12345678</span>
          </p>
          <div v-else class="mt-2">
            <input
              v-model="form.password"
              type="password"
              class="input-base text-sm"
              :class="{ 'border-error-500': errors.password }"
              :placeholder="t('admin.employees.create.passwordPlaceholder')"
            />
            <p v-if="errors.password" class="text-xs text-error-600 mt-1">
              {{ errors.password }}
            </p>
          </div>
          <label class="mt-4 flex items-center gap-2 cursor-pointer select-none">
            <input
              v-model="form.sendWelcomeEmail"
              type="checkbox"
              class="w-4 h-4 rounded border-neutral-300 text-secondary-500 focus:ring-secondary-500"
            />
            <span class="text-sm text-neutral-800">{{
              t("admin.employees.create.sendWelcomeEmail")
            }}</span>
          </label>
          <p class="text-xs text-neutral-500 mt-1">
            {{ t("admin.employees.view.lifecycleEmailTemplateHint") }}
          </p>
        </div>
      </div>
    </div>

    <!-- Attendance Configuration -->
    <div class="pt-6 border-t border-neutral-100">
      <div class="flex items-center gap-2 mb-4 text-sm font-semibold text-secondary-600">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        {{ t("admin.employees.create.attendance") }}
      </div>
      <div>
        <FieldLabel required>{{ t("admin.employees.create.attendanceType") }}</FieldLabel>
        <select
          v-model="form.attendanceType"
          class="input-base text-sm"
          :disabled="resourcesLoading"
        >
          <option value="">{{ t("admin.employees.create.selectAttendanceType") }}</option>
          <option v-for="attType in attendanceTypes" :key="attType.id" :value="attType.code">
            {{ attType.name }}
          </option>
        </select>
        <p class="text-xs text-neutral-400 mt-1">
          {{ t("admin.employees.create.attendanceHint") }}
        </p>
      </div>
      <div class="mt-4">
        <FieldLabel>{{ t("admin.employees.create.site") }}</FieldLabel>
        <select v-model="form.siteId" data-testid="site" class="input-base text-sm">
          <option value="">{{ t("admin.employees.create.selectSite") }}</option>
          <option v-for="s in sites" :key="s.id" :value="String(s.id)">{{ s.name }}</option>
        </select>
        <p class="text-xs text-neutral-400 mt-1">{{ t("admin.employees.create.siteHint") }}</p>
      </div>
      <div class="mt-4">
        <FieldLabel>{{ t("admin.employees.create.devicePin") }}</FieldLabel>
        <input
          v-model="form.devicePin"
          type="text"
          maxlength="20"
          autocomplete="off"
          data-testid="device-pin"
          class="input-base text-sm"
          :placeholder="t('admin.employees.create.devicePinPlaceholder')"
        />
        <p class="text-xs text-neutral-400 mt-1">
          {{ t("admin.employees.create.devicePinHint") }}
        </p>
      </div>
    </div>

    <!-- Probation Period -->
    <div class="pt-6 border-t border-neutral-100">
      <div class="flex items-center gap-2 mb-4 text-sm font-semibold text-secondary-600">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        {{ t("admin.employees.create.probation") }}
        <span class="ml-1 text-xs px-2 py-0.5 rounded bg-neutral-100 text-neutral-500 font-normal">
          {{ t("common.optional") }}
        </span>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <FieldLabel>{{ t("admin.employees.create.probationDuration") }}</FieldLabel>
          <select v-model.number="form.probationMonths" class="input-base text-sm">
            <option :value="0">{{ t("admin.employees.create.noProbation") }}</option>
            <option :value="1">{{ t("admin.employees.create.months", { n: 1 }) }}</option>
            <option :value="3">{{ t("admin.employees.create.months", { n: 3 }) }}</option>
            <option :value="6">{{ t("admin.employees.create.months", { n: 6 }) }}</option>
            <option :value="12">{{ t("admin.employees.create.months", { n: 12 }) }}</option>
          </select>
        </div>
        <div>
          <FieldLabel>{{ t("admin.employees.create.probationEnd") }}</FieldLabel>
          <input
            :value="probationEndDate"
            type="text"
            class="input-base text-sm bg-neutral-50 text-neutral-500 cursor-not-allowed"
            :placeholder="t('admin.employees.create.autoCalculated')"
            readonly
          />
          <p class="text-xs text-neutral-400 mt-1">
            {{ t("admin.employees.create.probationEndHint") }}
          </p>
        </div>
      </div>
      <div class="mt-4">
        <FieldLabel>{{ t("admin.employees.create.probationNotes") }}</FieldLabel>
        <textarea
          v-model="form.probationNotes"
          rows="2"
          class="input-base text-sm"
          :placeholder="t('admin.employees.create.probationNotesPlaceholder')"
        ></textarea>
      </div>
    </div>

    <!-- Statut fiscal & paiement (paie RDC / Afrique) -->
    <div class="pt-6 border-t border-neutral-100">
      <div class="flex items-center gap-2 mb-4 text-sm font-semibold text-secondary-600">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        {{ t("statutory.employee.section") }}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <FieldLabel>{{ t("statutory.employee.nationality") }}</FieldLabel>
          <input v-model="form.nationality" maxlength="2" class="input-base text-sm uppercase" placeholder="CD" />
          <p v-if="errors.nationality" class="text-xs text-error-600 mt-1">{{ errors.nationality }}</p>
        </div>
        <div>
          <FieldLabel>{{ t("statutory.employee.maritalStatus") }}</FieldLabel>
          <select v-model="form.maritalStatus" class="input-base text-sm">
            <option value="">—</option>
            <option v-for="m in MARITAL_STATUSES" :key="m" :value="m">{{ t(`statutory.employee.marital.${m}`) }}</option>
          </select>
        </div>
        <label class="md:col-span-2 inline-flex items-center gap-2 text-sm text-neutral-800">
          <input v-model="form.isExpatriate" type="checkbox" class="rounded border-neutral-300" />
          {{ t("statutory.employee.expatriate") }}
        </label>
        <div>
          <FieldLabel>{{ t("statutory.employee.paymentMethod") }}</FieldLabel>
          <select v-model="form.paymentMethod" class="input-base text-sm">
            <option v-for="m in PAYMENT_METHODS" :key="m" :value="m">{{ t(`statutory.batches.method.${m}`) }}</option>
          </select>
        </div>
        <div v-if="form.paymentMethod === 'bank'">
          <FieldLabel>{{ t("statutory.employee.bankAccount") }}</FieldLabel>
          <input v-model="form.bankAccount" maxlength="64" class="input-base text-sm font-mono" />
        </div>
        <template v-if="form.paymentMethod === 'mobile_money'">
          <div>
            <FieldLabel required>{{ t("statutory.employee.mobileOperator") }}</FieldLabel>
            <select v-model="form.mobileMoneyOperator" class="input-base text-sm" :class="{ 'border-error-500 ring-1 ring-error-500': errors.mobileMoneyOperator }">
              <option value="">—</option>
              <option v-for="op in MOBILE_MONEY_OPERATORS" :key="op.id" :value="op.id">{{ op.label }}</option>
            </select>
            <p v-if="errors.mobileMoneyOperator" class="text-xs text-error-600 mt-1">{{ errors.mobileMoneyOperator }}</p>
          </div>
          <div>
            <FieldLabel required>{{ t("statutory.employee.mobileNumber") }}</FieldLabel>
            <input
              v-model="form.mobileMoneyNumber"
              maxlength="40"
              class="input-base text-sm font-mono"
              :class="{ 'border-error-500 ring-1 ring-error-500': errors.mobileMoneyNumber }"
              :placeholder="mobileMoneyPlaceholder"
            />
            <p v-if="errors.mobileMoneyNumber" class="text-xs text-error-600 mt-1">{{ errors.mobileMoneyNumber }}</p>
          </div>
        </template>
      </div>
      <p class="text-xs text-neutral-400 mt-2">{{ t("statutory.employee.dependentsLater") }}</p>
    </div>
  </div>
</template>

<script setup>
import { inject } from "vue";
import { useI18n } from "../../../i18n/index.js";
import { FieldLabel, NEW_EMPLOYEE_FORM } from "./formParts.js";

/** Étape 2 du formulaire de création : poste, rattachement, contrat, paiement, compte. */
const { t } = useI18n();
const { MARITAL_STATUSES, PAYMENT_METHODS, MOBILE_MONEY_OPERATORS, resourcesLoading, resourcesError, teams, designations, shifts, managers, departments, sites, attendanceTypes, roleOptions, loadResources, form, errors, mobileMoneyPlaceholder, probationEndDate } = inject(NEW_EMPLOYEE_FORM);
</script>
