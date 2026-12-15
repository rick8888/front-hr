<template>
  <!-- Adaptateur historique : même API, rendu délégué à l'en-tête commun. -->
  <PageHero
    :title="title || t('admin.leave.title')"
    :breadcrumbs="[{ label: breadcrumbCurrent || t('admin.leave.breadcrumb') }]"
  >
    <template v-if="$slots.actions" #actions>
      <slot name="actions" />
    </template>
  </PageHero>
</template>

<script setup>
import PageHero from "../common/PageHero.vue";
import { useI18n } from "../../i18n/index.js";

defineProps({
  title: { type: String, default: "" },
  breadcrumbCurrent: { type: String, default: "" },
});

const { t } = useI18n();
</script>
