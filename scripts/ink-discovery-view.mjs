// What Cultivator Discovery says and shows beside the choices: the question of each Sutra, and "You, so far". No Foundry globals.
const int = value => Math.trunc(Number(value) || 0);
const stars = value => "✦".repeat(Math.max(0, int(value)));

/** The question a step asks. `p` gives the page in the rulebook being played. */
export function stepCopy(step, {first = false, c = {}} = {}) {
  const at = (now, then) => first ? `(2.1 p.${then})` : `(2.2 p.${now})`;
  return {
    start: ["Where does she begin?", `Agree on this with your Intercessor. Most Cultivators begin at Sidhi 0. A higher start gives XP to spend in the Sutras that follow: a Core Star costs 5 × its new rating, a Cultivation Star 3 ×, an Asset 4 ×, and a License 10 XP ${at("198", "100")}.`],
    class: ["What were you born into?", `You are Proletariat. If you wish, choose or roll 3d6 to be someone else. The other Sutras depend on it ${at("56", "42")}.`],
    cores: ["What are you made of?", `${c.className} gives ${c.corePool}. Put each value on one Core ${at(c.classPage, c.classPage)}.`],
    cultivations: ["What have you practised?", `Share out the Stars your Class gives ${at(c.classPage, c.classPage)}. The Cultivation of your ${first ? "Sect" : "Job"} comes later, with the ${first ? "Sect" : "Job"} itself.`],
    assets: ["What is yours, and who?", `${c.className} has ${c.assetBudget?.stars ?? ""} to spend; an Asset costs its Stars ${at("95–102", "211–218")}.${c.classGrants ? ` The Class also brings ${c.classGrants}, for free.` : ""}`],
    supply: ["What do you carry?", `Buy Gear with your starting Macca. Not enough? A Patron or a Debt can help ${at("56", "42")}.`],
    identity: ["Who are you?", `Find your Name, Culture and Alignment. Then write at least three Attachments, short and sharp: one Held, one Firm, one Heart ${at("56", "42")}.`],
    sect: first ? ["Who taught you?", `Choose a Sect and ingest its Barang. You begin with its Cultivation at ✦✦ and two Licenses you qualify for ${at("", "42")}.`]
      : ["What do you sell your days for?", `Choose or roll a Basic Job and get its Yantra. From the Petit Bourgeoisie up, also take an Advanced Job, with ✦ in its Cultivation and its first License ${at("56", "")}.`],
    sidhi: ["What burns above your brow?", `Choose the colour of her Sidhi. Then imagine her Ajna: a halo, a third eye, horns, a moondisc ${at("56", "42")}.`],
    review: ["Is this you?", "Read it over. Your GM reviews the Discovery from its chat card and creates the character."]
  }[step];
}

/** Where a step sits: its number on the rail, its name, and the line under the title. */
export function stepPlace(label) {
  const [, number, name] = /^(?:(\d+) · )?(.*)$/.exec(label), n = number === undefined ? null : int(number);
  return {number: n === null ? "✓" : String(n), name, line: n === null ? name : n === 0 ? `Before the Sutras · ${name}` : `Sutra ${n} of 8 · ${name}`};
}

/** "You, so far": what every choice has added up to. `none` marks what is still open, `step` where to settle it. */
export function soFar(draft, {first, cores, skills, CORES, CULTIVATIONS, sectStars, money, carry, assets, className}) {
  const named = Object.keys(skills).filter(key => int(skills[key]) > 0).sort((a, b) => skills[b] - skills[a] || CULTIVATIONS[a].label.localeCompare(CULTIVATIONS[b].label));
  const line = (label, value, step) => ({label, value: value || "not yet", none: !value, step});
  return {name: draft.name || "Unnamed", unnamed: !draft.name,
    cores: Object.entries(CORES).map(([key, core]) => ({label: core.label, value: int(cores[key]) || "–", step: "cores"})),
    skills: named.slice(0, 7).map(key => ({label: CULTIVATIONS[key].label, value: stars(skills[key])})), more: Math.max(0, named.length - 7),
    lines: [line("Class", [className, draft.subtype].filter(Boolean).join(", "), "class"), line("Assets", assets.join(", "), "assets"),
      line("Macca", draft.maccaD6 ? `${int(money.left).toLocaleString("en-US")}♄ left` : "", "supply"), line("Carried", `${carry.kg} of ${carry.limit} kg`, "supply"),
      line("Culture", draft.culture, "identity"), line("Alignment", draft.alignment, "identity"), line("Attachments", String(draft.attachments.filter(row => row.text.trim()).length || ""), "identity"),
      ...(first ? [] : [line("Basic Job", draft.basicJob, "sect")]), ...(first || draft.sect ? [line(first ? "Sect" : "Advanced Job", draft.sect ? `${draft.sect}, ${draft.cultivation} ${stars(sectStars)}` : "", "sect")] : []),
      ...(first || draft.licenses.length ? [line("Licenses", draft.licenses.map(row => row.name).join(", "), "sect")] : []), line("Sidhi", draft.sidhiColor, "sidhi")]};
}

/** Board tiles as the book prints them: A–C across, 1–3 down. Licenses without a Board keep their order. */
export const inBoardOrder = rows => rows.every(row => /^[A-C][1-3]$/.test(row.pos ?? "")) ? [...rows].sort((a, b) => a.pos[1] - b.pos[1] || a.pos.charCodeAt(0) - b.pos.charCodeAt(0)) : rows;
