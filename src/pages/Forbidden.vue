<template>
  <div class="flex min-h-[60vh] items-center justify-center px-4 py-10 sm:px-8 sm:py-16">
    <div class="max-w-lg text-center">
      <div
        class="mb-6 text-8xl font-bold text-transparent bg-error-500 bg-clip-text"
      >
        403
      </div>
      <h1 class="text-3xl font-bold text-neutral-900 mb-2">{{ $t("scr.forbidden.access_denied") }}</h1>
      <p class="text-lg text-neutral-600 mb-8">
        {{ $t("scr.forbidden.you_do_not_have_the_rights_required_to_a") }}
      </p>
      <RouterLink to="/" class="btn-primary"> {{ $t("scr.forbidden.back_to_the_dashboard") }} </RouterLink>
    </div>
  </div>
</template>

<script setup></script>
