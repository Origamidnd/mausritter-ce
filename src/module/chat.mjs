export const CARD_TEMPLATE = "systems/mausritter-ce/templates/chat/card.hbs";

export const controlledActors = () =>
  canvas.tokens?.controlled.map((token) => token.actor).filter(Boolean) ?? [];

export async function postCard({
  actor,
  item,
  title,
  subtitle,
  rolls = [],
  lines = [],
  buttons = [],
  description,
}) {
  const content = await foundry.applications.handlebars.renderTemplate(CARD_TEMPLATE, {
    img: item?.img ?? actor?.img,
    title,
    subtitle,
    rolls: await Promise.all(rolls.map((roll) => roll.render())),
    lines,
    buttons,
    description,
  });
  const data = { speaker: ChatMessage.implementation.getSpeaker({ actor }), content, rolls };
  ChatMessage.implementation.applyMode(data, game.settings.get("core", "messageMode"));
  return ChatMessage.implementation.create(data);
}

const ACTIONS = {
  async applyDamage(button) {
    const amount = Number(button.dataset.amount);
    const actors = controlledActors();
    if (!actors.length)
      return ui.notifications.warn("MAUSRITTER.Chat.SelectTokens", { localize: true });
    // One after another, so each target's damage and save cards stay together in the log.
    for (const actor of actors) await actor.applyDamage(amount);
  },
};

export function activateCardButtons(message, html) {
  for (const button of html.querySelectorAll("[data-mr-action]")) {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      ACTIONS[button.dataset.mrAction]?.(button);
    });
  }
}
