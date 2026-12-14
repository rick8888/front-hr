/**
 * Briques d'affichage de la fiche salarié (cartes, champs, indicateurs…),
 * extraites de pages/EmployeeView.vue. Composants en fonctions de rendu.
 */
import { h } from "vue";
import { translate as t } from "../../../i18n/index.js";

export const Card = {
  props: { title: String },
  setup(props, { slots }) {
    return () =>
      h(
        "section",
        { class: "rounded-xl border border-neutral-200 bg-white p-6" },
        [
          h(
            "header",
            { class: "flex items-center justify-between mb-4" },
            [
              h(
                "h3",
                { class: "text-base font-semibold text-neutral-900" },
                props.title
              ),
              slots["header-right"]?.(),
            ]
          ),
          h("div", slots.default?.()),
        ]
      );
  },
};

export const KpiCard = {
  props: {
    label: String,
    value: [String, Number],
    sub: String,
    loading: { type: Boolean, default: false },
    iconBg: { type: String, default: "bg-secondary-50" },
    iconColor: { type: String, default: "text-secondary-500" },
  },
  setup(props, { slots }) {
    return () =>
      h(
        "div",
        { class: "rounded-xl border border-neutral-200 bg-white p-5" },
        [
          h("div", { class: "flex items-start justify-between" }, [
            h("div", { class: "min-w-0" }, [
              h(
                "div",
                { class: "text-sm font-medium text-neutral-600" },
                props.label
              ),
              props.loading
                ? h("div", {
                    class: "mt-2 h-8 w-20 animate-pulse rounded-md bg-neutral-200",
                    "aria-busy": "true",
                    "aria-label": t("common.loading"),
                  })
                : h(
                    "div",
                    { class: "text-3xl font-bold text-neutral-900 mt-1" },
                    props.value
                  ),
              h(
                "div",
                {
                  class: `text-xs text-neutral-500 mt-1 ${
                    props.loading ? "opacity-40" : ""
                  }`,
                },
                props.sub
              ),
            ]),
            h(
              "div",
              {
                class: `w-10 h-10 rounded-lg flex items-center justify-center ${props.iconBg} ${props.iconColor} [&_svg]:w-5 [&_svg]:h-5 ${
                  props.loading ? "opacity-50" : ""
                }`,
              },
              slots.default?.()
            ),
          ]),
        ]
      );
  },
};

export const SubTitle = {
  setup(_, { slots }) {
    return () =>
      h(
        "h4",
        { class: "text-sm font-medium text-neutral-500" },
        slots.default?.()
      );
  },
};

export const Divider = {
  setup() {
    return () =>
      h("hr", { class: "my-6 border-neutral-100" });
  },
};

export const Field = {
  props: {
    label: String,
    value: [String, Number, null],
    icon: String,
    isLink: Boolean,
  },
  setup(props, { slots }) {
    const icons = {
      mail: "M3 8l9 6 9-6m-18 0v8a2 2 0 002 2h14a2 2 0 002-2V8M3 8l2-2h14l2 2",
      phone:
        "M3 5a2 2 0 012-2h3.28a1 1 0 01.95.68l1.5 4.5a1 1 0 01-.5 1.21l-2.26 1.13a11.04 11.04 0 005.52 5.52l1.13-2.26a1 1 0 011.21-.5l4.5 1.5a1 1 0 01.68.95V19a2 2 0 01-2 2h-1C9.72 21 3 14.28 3 6V5z",
      pin: "M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0zM15 11a3 3 0 11-6 0 3 3 0 016 0z",
    };
    return () => {
      const displayValue =
        props.value !== "" && props.value != null ? String(props.value) : t("common.notApplicable");
      const valueNode = slots.value
        ? slots.value()
        : props.isLink && props.value
          ? h(
              "a",
              {
                href: `mailto:${props.value}`,
                class: "text-secondary-600 hover:underline",
              },
              displayValue
            )
          : h(
              "span",
              { class: props.value ? "text-neutral-900" : "text-neutral-400" },
              displayValue
            );

      const labelChildren = [
        h("div", { class: "text-xs text-neutral-500 mb-1" }, props.label),
        h(
          "div",
          { class: "text-sm font-medium inline-flex items-center gap-1.5" },
          [
            props.icon
              ? h(
                  "svg",
                  {
                    class: "w-4 h-4 text-neutral-400",
                    fill: "none",
                    stroke: "currentColor",
                    viewBox: "0 0 24 24",
                  },
                  [
                    h("path", {
                      "stroke-linecap": "round",
                      "stroke-linejoin": "round",
                      "stroke-width": "2",
                      d: icons[props.icon],
                    }),
                  ]
                )
              : null,
            valueNode,
          ]
        ),
      ];
      return h("div", {}, labelChildren);
    };
  },
};

export const InfoLine = {
  props: { icon: String },
  setup(props, { slots }) {
    const icons = {
      status: "M9 12l2 2 4-4m-6 9A9 9 0 1121 12 9 9 0 013 12z",
      briefcase:
        "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
      users:
        "M17 20h5v-2a4 4 0 00-4-4h-1M9 20H4v-2a4 4 0 014-4h1m4 0a4 4 0 100-8 4 4 0 000 8z",
      user: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
      calendar:
        "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
      clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
    };
    return () =>
      h("div", { class: "flex items-start gap-2" }, [
        h(
          "svg",
          {
            class: "w-4 h-4 text-neutral-400 mt-0.5 flex-shrink-0",
            fill: "none",
            stroke: "currentColor",
            viewBox: "0 0 24 24",
          },
          [
            h("path", {
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
              "stroke-width": "2",
              d: icons[props.icon],
            }),
          ]
        ),
        h("span", { class: "text-neutral-500" }, slots.label?.()),
        h("span", { class: "ml-1" }, slots.value?.()),
      ]);
  },
};

export const EmptyState = {
  props: { message: String },
  setup(props, { slots }) {
    return () =>
      h(
        "div",
        {
          class:
            "py-10 flex flex-col items-center justify-center text-neutral-400 gap-2",
        },
        [
          h(
            "div",
            {
              class:
                "w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center [&_svg]:w-5 [&_svg]:h-5",
            },
            slots.default?.()
          ),
          h("p", { class: "text-sm" }, props.message),
        ]
      );
  },
};

export const EditPill = {
  setup() {
    return () =>
      h(
        "button",
        {
          type: "button",
          class:
            "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-secondary-500 text-white hover:bg-secondary-600",
        },
        [
          h(
            "svg",
            {
              class: "w-3.5 h-3.5",
              fill: "none",
              stroke: "currentColor",
              viewBox: "0 0 24 24",
            },
            [
              h("path", {
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                "stroke-width": "2",
                d: "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z",
              }),
            ]
          ),
          t("admin.employees.view.edit"),
        ]
      );
  },
};
