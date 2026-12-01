import { SAVE_FORMULAS, splitDamage } from "../rules.mjs";
import { arrange, layoutFor } from "../inventory.mjs";
import { postCard } from "../chat.mjs";
import { choose, t } from "../dialogs.mjs";
import { contentLanguage, itemData, loadData } from "../content.mjs";

const statName = (stat) => t(`MAUSRITTER.Stat.${stat}.long`);

export class MausritterActor extends foundry.documents.Actor {
  get armor() {
    return this.system.armor ?? 0;
  }

  get inventoryLayout() {
    const { grit, size } = this.system;
    return layoutFor(this.type, { grit, width: size?.width, height: size?.height });
  }

  arrangeInventory() {
    const items = this.items.contents
      .sort((a, b) => a.sort - b.sort)
      .map((item) => item.inventoryEntry);
    return arrange(this.inventoryLayout, items);
  }

  async rollSave(stat, { mode } = {}) {
    const title = t("MAUSRITTER.Roll.SaveOf", { stat: statName(stat) });
    mode ??= await choose(title, ["disadvantage", "normal", "advantage"], {
      label: (key) => t(`MAUSRITTER.Roll.Mode.${key}`),
      initial: "normal",
    });
    if (!mode) return null;

    const target = this.system.stats[stat].value;
    const roll = await new Roll(SAVE_FORMULAS[mode]).evaluate();
    const success = roll.total <= target;
    await postCard({
      actor: this,
      title,
      subtitle: mode === "normal" ? "" : t(`MAUSRITTER.Roll.Mode.${mode}`),
      rolls: [roll],
      lines: [
        { text: t("MAUSRITTER.Roll.Target", { target }) },
        success
          ? { text: t("MAUSRITTER.Roll.Success"), cls: "success" }
          : { text: t("MAUSRITTER.Roll.Failure"), cls: "failure" },
      ],
    });
    return { roll, success };
  }

  // A failed save after harm leaves the creature with a condition, e.g. Injured or Drained.
  async saveOrGain(stat, condition) {
    const save = await this.rollSave(stat, { mode: "normal" });
    if (!save.success) await this.addCondition(condition);
  }

  async applyDamage(amount) {
    if (!this.system.hp) return;
    const armor = this.armor;
    const result = splitDamage(amount, {
      hp: this.system.hp.value,
      str: this.system.stats.str.value,
      armor,
    });
    await this.update({ "system.hp.value": result.hp, "system.stats.str.value": result.str });

    const lines = [{ text: t("MAUSRITTER.Damage.Taken", { amount: result.dealt }) }];
    if (armor && amount) lines.push({ text: t("MAUSRITTER.Damage.Armor", { armor }) });
    if (result.strDamage)
      lines.push({ text: t("MAUSRITTER.Damage.Str", { amount: result.strDamage }) });
    if (result.strDamage && result.str === 0)
      lines.push({ text: t("MAUSRITTER.Damage.Dead"), cls: "failure" });
    await postCard({
      actor: this,
      title: this.name,
      subtitle: t("MAUSRITTER.Damage.Title"),
      lines,
    });

    if (result.strDamage && result.str > 0) await this.saveOrGain("str", "injured");
  }

  async damageStat(stat, amount) {
    const value = Math.clamp(this.system.stats[stat].value - amount, 0, Infinity);
    await this.update({ [`system.stats.${stat}.value`]: value });
  }

  async addCondition(key) {
    const conditions = await loadData("conditions");
    const entry = conditions.find((condition) => condition.key === key);
    await this.createEmbeddedDocuments("Item", [itemData(entry, contentLanguage(game.i18n.lang))]);
  }

  async rest(kind) {
    kind ??= await choose(t("MAUSRITTER.Rest.Title"), ["short", "long", "full"], {
      label: (key) => t(`MAUSRITTER.Rest.${key}`),
      initial: "short",
    });
    if (!kind) return;
    const { hp, stats } = this.system;
    const rolls = [];
    const lines = [];
    const update = {};

    if (kind === "short") {
      const roll = await new Roll("1d6 + 1").evaluate();
      rolls.push(roll);
      update["system.hp.value"] = Math.clamp(hp.value + roll.total, 0, hp.max);
    } else if (kind === "long") {
      if (hp.value < hp.max) {
        update["system.hp.value"] = hp.max;
      } else {
        const hurt = Object.keys(stats).filter((key) => stats[key].value < stats[key].max);
        const stat =
          hurt.length > 1
            ? await choose(t("MAUSRITTER.Rest.Restore"), hurt, { label: statName })
            : hurt[0];
        if (stat) {
          const roll = await new Roll("1d6").evaluate();
          rolls.push(roll);
          update[`system.stats.${stat}.value`] = Math.clamp(
            stats[stat].value + roll.total,
            0,
            stats[stat].max,
          );
          lines.push({ text: statName(stat) });
        }
      }
    } else {
      update["system.hp.value"] = hp.max;
      for (const key of Object.keys(stats)) update[`system.stats.${key}.value`] = stats[key].max;
    }

    await this.update(update);
    await postCard({
      actor: this,
      title: this.name,
      subtitle: t(`MAUSRITTER.Rest.${kind}`),
      rolls,
      lines,
    });
  }
}
