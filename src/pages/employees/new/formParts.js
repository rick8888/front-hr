import { h } from "vue";

/** Clé d'injection de l'état du formulaire de création d'employé. */
export const NEW_EMPLOYEE_FORM = Symbol("new-employee-form");


export const FieldLabel = {
  props: { required: { type: Boolean, default: false } },
  setup(props, { slots }) {
    return () =>
      h(
        "label",
        { class: "block text-sm font-medium text-neutral-700 mb-1.5" },
        [
          slots.default?.(),
          props.required
            ? h("span", { class: "text-error-600 ml-0.5" }, "*")
            : null,
        ]
      );
  },
};

export const ReviewSection = {
  props: {
    title: String,
    icon: { type: String, default: "user" },
  },
  setup(props, { slots }) {
    const iconPaths = {
      user: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
      briefcase:
        "M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z",
      lock: "M12 11c1.657 0 3-1.343 3-3V6a3 3 0 10-6 0v2c0 1.657 1.343 3 3 3zm-7 8a2 2 0 002 2h10a2 2 0 002-2v-5a2 2 0 00-2-2H7a2 2 0 00-2 2v5z",
      calendar:
        "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
      clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
    };
    return () =>
      h(
        "section",
        {
          class:
            "rounded-xl border border-neutral-200 bg-white overflow-hidden",
        },
        [
          h(
            "header",
            {
              class:
                "flex items-center gap-2 px-5 py-3 border-b border-neutral-100 text-sm font-semibold text-neutral-700",
            },
            [
              h(
                "svg",
                {
                  class: "w-5 h-5 text-neutral-500",
                  fill: "none",
                  stroke: "currentColor",
                  viewBox: "0 0 24 24",
                },
                [
                  h("path", {
                    "stroke-linecap": "round",
                    "stroke-linejoin": "round",
                    "stroke-width": "2",
                    d: iconPaths[props.icon] || iconPaths.user,
                  }),
                ]
              ),
              props.title,
            ]
          ),
          h(
            "div",
            { class: "divide-y divide-neutral-100" },
            slots.default?.()
          ),
        ]
      );
  },
};

export const ReviewRow = {
  props: { label: String, value: [String, Number] },
  setup(props) {
    return () =>
      h(
        "div",
        { class: "flex items-center justify-between px-5 py-2.5 text-sm" },
        [
          h("span", { class: "text-neutral-600" }, props.label),
          h(
            "span",
            { class: "text-neutral-900 text-right" },
            props.value !== "" && props.value != null ? String(props.value) : "-"
          ),
        ]
      );
  },
};
