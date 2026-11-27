const selectedActor = () => canvas.tokens?.controlled[0]?.actor ?? game.user.character ?? null;

/**
 * Rolls a save for the selected token's actor (or the user's character).
 * @param {"str"|"dex"|"wil"} stat
 */
export function rollSave(stat) {
  const actor = selectedActor();
  if (!actor) return ui.notifications.warn("MAUSRITTER.Chat.SelectTokens", { localize: true });
  return actor.rollSave(stat);
}

/**
 * Uses an item: attacks with a weapon, casts a spell, or shows any other item in chat.
 * @param {string} uuid
 */
export async function useItem(uuid) {
  const item = await fromUuid(uuid);
  if (!item) return ui.notifications.warn("MAUSRITTER.Chat.ItemMissing", { localize: true });
  return item.use();
}

export async function createItemMacro(data, slot) {
  const item = await fromUuid(data.uuid);
  if (!item) return;
  const command = `game.mausritter.useItem("${item.uuid}");`;
  const macro =
    game.macros.find((m) => m.command === command && m.isOwner) ??
    (await Macro.implementation.create({
      name: item.name,
      type: "script",
      img: item.img,
      command,
    }));
  await game.user.assignHotbarMacro(macro, slot);
}
