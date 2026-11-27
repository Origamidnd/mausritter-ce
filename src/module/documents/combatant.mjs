// Mausritter has no initiative order: mice who pass a DEX save act before their opponents,
// the rest act after them. Passing mice score 1, opponents 0.5, failing mice 0.
const MICE = ["character", "hireling"];

export class MausritterCombatant extends foundry.documents.Combatant {
  _getInitiativeFormula() {
    if (MICE.includes(this.actor?.type)) return "1d20cs<=@stats.dex.value";
    return super._getInitiativeFormula();
  }
}
