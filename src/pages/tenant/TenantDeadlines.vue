<template>
  <div class="px-4 py-4 sm:px-6 sm:py-6">
    <div class="max-w-7xl mx-auto space-y-6">
      <header class="text-center">
        <h1 class="text-2xl font-bold text-neutral-900 md:text-3xl">
          {{
            props.audience === "company_admin"
              ? "Rapport des déclarations fiscales et sociales"
              : "Mes déclarations fiscales et sociales"
          }}
        </h1>
        <p class="mt-2 text-sm text-neutral-500">
          {{ $t("scr.tenantDeadlines.past_and_upcoming_deadlines_based_on_the") }}
          <template v-if="store.company">
            — <strong class="text-neutral-700">{{ store.company.name }}</strong>
            <span v-if="store.company.country"> ({{ store.company.country }})</span>
          </template>
        </p>
      </header>

      <div
        v-if="store.error"
        class="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        {{ store.error }}
      </div>

      <nav class="flex gap-2 border-b border-neutral-200" role="tablist" :aria-label="$t('scr.tenantDeadlines.return_sections')">
        <button
          id="declarations-tab"
          type="button"
          role="tab"
          class="border-b-2 px-4 py-3 text-sm font-semibold transition-colors"
          :class="activeTab === 'declarations' ? 'border-primary-600 text-primary-700' : 'border-transparent text-neutral-500 hover:text-neutral-800'"
          :aria-selected="activeTab === 'declarations'"
          aria-controls="declarations-panel"
          @click="activeTab = 'declarations'"
        >
          {{ $t("scr.tenantDeadlines.returns") }}
        </button>
        <button
          id="calendar-tab"
          type="button"
          role="tab"
          class="border-b-2 px-4 py-3 text-sm font-semibold transition-colors"
          :class="activeTab === 'calendar' ? 'border-primary-600 text-primary-700' : 'border-transparent text-neutral-500 hover:text-neutral-800'"
          :aria-selected="activeTab === 'calendar'"
          aria-controls="calendar-panel"
          @click="activeTab = 'calendar'"
        >
          {{ $t("scr.tenantDeadlines.deadline_calendar") }}
        </button>
        <button
          id="evolution-tab"
          type="button"
          role="tab"
          class="border-b-2 px-4 py-3 text-sm font-semibold transition-colors"
          :class="activeTab === 'evolution' ? 'border-primary-600 text-primary-700' : 'border-transparent text-neutral-500 hover:text-neutral-800'"
          :aria-selected="activeTab === 'evolution'"
          aria-controls="evolution-panel"
          @click="activeTab = 'evolution'"
        >
          {{ $t("scr.tenantDeadlines.trend") }}
        </button>
      </nav>

      <section
        v-if="activeTab === 'declarations'"
        id="declarations-panel"
        role="tabpanel"
        aria-labelledby="declarations-tab"
        class="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 class="text-base font-semibold text-neutral-900">{{ $t("scr.tenantDeadlines.estimated_amounts_to_remit") }}</h2>
            <p class="mt-1 text-xs text-neutral-500">
              {{ $t("scr.tenantDeadlines.employee_deductions_and_employer_contrib") }}
            </p>
          </div>
          <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label for="declaration-period" class="text-sm font-medium text-neutral-700">{{ $t("scr.tenantDeadlines.deadline_month") }}</label>
            <input
              id="declaration-period"
              v-model="store.reportPeriod"
              type="month"
              class="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
              :disabled="store.reportLoading || store.pdfLoading"
              @change="store.loadReport()"
            />
            <button
              type="button"
              class="inline-flex items-center justify-center rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
              :disabled="store.reportLoading || store.pdfLoading || !store.report"
              @click="store.downloadReportPdf()"
            >
              {{ store.pdfLoading ? "Préparation…" : "Télécharger le PDF" }}
            </button>
          </div>
        </div>

        <div
          v-if="store.reportError"
          class="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {{ store.reportError }}
        </div>
        <div v-if="store.reportLoading" class="py-8 text-center text-sm text-neutral-500">
          {{ $t("scr.tenantDeadlines.loading_amounts") }}
        </div>
        <template v-else-if="store.report">
          <p class="mt-4 text-xs text-neutral-500">
            {{ store.report.payroll_count }} {{ $t("scr.tenantDeadlines.calculated_validated_or_paid_payslip_s_i") }}
          </p>
          <div
            v-if="store.report.unmapped_obligations?.length"
            class="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800"
          >
            {{ $t("scr.tenantDeadlines.some_obligations_cannot_be_included_in_t") }}
            {{ store.report.unmapped_obligations.map((obligation) => obligation.name).join(", ") }}.
          </div>
          <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <article
              v-for="row in store.report.obligations"
              :key="row.id"
              class="rounded-lg border border-neutral-200 bg-neutral-50/60 p-4"
            >
              <div class="flex items-start justify-between gap-2">
                <div>
                  <h3 class="text-sm font-semibold text-neutral-800">{{ row.authority || row.name }}</h3>
                  <p class="mt-0.5 text-xs text-neutral-500">{{ row.name }}</p>
                  <p class="mt-1 text-[11px] text-neutral-500">
                    {{ $t("scr.tenantDeadlines.reference") }} {{ row.reference_period_label }} {{ $t("scr.tenantDeadlines.due") }} {{ formatFrenchDate(row.due_date) }}
                  </p>
                  <p v-if="row.missing_payroll_periods?.length" class="mt-1 text-[11px] font-medium text-amber-700">
                    {{ $t("scr.tenantDeadlines.missing_payslips") }} {{ row.missing_payroll_periods.join(", ") }}{{ $t("scr.tenantDeadlines.amount_to_be_confirmed") }}
                  </p>
                </div>
                <span
                  class="rounded-md px-2 py-0.5 text-xs font-semibold"
                  :class="row.type === 'fiscal' ? 'bg-violet-50 text-violet-800' : 'bg-sky-50 text-sky-800'"
                >
                  {{ typeLabel(row.type) }}
                </span>
              </div>
              <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3">
                <p
                  class="text-xs font-medium"
                  :class="row.payment.status === 'paid' ? 'text-emerald-700' : row.payment.status === 'partial' ? 'text-amber-700' : 'text-neutral-500'"
                >
                  {{ paymentStatusLabel(row.payment.status) }}
                </p>
                <button
                  type="button"
                  role="switch"
                  class="inline-flex items-center gap-2 rounded-md px-1 py-0.5 text-xs font-semibold transition-colors disabled:opacity-60"
                  :class="row.payment.status === 'paid' ? 'text-emerald-700' : 'text-neutral-600'"
                  :aria-checked="row.payment.status === 'paid'"
                  :aria-label="row.payment.status === 'paid' ? 'Marquer comme non soldé' : 'Marquer comme soldé'"
                  :disabled="store.paymentUpdating[row.id] || store.paymentSaving[row.id]"
                  @click="togglePaymentSettlement(row)"
                >
                  <span
                    class="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors"
                    :class="row.payment.status === 'paid' ? 'bg-emerald-600' : 'bg-neutral-300'"
                  >
                    <span
                      class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                      :class="row.payment.status === 'paid' ? 'translate-x-4' : 'translate-x-0.5'"
                    />
                  </span>
                  <span>
                    {{
                      store.paymentUpdating[row.id]
                        ? "Mise à jour…"
                        : row.payment.status === "paid"
                          ? "Soldé"
                          : "Non soldé"
                    }}
                  </span>
                </button>
              </div>
              <div v-if="paymentFormOpen[row.id] && row.payment.status !== 'paid'" class="mt-3 rounded-lg border border-emerald-200 bg-white p-3">
                <div class="grid gap-3 sm:grid-cols-2">
                  <label class="text-xs font-medium text-neutral-700">
                    {{ $t("scr.tenantDeadlines.amount_paid") }}
                    <input
                      v-model="paymentForms[row.id].amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      class="input-base mt-1 w-full text-sm"
                    />
                  </label>
                  <label class="text-xs font-medium text-neutral-700">
                    {{ $t("scr.tenantDeadlines.currency") }}
                    <input
                      v-model.trim="paymentForms[row.id].currency"
                      type="text"
                      maxlength="3"
                      placeholder="MAD"
                      required
                      class="input-base mt-1 w-full text-sm uppercase"
                    />
                  </label>
                  <label class="text-xs font-medium text-neutral-700">
                    {{ $t("scr.tenantDeadlines.payment_date") }}
                    <input
                      v-model="paymentForms[row.id].paid_at"
                      type="datetime-local"
                      required
                      class="input-base mt-1 w-full text-sm"
                    />
                  </label>
                  <label class="text-xs font-medium text-neutral-700">
                    {{ $t("scr.tenantDeadlines.payment_reference") }}
                    <input
                      v-model.trim="paymentForms[row.id].reference"
                      type="text"
                      maxlength="120"
                      class="input-base mt-1 w-full text-sm"
                    />
                  </label>
                  <label class="text-xs font-medium text-neutral-700 sm:col-span-2">
                    {{ $t("scr.tenantDeadlines.proof_pdf_or_image_10_mb_max") }}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      class="mt-1 block w-full text-xs text-neutral-600"
                      @change="setPaymentProof(row.id, $event)"
                    />
                  </label>
                  <label class="text-xs font-medium text-neutral-700 sm:col-span-2">
                    {{ $t("scr.tenantDeadlines.note_optional") }}
                    <textarea
                      v-model.trim="paymentForms[row.id].notes"
                      rows="2"
                      maxlength="2000"
                      class="input-base mt-1 w-full text-sm"
                    />
                  </label>
                </div>
                <div class="mt-3 flex justify-end gap-2">
                  <button type="button" class="rounded-md border border-neutral-300 px-3 py-1.5 text-xs" @click="paymentFormOpen[row.id] = false">
                    {{ $t("scr.tenantDeadlines.cancel") }}
                  </button>
                  <button
                    type="button"
                    class="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                    :disabled="store.paymentSaving[row.id] || !paymentForms[row.id].amount || !paymentForms[row.id].currency || !paymentForms[row.id].paid_at"
                    @click="savePayment(row)"
                  >
                    {{ store.paymentSaving[row.id] ? "Enregistrement…" : "Enregistrer le paiement" }}
                  </button>
                </div>
              </div>

              <div class="mt-4 border-t border-neutral-200 pt-3">
                <h4 class="text-xs font-semibold uppercase text-neutral-600">{{ $t("scr.tenantDeadlines.filing_status") }}</h4>
                <div class="mt-2 grid gap-2 sm:grid-cols-2">
                  <label class="text-xs font-medium text-neutral-700">
                    {{ $t("scr.tenantDeadlines.status") }}
                    <select v-model="filingForms[row.id].status" class="input-base mt-1 w-full text-sm">
                      <option
                        v-for="status in filingStatuses(row.filing.status)"
                        :key="status.value"
                        :value="status.value"
                      >
                        {{ status.label }}
                      </option>
                    </select>
                  </label>
                  <label class="text-xs font-medium text-neutral-700">
                    {{ $t("scr.tenantDeadlines.agency_reference") }}
                    <input
                      v-model.trim="filingForms[row.id].external_reference"
                      type="text"
                      maxlength="120"
                      class="input-base mt-1 w-full text-sm"
                    />
                  </label>
                  <label v-if="filingForms[row.id].status === 'rejected'" class="text-xs font-medium text-neutral-700 sm:col-span-2">
                    {{ $t("scr.tenantDeadlines.rejection_reason") }}
                    <textarea
                      v-model.trim="filingForms[row.id].rejection_reason"
                      rows="2"
                      required
                      maxlength="5000"
                      class="input-base mt-1 w-full text-sm"
                    />
                  </label>
                  <label class="text-xs font-medium text-neutral-700 sm:col-span-2">
                    {{ $t("scr.tenantDeadlines.filing_receipt_or_document_pdf_or_image") }}
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      class="mt-1 block w-full text-xs text-neutral-600"
                      @change="setSubmissionFile(row.id, $event)"
                    />
                  </label>
                </div>
                <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <button
                    v-if="row.filing.id && row.filing.has_file"
                    type="button"
                    class="text-xs font-medium text-primary-700 hover:underline"
                    @click="store.downloadDeclarationFile(`/compliance-declarations/${row.filing.id}/submission-file`, `declaration-${row.code}-${store.reportPeriod}.pdf`)"
                  >
                    {{ $t("scr.tenantDeadlines.download_the_filing_document") }}
                  </button>
                  <button
                    type="button"
                    class="ml-auto rounded-md bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
                    :disabled="store.filingUpdating[row.id] || (filingForms[row.id].status === 'rejected' && !filingForms[row.id].rejection_reason)"
                    @click="saveFiling(row)"
                  >
                    {{ store.filingUpdating[row.id] ? "Enregistrement…" : "Enregistrer le dépôt" }}
                  </button>
                </div>
              </div>

              <div class="mt-4 border-t border-neutral-200 pt-3 space-y-2">
                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="rounded-md border border-primary-300 px-3 py-1.5 text-xs font-semibold text-primary-700 hover:bg-primary-50 disabled:opacity-60"
                    :disabled="store.receiptLoading[row.id]"
                    @click="previewReceipt(row)"
                  >
                    {{ store.receiptLoading[row.id] ? "Génération du reçu…" : "Visualiser le reçu BravoRH" }}
                  </button>
                </div>

                <div
                  v-if="supportsPreetabli(row)"
                  class="rounded-md border border-sky-200 bg-sky-50/60 p-3"
                >
                  <p class="text-xs font-semibold text-sky-900">{{ $t("scr.tenantDeadlines.affebds_pre_filled_file_damancom") }}</p>
                  <p v-if="row.preetabli?.has_file" class="mt-1 text-[11px] text-sky-800">
                    {{ $t("scr.tenantDeadlines.imported") }} {{ row.preetabli.source_filename || $t("scr.tenantDeadlines.file") }}
                    — {{ row.preetabli.insured_count ?? 0 }} {{ $t("scr.tenantDeadlines.insured_person_s") }}
                    <span v-if="row.preetabli.period_token"> · {{ row.preetabli.period_token }}</span>
                  </p>
                  <p v-else class="mt-1 text-[11px] text-sky-800">
                    {{ $t("scr.tenantDeadlines.required_for_a_main_ds_return_without_a") }}
                  </p>
                  <label class="mt-2 inline-flex items-center gap-2 text-xs font-medium text-sky-900">
                    <input
                      type="file"
                      accept=".txt,text/plain"
                      class="block w-full text-xs"
                      :disabled="store.preetabliUploading[row.id]"
                      @change="onPreetabliSelected(row, $event)"
                    />
                  </label>
                  <p v-if="store.preetabliUploading[row.id]" class="mt-1 text-[11px] text-sky-700">{{ $t("scr.tenantDeadlines.importing") }}</p>
                </div>

                <div class="flex flex-wrap items-end gap-2">
                  <label class="text-[11px] font-medium text-neutral-600">
                    {{ $t("scr.tenantDeadlines.official_export") }}
                    <select
                      v-model="exportFormats[row.id]"
                      class="input-base mt-1 block min-w-[14rem] text-xs"
                      :disabled="store.exportLoading[row.id] || !row.is_calculable"
                    >
                      <option
                        v-for="fmt in availableFormats(row)"
                        :key="fmt.id"
                        :value="fmt.id"
                        :disabled="!fmt.available"
                      >
                        {{ fmt.label }}{{ fmt.available ? "" : " (indisponible)" }}
                      </option>
                    </select>
                  </label>
                  <button
                    type="button"
                    class="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 disabled:opacity-60"
                    :disabled="store.exportLoading[row.id] || !row.is_calculable || !selectedFormatAvailable(row)"
                    @click="downloadExport(row)"
                  >
                    {{ store.exportLoading[row.id] ? "Export…" : "Télécharger" }}
                  </button>
                </div>
                <p v-if="exportNotices[row.id]" class="text-[11px] text-amber-700">
                  {{ exportNotices[row.id] }}
                </p>
                <p class="text-[11px] text-neutral-500">
                  {{ $t("scr.tenantDeadlines.csv_xml_workfile_always_available_offici") }}
                </p>
              </div>

              <template v-if="row.is_calculable">
                <div v-for="amount in row.amounts" :key="amount.currency" class="mt-3">
                  <p class="text-lg font-bold text-neutral-900">
                    {{ amount.is_complete ? formatAmount(amount.total, amount.currency) : `Partiel : ${formatAmount(amount.known_total, amount.currency)}` }}
                  </p>
                  <p class="mt-1 text-xs text-neutral-500">
                    {{ $t("scr.tenantDeadlines.employee") }} {{ formatAmount(amount.employee, amount.currency) }}
                    <span aria-hidden="true">·</span>
                    {{ $t("scr.tenantDeadlines.employer") }} {{ formatAmount(amount.employer, amount.currency) }}
                  </p>
                  <p class="mt-1 text-xs font-medium text-neutral-700">
                    {{ $t("scr.tenantDeadlines.paid") }} {{ formatAmount(amount.paid, amount.currency) }}
                    <span aria-hidden="true">·</span>
                    {{ $t("scr.tenantDeadlines.balance") }} {{ amount.is_complete ? formatAmount(amount.remaining, amount.currency) : $t("scr.tenantDeadlines.to_confirm") }}
                  </p>
                  <p v-if="amount.missing_employer_codes.length" class="mt-1 text-xs text-amber-700">
                    {{ $t("scr.tenantDeadlines.employer_share_missing_from_payroll_line") }} {{ amount.missing_employer_codes.join(", ") }}.
                  </p>
                </div>
              </template>
              <p v-else class="mt-3 text-xs font-medium text-amber-700">
                {{ $t("scr.tenantDeadlines.amount_cannot_be_computed_no_payroll_cod") }}
              </p>
              <p v-if="row.is_calculable && !row.amounts.length" class="mt-3 text-xs text-neutral-500">
                {{ $t("scr.tenantDeadlines.no_payroll_available_for_this_month") }}
              </p>
              <details v-if="row.payment.payments.length" class="mt-4 border-t border-neutral-200 pt-3">
                <summary class="cursor-pointer text-xs font-semibold text-neutral-700">{{ $t("scr.tenantDeadlines.payment_proofs") }}</summary>
                <div v-if="row.payment.payments.length" class="mt-2 space-y-2">
                  <div v-for="payment in row.payment.payments" :key="payment.id" class="rounded-md bg-white p-2 text-xs">
                    <p class="font-medium text-neutral-800">
                      {{ formatAmount(payment.amount, payment.currency) }} — {{ formatDateTime(payment.paid_at) }}
                    </p>
                    <p v-if="payment.reference" class="mt-0.5 text-neutral-500">{{ $t("scr.tenantDeadlines.reference_263") }} {{ payment.reference }}</p>
                    <p v-if="payment.paid_by" class="text-neutral-500">{{ $t("scr.tenantDeadlines.entered_by") }} {{ payment.paid_by }}</p>
                    <button
                      v-if="payment.has_proof"
                      type="button"
                      class="mt-1 font-medium text-primary-700 hover:underline"
                      @click="store.downloadDeclarationFile(`/compliance-declarations/${row.filing.id}/payments/${payment.id}/proof`, `justificatif-${payment.id}`)"
                    >
                      {{ $t("scr.tenantDeadlines.download_the_proof") }}
                    </button>
                  </div>
                </div>
              </details>
              <section class="mt-4 border-t border-neutral-200 pt-3">
                <h4 class="text-xs font-semibold uppercase text-neutral-600">
                  {{ $t("scr.tenantDeadlines.return_history") }}
                  <span class="ml-1 font-normal normal-case text-neutral-500">({{ row.history.length }} {{ $t("scr.tenantDeadlines.action") }}{{ row.history.length > 1 ? "s" : "" }})</span>
                </h4>
                <ol v-if="row.history.length" class="mt-3 space-y-3 border-l border-neutral-200 pl-3">
                  <li
                    v-for="(event, index) in row.history"
                    :key="`${event.created_at}-${index}`"
                    class="relative text-xs text-neutral-600"
                  >
                    <span class="absolute -left-[17px] top-1 h-2 w-2 rounded-full bg-primary-500" aria-hidden="true" />
                    <p class="font-medium text-neutral-800">{{ historyEventLabel(event.event) }}</p>
                    <p v-if="historyEventDetails(event)" class="mt-0.5 whitespace-pre-line">
                      {{ historyEventDetails(event) }}
                    </p>
                    <p class="mt-0.5 text-neutral-500">
                      <span v-if="event.user">{{ event.user }}</span>
                      <span v-if="event.user && event.created_at"> · </span>
                      <span v-if="event.created_at">{{ formatDateTime(event.created_at) }}</span>
                    </p>
                  </li>
                </ol>
                <p v-else class="mt-2 text-xs text-neutral-500">
                  {{ $t("scr.tenantDeadlines.no_action_recorded_for_this_return") }}
                </p>
              </section>
            </article>
          </div>
          <div class="mt-4 border-t border-neutral-200 pt-4">
            <h3 class="text-sm font-semibold text-neutral-800">{{ $t("scr.tenantDeadlines.summary_of_amounts_by_currency") }}</h3>
            <p
              v-for="total in store.report.totals_by_currency"
              :key="total.currency"
              class="mt-1 text-lg font-bold text-primary-700"
            >
              {{ total.is_complete ? formatAmount(total.total, total.currency) : `Sous-total connu : ${formatAmount(total.known_total, total.currency)}` }}
              <span class="text-xs font-normal text-neutral-500">
                {{ $t("scr.tenantDeadlines.employees") }} {{ formatAmount(total.employee, total.currency) }} {{ $t("scr.tenantDeadlines.employer_271") }}
                {{ formatAmount(total.employer, total.currency) }})
              </span>
            </p>
            <p v-if="!store.report.totals_by_currency.length" class="mt-1 text-sm text-neutral-500">
              {{ $t("scr.tenantDeadlines.no_payslip_available_for_this_period") }}
            </p>
          </div>
          <p class="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {{ store.report.notice }} {{ $t("scr.tenantDeadlines.obligations_without_a_linked_code_and_mi") }}
          </p>
        </template>
      </section>

      <div
        v-else-if="activeTab === 'calendar'"
        id="calendar-panel"
        role="tabpanel"
        aria-labelledby="calendar-tab"
        class="space-y-6"
      >
      <section class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <KpiCard
          :title="$t('scr.tenantDeadlines.this_month')"
          :value="store.thisMonthCount"
          :unit-label="$t('scr.tenantDeadlines.unit_deadlines')"
          tone="blue"
          :loading="store.loading"
        >
          <template #icon>
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </template>
        </KpiCard>
        <KpiCard
          :title="$t('scr.tenantDeadlines.due_soon')"
          :value="store.dueSoonCount"
          :unit-label="$t('scr.tenantDeadlines.unit_7_days')"
          tone="violet"
          :loading="store.loading"
        >
          <template #icon>
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </template>
        </KpiCard>
        <KpiCard
          :title="$t('scr.tenantDeadlines.overdue')"
          :value="store.overdueCount"
          :unit-label="$t('scr.tenantDeadlines.unit_returns')"
          tone="red"
          :loading="store.loading"
        >
          <template #icon>
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </template>
        </KpiCard>
      </section>

      <TableCard>
        <template #header>
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-base font-semibold text-neutral-800">{{ $t("scr.tenantDeadlines.deadline_tracking") }}</h2>
              <p class="text-xs text-neutral-500">{{ $t("scr.tenantDeadlines.last_deadline_and_next_due_date_by_oblig") }}</p>
            </div>
            <div class="inline-flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5">
              <button
                v-for="tab in typeTabs"
                :key="tab.id"
                type="button"
                class="rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
                :class="store.typeFilter === tab.id ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500 hover:text-neutral-700'"
                :disabled="store.loading"
                @click="store.typeFilter = tab.id"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>
        </template>

        <thead>
          <tr class="border-b border-neutral-200 bg-neutral-50/80">
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">{{ $t("scr.tenantDeadlines.obligation") }}</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">{{ $t("scr.tenantDeadlines.type") }}</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">{{ $t("scr.tenantDeadlines.agency") }}</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">{{ $t("scr.tenantDeadlines.period_covered") }}</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">{{ $t("scr.tenantDeadlines.deadline") }}</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">{{ $t("scr.tenantDeadlines.time_left") }}</th>
            <th class="px-4 py-3 text-left text-xs font-semibold uppercase text-neutral-500">{{ $t("scr.tenantDeadlines.status") }}</th>
          </tr>
        </thead>

        <tbody class="divide-y divide-neutral-100">
          <tr v-if="store.loading">
            <td colspan="7" class="px-6 py-16 text-center text-sm text-neutral-600">
              <span class="inline-flex items-center gap-2">
                <span
                  class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-neutral-200 border-t-primary-600"
                  aria-hidden="true"
                />
                {{ $t("scr.tenantDeadlines.loading") }}
              </span>
            </td>
          </tr>
          <tr v-else-if="!store.filteredDeadlines.length">
            <td colspan="7" class="px-6 py-12 text-center text-sm text-neutral-500">
              <template v-if="!store.company">
                {{ $t("scr.tenantDeadlines.no_company_linked_to_your_account") }}
              </template>
              <template v-else>
                {{ $t("scr.tenantDeadlines.no_active_filing_obligation_for_this_cou") }}
              </template>
            </td>
          </tr>
          <template v-else>
            <tr
              v-for="row in store.filteredDeadlines"
              :key="`${row.obligation_id}-${row.due_date}`"
              class="hover:bg-neutral-50/60"
            >
              <td class="px-4 py-3">
                <p class="text-sm font-medium text-neutral-800">{{ row.name }}</p>
                <p class="mt-0.5 font-mono text-xs text-neutral-500">{{ row.code }}</p>
              </td>
              <td class="px-4 py-3">
                <span
                  class="inline-flex rounded-md px-2 py-0.5 text-xs font-semibold"
                  :class="row.type === 'fiscal' ? 'bg-violet-50 text-violet-800' : 'bg-sky-50 text-sky-800'"
                >
                  {{ typeLabel(row.type) }}
                </span>
              </td>
              <td class="px-4 py-3 text-sm text-neutral-600">{{ row.authority || "—" }}</td>
              <td class="px-4 py-3 text-sm text-neutral-800">{{ row.reference_period_label }}</td>
              <td class="px-4 py-3 text-sm font-medium text-neutral-800">
                {{ formatFrenchDate(row.due_date) }}
                <p v-if="row.grace_end_date !== row.due_date" class="text-xs font-normal text-neutral-500">
                  {{ $t("scr.tenantDeadlines.grace_period_until") }} {{ formatFrenchDate(row.grace_end_date) }}
                </p>
              </td>
              <td class="px-4 py-3 text-sm">
                <span
                  v-if="row.status === 'paid'"
                  class="font-medium text-emerald-700"
                >
                  {{ $t("scr.tenantDeadlines.settled") }}
                </span>
                <span
                  v-else
                  :class="row.days_until < 0 ? 'text-red-600 font-medium' : row.days_until <= 7 ? 'text-amber-700 font-medium' : 'text-neutral-600'"
                >
                  <template v-if="row.days_until < 0">J+{{ Math.abs(row.days_until) }} {{ $t("scr.tenantDeadlines.late") }}</template>
                  <template v-else-if="row.days_until === 0">{{ $t("scr.tenantDeadlines.today") }}</template>
                  <template v-else>J-{{ row.days_until }}</template>
                </span>
              </td>
              <td class="px-4 py-3">
                <span
                  class="inline-flex rounded-md px-2 py-0.5 text-xs font-semibold"
                  :class="statusClass(row.status)"
                >
                  {{ deadlineStatusLabel(row.status) }}
                </span>
              </td>
            </tr>
          </template>
        </tbody>
      </TableCard>

      <div
        v-if="!store.loading && store.obligations.length"
        class="rounded-lg border border-neutral-200 bg-neutral-50/60 px-4 py-3 text-xs text-neutral-500"
      >
        {{ $t("scr.tenantDeadlines.calendar_deadlines_come_from_the_country") }}
      </div>
      </div>

      <div
        v-else-if="activeTab === 'evolution'"
        id="evolution-panel"
        role="tabpanel"
        aria-labelledby="evolution-tab"
      >
        <ComplianceEvolutionPanel :active="activeTab === 'evolution'" />
      </div>
    </div>
    <div
      v-if="receiptPreview"
      class="fixed inset-0 z-[100] flex items-center justify-center bg-neutral-950/60 p-3 backdrop-blur-sm sm:p-6"
      @click.self="closeReceiptPreview"
    >
      <section
        class="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-preview-title"
      >
        <header class="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3">
          <div>
            <h2 id="receipt-preview-title" class="text-base font-semibold text-neutral-900">{{ $t("scr.tenantDeadlines.bravorh_tracking_receipt") }}</h2>
            <p class="text-xs text-neutral-500">{{ $t("scr.tenantDeadlines.internal_document_does_not_replace_the_a") }}</p>
          </div>
          <div class="flex items-center gap-2">
            <a
              :href="receiptPreview.url"
              :download="receiptPreview.filename"
              class="rounded-md bg-primary-600 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-700"
            >
              {{ $t("scr.tenantDeadlines.download_to_attach_to_the_file") }}
            </a>
            <button
              type="button"
              class="rounded-md border border-neutral-300 px-3 py-2 text-xs font-medium text-neutral-700"
              @click="closeReceiptPreview"
            >
              {{ $t("scr.tenantDeadlines.close") }}
            </button>
          </div>
        </header>
        <iframe :src="receiptPreview.url" :title="receiptPreview.filename" class="min-h-0 flex-1" />
      </section>
    </div>
  </div>
</template>

<script setup>
import { getLocale, translate as tr } from "../../i18n/index.js";
import { onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import KpiCard from "../../components/common/KpiCard.vue";
import ComplianceEvolutionPanel from "./components/ComplianceEvolutionPanel.vue";
import TableCard from "../../components/common/TableCard.vue";
import { typeLabel } from "../../data/compliance-obligation/index.js";
import {
  deadlineStatusLabel,
  formatFrenchDate,
} from "../../data/compliance-obligation/deadlines.js";
import { useMyDeadlinesStore } from "./store/my-deadlines.store.js";

const props = defineProps({
  audience: { type: String, default: "tenant" },
});

const store = useMyDeadlinesStore();
const route = useRoute();
const allowedTabs = new Set(["declarations", "calendar", "evolution"]);
const initialTab = allowedTabs.has(String(route.query.tab))
  ? String(route.query.tab)
  : "declarations";

const activeTab = ref(initialTab);
const filingForms = reactive({});
const paymentForms = reactive({});
const paymentFormOpen = ref({});
const exportFormats = reactive({});
const exportNotices = reactive({});
const receiptPreview = ref(null);

watch(
  () => store.report,
  (report) => {
    for (const row of report?.obligations ?? []) {
      filingForms[row.id] = {
        status: row.filing.status,
        external_reference: row.filing.external_reference ?? "",
        rejection_reason: row.filing.rejection_reason ?? "",
        file: null,
      };
      if (!paymentForms[row.id]) {
        const firstAmount = row.amounts[0];
        paymentForms[row.id] = {
          amount: firstAmount?.remaining > 0 ? String(firstAmount.remaining) : "",
          currency: firstAmount?.currency ?? "",
          paid_at: dateTimeLocalNow(),
          reference: "",
          notes: "",
          proof: null,
        };
      }
      if (!exportFormats[row.id]) {
        const preferred = availableFormats(row).find((fmt) => fmt.available && fmt.id !== "csv")
          ?? availableFormats(row).find((fmt) => fmt.available);
        exportFormats[row.id] = preferred?.id ?? "csv";
      }
    }
  },
  { immediate: true },
);

const typeTabs = [
  { id: "all", label: "Toutes" },
  { id: "fiscal", label: "Fiscales" },
  { id: "social", label: "Sociales" },
];

function statusClass(status) {
  return {
    overdue: "bg-red-50 text-red-800",
    grace: "bg-orange-50 text-orange-800",
    due_soon: "bg-amber-50 text-amber-800",
    upcoming: "bg-emerald-50 text-emerald-800",
    paid: "bg-emerald-50 text-emerald-800",
    partial: "bg-amber-50 text-amber-800",
  }[status] ?? "bg-neutral-100 text-neutral-600";
}

function formatAmount(amount, currency) {
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(amount)} ${currency}`;
  }
}

function formatDateTime(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat(getLocale() === "en" ? "en-GB" : "fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function dateTimeLocalNow() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function availableFormats(row) {
  const formats = row.export_formats ?? [];
  if (formats.length) return formats;
  return [
    { id: "csv", label: "CSV nominatif", available: true },
    { id: "xml", label: "XML workfile (audit)", available: true },
  ];
}

function selectedFormatAvailable(row) {
  const selected = exportFormats[row.id] ?? "csv";
  return availableFormats(row).some((fmt) => fmt.id === selected && fmt.available);
}

function supportsPreetabli(row) {
  return availableFormats(row).some((fmt) => fmt.id === "ma_bds" && fmt.available);
}

async function onPreetabliSelected(row, event) {
  const file = event.target.files?.[0];
  event.target.value = "";
  if (!file) return;
  const result = await store.uploadPreetabli(row, file);
  if (result?.preetabli) {
    exportFormats[row.id] = "ma_bds";
    exportNotices[row.id] = tr("scr.tenantDeadlines.preetabli_ok", { count: result.preetabli.insured_count });
  }
}

async function downloadExport(row) {
  const format = exportFormats[row.id] ?? "csv";
  const result = await store.downloadOfficialExport(row, format);
  if (!result) return;
  const bits = [];
  if (result.notice) bits.push(result.notice);
  if (result.warningsCount > 0) bits.push(tr("scr.tenantDeadlines.server_warnings", { count: result.warningsCount }));
  exportNotices[row.id] = bits.join(" ");
}

function paymentStatusLabel(status) {
  return {
    paid: tr("scr.tenantDeadlines.pay_paid"),
    partial: tr("scr.tenantDeadlines.pay_partial"),
    unpaid: tr("scr.tenantDeadlines.pay_unpaid"),
  }[status] ?? tr("scr.tenantDeadlines.pay_unpaid");
}

function filingStatuses(current) {
  const available = {
    draft: ["draft", "generated", "submitted"],
    generated: ["generated", "submitted", "draft"],
    submitted: ["submitted", "accepted", "rejected"],
    accepted: ["accepted"],
    rejected: ["rejected", "generated", "submitted"],
  }[current] ?? ["draft"];
  const labels = {
    draft: tr("scr.tenantDeadlines.filing_draft"),
    generated: tr("scr.tenantDeadlines.filing_generated"),
    submitted: tr("scr.tenantDeadlines.filing_submitted"),
    accepted: tr("scr.tenantDeadlines.filing_accepted"),
    rejected: tr("scr.tenantDeadlines.filing_rejected"),
  };
  return available.map((value) => ({ value, label: labels[value] }));
}

function historyEventLabel(event) {
  return {
    filing_status_changed: tr("scr.tenantDeadlines.ev_status"),
    payment_recorded: tr("scr.tenantDeadlines.ev_payment"),
    payment_marked_legacy: tr("scr.tenantDeadlines.ev_marked"),
    payment_unmarked_legacy: tr("scr.tenantDeadlines.ev_unmarked"),
    preetabli_imported: tr("scr.tenantDeadlines.ev_preetabli"),
  }[event] ?? event;
}

function historyEventDetails(event) {
  const details = event.details ?? {};
  if (event.event === "filing_status_changed") {
    const labels = {
      draft: tr("scr.tenantDeadlines.filing_draft"),
      generated: tr("scr.tenantDeadlines.filing_generated"),
      submitted: tr("scr.tenantDeadlines.filing_submitted"),
      accepted: tr("scr.tenantDeadlines.filing_accepted"),
      rejected: tr("scr.tenantDeadlines.filing_rejected"),
    };
    const from = labels[details.from] ?? details.from;
    const to = labels[details.to] ?? details.to;
    return [
      from || to ? `${from || "—"} → ${to || "—"}` : null,
      details.external_reference ? tr("scr.tenantDeadlines.ref", { ref: details.external_reference }) : null,
      details.rejection_reason ? `Motif : ${details.rejection_reason}` : null,
    ].filter(Boolean).join(" · ");
  }
  if (event.event === "payment_recorded") {
    return [
      details.amount != null
        ? formatAmount(details.amount, details.currency || "")
        : null,
      details.reference ? tr("scr.tenantDeadlines.ref", { ref: details.reference }) : null,
    ].filter(Boolean).join(" · ");
  }
  return "";
}

function openPaymentForm(row) {
  const amount = row.amounts[0];
  paymentForms[row.id] = {
    ...paymentForms[row.id],
    amount: amount?.remaining > 0 ? String(amount.remaining) : "",
    currency: amount?.currency ?? "",
    paid_at: dateTimeLocalNow(),
    proof: null,
  };
  paymentFormOpen.value[row.id] = true;
}

async function togglePaymentSettlement(row) {
  if (row.payment.status === "paid") {
    paymentFormOpen.value[row.id] = false;
    await store.updateDeclarationPayment(row);
    return;
  }

  // Passage à soldé : formulaire détaillé si un solde reste à saisir, sinon bascule rapide.
  const hasRemaining = (row.amounts || []).some((amount) => Number(amount.remaining) > 0);
  if (hasRemaining) {
    openPaymentForm(row);
    return;
  }
  await store.updateDeclarationPayment(row);
}

function setSubmissionFile(id, event) {
  filingForms[id].file = event.target.files?.[0] ?? null;
}

function setPaymentProof(id, event) {
  paymentForms[id].proof = event.target.files?.[0] ?? null;
}

async function saveFiling(row) {
  const form = filingForms[row.id];
  await store.updateDeclarationFiling(row, {
    status: form.status,
    externalReference: form.external_reference,
    rejectionReason: form.rejection_reason,
    file: form.file,
  });
}

async function savePayment(row) {
  const form = paymentForms[row.id];
  await store.recordDeclarationPayment(row, {
    amount: form.amount,
    currency: form.currency,
    paidAt: form.paid_at,
    reference: form.reference,
    notes: form.notes,
    proof: form.proof,
  });
  if (!store.reportError) paymentFormOpen.value[row.id] = false;
}

async function previewReceipt(row) {
  const blob = await store.fetchDeclarationReceipt(row);
  if (!blob) return;
  closeReceiptPreview();
  receiptPreview.value = {
    url: URL.createObjectURL(blob),
    filename: `recu-declaration-${row.code}-${store.reportPeriod}.pdf`,
  };
}

function closeReceiptPreview() {
  if (receiptPreview.value?.url) URL.revokeObjectURL(receiptPreview.value.url);
  receiptPreview.value = null;
}

onBeforeUnmount(closeReceiptPreview);
onMounted(() => store.init({ tenantPortal: props.audience === "tenant" }));
</script>
