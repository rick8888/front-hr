<template>
  <div class="w-full">
    <div v-if="!hasData" class="flex h-52 items-center justify-center rounded-xl bg-neutral-50 text-sm text-neutral-500">
      {{ $t("scr.complianceElegantLineChart.no_data_for_this_window") }}
    </div>
    <template v-else>
      <svg
        class="w-full overflow-visible"
        :viewBox="`0 0 ${width} ${height}`"
        role="img"
        :aria-label="title"
      >
        <defs>
          <linearGradient :id="gradPrimary" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="primaryColor" stop-opacity="0.14" />
            <stop offset="100%" :stop-color="primaryColor" stop-opacity="0.01" />
          </linearGradient>
          <linearGradient :id="gradSecondary" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="secondaryColor" stop-opacity="0.12" />
            <stop offset="100%" :stop-color="secondaryColor" stop-opacity="0.01" />
          </linearGradient>
        </defs>

        <!-- Grille douce -->
        <g stroke="#e5e7eb" stroke-width="1">
          <line
            v-for="(tick, i) in yTicks"
            :key="'g' + i"
            :x1="pad.l"
            :y1="yAt(tick)"
            :x2="width - pad.r"
            :y2="yAt(tick)"
            stroke-dasharray="4 6"
          />
        </g>

        <!-- Axe Y -->
        <g fill="#9ca3af" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">
          <text
            v-for="(tick, i) in yTicks"
            :key="'y' + i"
            :x="pad.l - 10"
            :y="yAt(tick) + 4"
            text-anchor="end"
          >
            {{ formatCompact(tick) }}
          </text>
        </g>

        <!-- Aires sous courbes -->
        <path :d="areaPrimary" :fill="`url(#${gradPrimary})`" />
        <path :d="areaSecondary" :fill="`url(#${gradSecondary})`" />

        <!-- Courbes lissées -->
        <path
          :d="pathPrimary"
          fill="none"
          :stroke="primaryColor"
          stroke-width="1.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          :d="pathSecondary"
          fill="none"
          :stroke="secondaryColor"
          stroke-width="1.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <!-- Points -->
        <g v-for="(pt, i) in points" :key="'p' + i">
          <circle
            :cx="pt.x"
            :cy="pt.y1"
            r="2.75"
            :fill="primaryColor"
            stroke="#fff"
            stroke-width="1.25"
          >
            <title>{{ `${pt.label} · ${primaryLabel}: ${formatCompact(pt.v1)}` }}</title>
          </circle>
          <circle
            :cx="pt.x"
            :cy="pt.y2"
            r="2.75"
            :fill="secondaryColor"
            stroke="#fff"
            stroke-width="1.25"
          >
            <title>{{ `${pt.label} · ${secondaryLabel}: ${formatCompact(pt.v2)}` }}</title>
          </circle>
        </g>

        <!-- Libellés X (espacés) -->
        <g fill="#6b7280" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">
          <text
            v-for="(pt, i) in labelPoints"
            :key="'x' + i"
            :x="pt.x"
            :y="height - 14"
            text-anchor="middle"
          >
            {{ pt.label }}
          </text>
        </g>
      </svg>

      <div class="mt-1 flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-neutral-600">
        <span class="inline-flex items-center gap-2">
          <span class="h-px w-5" :style="{ backgroundColor: primaryColor }" />
          {{ primaryLabel }}
        </span>
        <span class="inline-flex items-center gap-2">
          <span class="h-px w-5" :style="{ backgroundColor: secondaryColor }" />
          {{ secondaryLabel }}
        </span>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  title: { type: String, default: "Évolution" },
  labels: { type: Array, required: true },
  primary: { type: Array, required: true },
  secondary: { type: Array, required: true },
  primaryLabel: { type: String, default: "Série A" },
  secondaryLabel: { type: String, default: "Série B" },
  primaryColor: { type: String, default: "#0284c7" },
  secondaryColor: { type: String, default: "#059669" },
});

const uid = Math.random().toString(36).slice(2, 9);
const gradPrimary = `ce-grad-a-${uid}`;
const gradSecondary = `ce-grad-b-${uid}`;

const width = 720;
const height = 280;
const pad = { l: 52, r: 20, t: 18, b: 42 };
const innerW = width - pad.l - pad.r;
const innerH = height - pad.t - pad.b;

const series = computed(() =>
  props.labels.map((label, i) => ({
    label,
    v1: Number(props.primary[i]) || 0,
    v2: Number(props.secondary[i]) || 0,
  })),
);

const hasData = computed(() => series.value.some((s) => s.v1 > 0 || s.v2 > 0));

const vmax = computed(() => {
  const max = Math.max(0, ...series.value.flatMap((s) => [s.v1, s.v2]));
  if (max <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(max));
  return Math.ceil(max / magnitude) * magnitude;
});

const yTicks = computed(() => [0, 0.25, 0.5, 0.75, 1].map((t) => t * vmax.value));

function xAt(i) {
  const n = series.value.length;
  if (n <= 1) return pad.l + innerW / 2;
  return pad.l + (innerW * i) / (n - 1);
}

function yAt(value) {
  const t = value / vmax.value;
  return pad.t + innerH * (1 - t);
}

const points = computed(() =>
  series.value.map((s, i) => ({
    ...s,
    x: xAt(i),
    y1: yAt(s.v1),
    y2: yAt(s.v2),
  })),
);

/** Affiche tous les labels si ≤ 8, sinon 1 sur 2. */
const labelPoints = computed(() => {
  const pts = points.value;
  if (pts.length <= 8) return pts;
  return pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);
});

function smoothPath(coords) {
  if (!coords.length) return "";
  if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;

  let d = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i === 0 ? i : i - 1];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2] || p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

const pathPrimary = computed(() =>
  smoothPath(points.value.map((p) => ({ x: p.x, y: p.y1 }))),
);
const pathSecondary = computed(() =>
  smoothPath(points.value.map((p) => ({ x: p.x, y: p.y2 }))),
);

function areaFrom(pathPts, linePath) {
  if (!pathPts.length) return "";
  const first = pathPts[0];
  const last = pathPts[pathPts.length - 1];
  const baseY = pad.t + innerH;
  return `${linePath} L ${last.x} ${baseY} L ${first.x} ${baseY} Z`;
}

const areaPrimary = computed(() =>
  areaFrom(
    points.value.map((p) => ({ x: p.x, y: p.y1 })),
    pathPrimary.value,
  ),
);
const areaSecondary = computed(() =>
  areaFrom(
    points.value.map((p) => ({ x: p.x, y: p.y2 })),
    pathSecondary.value,
  ),
);

function formatCompact(v) {
  const n = Number(v) || 0;
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (Math.abs(n) >= 1e3) return `${(n / 1e3).toFixed(0)}k`;
  return `${Math.round(n)}`;
}
</script>
