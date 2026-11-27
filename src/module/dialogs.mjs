const { DialogV2 } = foundry.applications.api;

export const t = (key, data) => (data ? game.i18n.format(key, data) : game.i18n.localize(key));

// Asks the player to pick one of the keys; resolves to the chosen key, or null if closed.
export function choose(title, keys, { label = String, initial } = {}) {
  return DialogV2.wait({
    window: { title },
    buttons: keys.map((key) => ({
      action: String(key),
      label: label(key),
      default: String(key) === String(initial),
    })),
    rejectClose: false,
  });
}
