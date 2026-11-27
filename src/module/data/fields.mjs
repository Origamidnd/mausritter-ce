import { STATS } from "../rules.mjs";

const { NumberField, SchemaField, StringField } = foundry.data.fields;

export const integer = (initial = 0, options = {}) =>
  new NumberField({ required: true, nullable: false, integer: true, min: 0, initial, ...options });

export const resource = (value = 0, max = value) =>
  new SchemaField({ value: integer(value), max: integer(max) });

export const stats = () =>
  new SchemaField(Object.fromEntries(STATS.map((key) => [key, resource()])));

export const text = () => new StringField({ required: true, blank: true, initial: "" });
