import js from "@eslint/js";
import globals from "globals";

const foundry = Object.fromEntries(
  [
    "foundry",
    "game",
    "CONFIG",
    "CONST",
    "Hooks",
    "ui",
    "canvas",
    "Roll",
    "ChatMessage",
    "Actor",
    "Item",
    "Actors",
    "Items",
    "Macro",
    "TextEditor",
    "Handlebars",
    "fromUuid",
  ].map((name) => [name, "readonly"]),
);

export default [
  { ignores: ["dist/", "node_modules/", "reference/"] },
  js.configs.recommended,
  {
    files: ["src/**/*.mjs"],
    languageOptions: { globals: { ...globals.browser, ...foundry } },
  },
  {
    files: ["scripts/**/*.mjs", "test/**/*.mjs", "*.config.mjs"],
    languageOptions: { globals: globals.node },
  },
];
