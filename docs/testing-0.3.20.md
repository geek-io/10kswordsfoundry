# 0.3.20 testing and validation

Scope: Perversions (Rules 2.2 pp.199, 203, 206, 209).

## Tests

`node --test`: **415 pass / 0 fail** (`perversion22.test.mjs` new: the 36 compendium entries as the 2.2 d66 table, d66 codes, the count per Stage, a held result rolled again, and Gain a Perversion against stand-ins). Templates precompile with Handlebars. Packs rebuilt (`options-21`).

## Checklist for Foundry

1. Compendium **2.2 Cultivator Discovery** → Perversions (d66): an entry shows source "Rules 2.2, p.209".
2. A Sidhi 1 character with no Perversion: Identity → **Perversions** says "0 Perversion(s) at Sidhi 1 … 1 still to gain."
3. **Gain a Perversion…** → Roll: a chat card with the d66 and the text; the entry appears in the panel (and in Traits).
4. **Gain a Perversion…** → Choose one: it is added; it is no longer offered in the list next time.
5. **Self-Negation** at the threshold: after the Stage card, the Perversion dialog opens; closing it leaves the panel showing one owed.
