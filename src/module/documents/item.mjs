import { ATTACK_DICE, fillSpellTokens, marksUsage, spellOutcome } from "../rules.mjs";
import { postCard } from "../chat.mjs";
import { choose, t } from "../dialogs.mjs";
import { place, WIELDABLE } from "../inventory.mjs";

export class MausritterItem extends foundry.documents.Item {
  get inventoryEntry() {
    return {
      id: this.id,
      size: this.system.size,
      position: this.system.position,
      condition: this.type === "condition",
      wieldable: WIELDABLE.includes(this.type),
    };
  }

  // Items created together are placed one after another, so they do not all land in one cell.
  static async _preCreateOperation(documents, operation, user) {
    if ((await super._preCreateOperation(documents, operation, user)) === false) return false;
    const actor = operation.parent;
    if (!(actor instanceof foundry.documents.Actor)) return;
    const layout = actor.inventoryLayout;
    const { placed } = actor.arrangeInventory();
    for (const item of documents) {
      const block = place(layout, placed, item.inventoryEntry);
      if (!block) continue;
      placed.push(block);
      const { area, x, y, rotated } = block;
      item.updateSource({ "system.position": { area, x, y, rotated } });
    }
  }

  use(options) {
    if (this.type === "weapon") return this.attack(options);
    if (this.type === "spell") return this.cast(options);
    return this.show();
  }

  async show() {
    const lines = [];
    if (this.type === "condition" && this.system.clear) {
      lines.push({ text: t("MAUSRITTER.Chat.Clear", { clear: this.system.clear }) });
    }
    await postCard({
      actor: this.actor,
      item: this,
      title: this.name,
      lines,
      description: await this.#enrich(this.system.description),
    });
  }

  async attack({ mode } = {}) {
    mode ??= await choose(
      t("MAUSRITTER.Roll.AttackWith", { item: this.name }),
      ["impaired", "normal", "enhanced"],
      { label: (key) => t(`MAUSRITTER.Roll.Attack.${key}`), initial: "normal" },
    );
    if (!mode) return null;

    const die = ATTACK_DICE[mode] ?? this.system.die;
    const roll = await new Roll(die).evaluate();
    await postCard({
      actor: this.actor,
      item: this,
      title: this.name,
      subtitle: `${t(`MAUSRITTER.Roll.Attack.${mode}`)} (${die})`,
      rolls: [roll],
      buttons: [
        {
          action: "applyDamage",
          label: t("MAUSRITTER.Chat.ApplyDamage", { amount: roll.total }),
          data: { amount: roll.total },
        },
      ],
    });
    return roll;
  }

  async cast({ power } = {}) {
    const { usage } = this.system;
    const remaining = usage.max - usage.value;
    if (remaining <= 0)
      return ui.notifications.warn(t("MAUSRITTER.Spell.Depleted", { item: this.name }));

    power ??= await choose(
      t("MAUSRITTER.Spell.Power", { item: this.name }),
      Array.from({ length: remaining }, (_, i) => i + 1),
      { initial: 1 },
    );
    if (!power) return null;

    const roll = await new Roll(`${power}d6`).evaluate();
    const outcome = spellOutcome(roll.dice[0].values);
    const caster = this.actor?.system.stats ? this.actor : null;
    const miscast = outcome.miscasts && caster;
    const rolls = [roll];
    const lines = [
      { text: t("MAUSRITTER.Spell.Result", { dice: outcome.dice, sum: outcome.sum }) },
      { text: t("MAUSRITTER.Spell.UsageMarked", { count: outcome.usage }) },
    ];
    const updates = [this.markUsage(outcome.usage)];
    if (miscast) {
      const damage = await new Roll(`${outcome.miscasts}d6`).evaluate();
      rolls.push(damage);
      updates.push(caster.damageStat("wil", damage.total));
      lines.push({ text: t("MAUSRITTER.Spell.Miscast", { amount: damage.total }), cls: "failure" });
    }
    const [description] = await Promise.all([
      this.#enrich(fillSpellTokens(this.system.description, outcome)),
      ...updates,
    ]);

    await postCard({
      actor: this.actor,
      item: this,
      title: this.name,
      subtitle: t("MAUSRITTER.Spell.Cast", { power }),
      rolls,
      lines,
      description,
    });
    if (miscast) await caster.saveOrGain("wil", "drained");
    return outcome;
  }

  async markUsage(delta = 1) {
    const { value, max } = this.system.usage;
    await this.update({ "system.usage.value": Math.clamp(value + delta, 0, max) });
  }

  async rollUsage() {
    const roll = await new Roll("1d6").evaluate();
    const marked = marksUsage(roll.total);
    await Promise.all([
      marked && this.markUsage(1),
      postCard({
        actor: this.actor,
        item: this,
        title: this.name,
        subtitle: t("MAUSRITTER.Usage.Check"),
        rolls: [roll],
        lines: [{ text: t(marked ? "MAUSRITTER.Usage.Marked" : "MAUSRITTER.Usage.Kept") }],
      }),
    ]);
  }

  async #enrich(html) {
    if (!html) return "";
    return foundry.applications.ux.TextEditor.implementation.enrichHTML(html, {
      relativeTo: this,
      rollData: this.actor?.getRollData(),
    });
  }
}
