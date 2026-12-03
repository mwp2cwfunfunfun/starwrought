/**
 * One question: which Constellation is Initiative rolled with? (0.41.0; ruling 430.) Mike,
 * 2026-12-03: "I want make sure when someone is using that exploration activity, it gives them an
 * option to roll initiative with Endure", and, by question, "Ask at the roll".
 *
 * A member's Exploration Activity may OFFER a Constellation for Initiative (`[INIT OPTION Endure]`
 * on Hustle's row); their usual one, Awareness, is always the other choice. So the roll asks: one
 * button for each, with the total it would open on, the higher first (a tie puts the Activity's
 * first). Returns the slug, or null when the window is dismissed, and then nothing is rolled.
 *
 * Modelled on `pickCost` (./cost-picker.mjs): one choice asks nothing.
 */

import { orderedOptions } from "../rules/activity.mjs";

const signed = n => `${n >= 0 ? "+" : "−"}${Math.abs(n)}`;

/**
 * @param {Actor} actor       Who is rolling.
 * @param {Array<{slug: string, name: string, total: number, offered?: boolean}>} options
 *   `SwCombatant#initiativeChoices()`: the usual Constellation and what the Activity offers.
 * @returns {Promise<string|null>}  The slug chosen, or null.
 */
export async function pickInitiative(actor, options = []) {
  const list = orderedOptions(options).filter(o => o?.slug);
  if (!list.length) return null;
  if (list.length === 1) return list[0].slug;
  const esc = foundry.utils.escapeHTML;
  const buttons = list.map((option, index) => ({
    action: `init-${index}`,
    label: game.i18n.format("STARWROUGHT.Initiative.pickButton", { constellation: option.name, total: signed(Number(option.total) || 0) }),
    default: index === 0,
    callback: () => option.slug
  }));
  const offered = list.filter(o => o.offered).map(o => o.name);
  const picked = await foundry.applications.api.DialogV2.wait({
    window: { title: game.i18n.format("STARWROUGHT.Initiative.pickTitle", { name: actor?.name ?? "" }), icon: "fa-solid fa-dice-d20" },
    classes: ["starwrought", "sw-initiative-picker"],
    content: `<p>${esc(game.i18n.format("STARWROUGHT.Initiative.pickText", { name: actor?.name ?? "" }))}</p>${
      offered.length ? `<p class="sw-note">${esc(game.i18n.format("STARWROUGHT.Initiative.pickNote", { constellation: offered.join(", ") }))}</p>` : ""}`,
    buttons,
    rejectClose: false
  });
  return list.some(o => o.slug === picked) ? picked : null;
}
