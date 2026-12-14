<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-xl font-semibold text-neutral-900">{{ t("admin.employees.create.step1.title") }}</h2>
      <p class="text-sm text-neutral-500 mt-1">
        {{ t("admin.employees.create.step1.intro") }}
      </p>
    </div>

    <!-- Profile Picture dropzone -->
    <div>
      <label class="block text-sm font-medium text-neutral-700 mb-1.5">
        {{ t("admin.employees.create.photo") }}
      </label>
      <label
        class="block cursor-pointer rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50/60 hover:bg-neutral-50 transition-colors px-6 py-10 text-center"
      >
        <input
          ref="photoInput"
          type="file"
          class="hidden"
          accept="image/png,image/jpeg,image/jpg"
          @change="handlePhotoUpload"
        />
        <div v-if="!profilePhotoPreview">
          <svg
            class="w-10 h-10 mx-auto text-neutral-400 mb-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.8"
              d="M3 15a4 4 0 004 4h10a4 4 0 003.8-5.4A4 4 0 0016 10a5 5 0 00-9.9 1A4 4 0 003 15z"
            />
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.8"
              d="M12 12v6m0-6l-2 2m2-2l2 2"
            />
          </svg>
          <p class="text-sm font-medium text-neutral-600">
            {{ t("admin.employees.create.photoHint") }}
          </p>
          <p class="text-xs text-neutral-400 mt-1">
            {{ t("admin.employees.create.photoTypes") }}
          </p>
        </div>
        <div v-else class="flex items-center justify-center gap-4">
          <img
            :src="profilePhotoPreview"
            :alt="t('admin.employees.create.photoAlt')"
            class="w-24 h-24 rounded-lg object-cover border border-neutral-200"
          />
          <button
            type="button"
            class="text-sm text-error-600 hover:underline"
            @click.prevent="removePhoto"
          >
            {{ t("admin.employees.create.removePhoto") }}
          </button>
        </div>
      </label>
    </div>

    <!-- Ligne 1 : Code / Email / Phone -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div>
        <FieldLabel required>{{ t("admin.employees.create.code") }}</FieldLabel>
        <input
          v-model="form.employeeCode"
          type="text"
          class="input-base text-sm"
          :class="{ 'border-error-500 ring-1 ring-error-500': errors.employeeCode }"
          :placeholder="t('admin.employees.create.codePlaceholder')"
        />
        <p v-if="errors.employeeCode" class="text-xs text-error-600 mt-1">
          {{ errors.employeeCode }}
        </p>
        <p v-else class="text-xs text-neutral-400 mt-1">
          {{ t("admin.employees.create.codeHint") }}
        </p>
      </div>
      <div>
        <FieldLabel required>{{ t("admin.employees.create.email") }}</FieldLabel>
        <input
          v-model="form.email"
          type="email"
          class="input-base text-sm"
          :class="{ 'border-error-500 ring-1 ring-error-500': errors.email }"
          :placeholder="t('admin.employees.create.emailPlaceholder')"
        />
        <p v-if="errors.email" class="text-xs text-error-600 mt-1">
          {{ errors.email }}
        </p>
        <p v-else class="text-xs text-neutral-400 mt-1">
          {{ t("admin.employees.create.emailHint") }}
        </p>
      </div>
      <div>
        <FieldLabel required>{{ t("admin.employees.create.phone") }}</FieldLabel>
        <input
          v-model="form.phone"
          type="tel"
          class="input-base text-sm"
          :class="{ 'border-error-500 ring-1 ring-error-500': errors.phone }"
          :placeholder="t('admin.employees.create.phonePlaceholder')"
        />
        <p v-if="errors.phone" class="text-xs text-error-600 mt-1">
          {{ errors.phone }}
        </p>
        <p v-else class="text-xs text-neutral-400 mt-1">
          {{ t("admin.employees.create.phoneHint") }}
        </p>
      </div>
    </div>

    <!-- Ligne 2 : First / Last Name -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <FieldLabel required>{{ t("admin.employees.create.firstName") }}</FieldLabel>
        <input
          v-model="form.firstName"
          type="text"
          class="input-base text-sm"
          :class="{ 'border-error-500 ring-1 ring-error-500': errors.firstName }"
          :placeholder="t('admin.employees.create.firstNamePlaceholder')"
        />
        <p v-if="errors.firstName" class="text-xs text-error-600 mt-1">
          {{ errors.firstName }}
        </p>
      </div>
      <div>
        <FieldLabel required>{{ t("admin.employees.create.lastName") }}</FieldLabel>
        <input
          v-model="form.lastName"
          type="text"
          class="input-base text-sm"
          :class="{ 'border-error-500 ring-1 ring-error-500': errors.lastName }"
          :placeholder="t('admin.employees.create.lastNamePlaceholder')"
        />
        <p v-if="errors.lastName" class="text-xs text-error-600 mt-1">
          {{ errors.lastName }}
        </p>
      </div>
    </div>

    <!-- Ligne 3 : Gender / DOB -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <FieldLabel required>{{ t("admin.employees.create.gender") }}</FieldLabel>
        <select
          v-model="form.gender"
          class="input-base text-sm"
          :class="{ 'border-error-500 ring-1 ring-error-500': errors.gender }"
        >
          <option value="">{{ t("admin.employees.create.selectGender") }}</option>
          <option value="male">{{ t("admin.employees.create.gender.male") }}</option>
          <option value="female">{{ t("admin.employees.create.gender.female") }}</option>
          <option value="other">{{ t("admin.employees.create.gender.other") }}</option>
        </select>
        <p v-if="errors.gender" class="text-xs text-error-600 mt-1">
          {{ errors.gender }}
        </p>
      </div>
      <div>
        <FieldLabel required>{{ t("admin.employees.create.dob") }}</FieldLabel>
        <input
          v-model="form.dateOfBirth"
          type="date"
          class="input-base text-sm"
          :class="{ 'border-error-500 ring-1 ring-error-500': errors.dateOfBirth }"
          :placeholder="t('admin.employees.create.dobPlaceholder')"
        />
        <p v-if="errors.dateOfBirth" class="text-xs text-error-600 mt-1">
          {{ errors.dateOfBirth }}
        </p>
      </div>
    </div>

    <!-- Ligne 4 : Blood / Alt Phone -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <FieldLabel>{{ t("admin.employees.create.bloodGroup") }}</FieldLabel>
        <select v-model="form.bloodGroup" class="input-base text-sm">
          <option value="">{{ t("admin.employees.create.selectBloodGroup") }}</option>
          <option v-for="bg in bloodGroups" :key="bg" :value="bg">{{ bg }}</option>
        </select>
      </div>
      <div>
        <FieldLabel>{{ t("admin.employees.create.altPhone") }}</FieldLabel>
        <input
          v-model="form.alternativePhone"
          type="tel"
          class="input-base text-sm"
          :placeholder="t('admin.employees.create.altPhonePlaceholder')"
        />
      </div>
    </div>

    <!-- Address -->
    <div>
      <FieldLabel>{{ t("admin.employees.create.address") }}</FieldLabel>
      <textarea
        v-model="form.address"
        rows="2"
        class="input-base text-sm"
        :placeholder="t('admin.employees.create.addressPlaceholder')"
      ></textarea>
    </div>

    <!-- Emergency Contact Information -->
    <div class="pt-6 border-t border-neutral-100">
      <div class="flex items-center gap-2 mb-4 text-sm font-semibold text-neutral-700">
        <svg class="w-5 h-5 text-secondary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.95.68l1.5 4.5a1 1 0 01-.5 1.21l-2.26 1.13a11.04 11.04 0 005.52 5.52l1.13-2.26a1 1 0 011.21-.5l4.5 1.5a1 1 0 01.68.95V19a2 2 0 01-2 2h-1C9.72 21 3 14.28 3 6V5z"
          />
        </svg>
        {{ t("admin.employees.create.emergency") }}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <FieldLabel>{{ t("admin.employees.create.contactName") }}</FieldLabel>
          <input
            v-model="form.emergencyContactName"
            type="text"
            class="input-base text-sm"
            :placeholder="t('admin.employees.create.contactNamePlaceholder')"
          />
        </div>
        <div>
          <FieldLabel>{{ t("admin.employees.create.relationship") }}</FieldLabel>
          <select v-model="form.emergencyRelationship" class="input-base text-sm">
            <option value="">{{ t("admin.employees.create.selectRelationship") }}</option>
            <option v-for="r in relationships" :key="r.value" :value="r.value">{{ r.label }}</option>
          </select>
        </div>
        <div>
          <FieldLabel>{{ t("admin.employees.create.contactPhone") }}</FieldLabel>
          <input
            v-model="form.emergencyContactPhone"
            type="tel"
            class="input-base text-sm"
            :placeholder="t('admin.employees.create.contactPhonePlaceholder')"
          />
        </div>
        <div>
          <FieldLabel>{{ t("admin.employees.create.contactAddress") }}</FieldLabel>
          <textarea
            v-model="form.emergencyContactAddress"
            rows="1"
            class="input-base text-sm"
            :placeholder="t('admin.employees.create.contactAddressPlaceholder')"
          ></textarea>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { inject, ref } from "vue";
import { useI18n } from "../../../i18n/index.js";
import { FieldLabel, NEW_EMPLOYEE_FORM } from "./formParts.js";

/** Étape 1 du formulaire de création : identité, contact, photo, personne à prévenir. */
const { t } = useI18n();
const { form, errors, profilePhotoPreview, bloodGroups, relationships, handlePhotoUpload, clearPhoto } = inject(NEW_EMPLOYEE_FORM);

// Champ fichier propre à ce composant : vidé quand la photo est retirée.
const photoInput = ref(null);
function removePhoto() {
  clearPhoto();
  if (photoInput.value) photoInput.value.value = "";
}
</script>
