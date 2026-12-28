# "Let go" mode for the Week 10 field bench: findings and prototype

Date: 27-12-2026 · Status: prototype only, **not committed and not linked from any page**.

**Verdict: build a limited version.** Add it as an optional **"Let go (Extension)"** switch on the Week 10 bench with **two balls only**. Present it as a check on Newton's third and second laws, not as new Week 10 content. Do not add a general three-charge "release" sandbox.

---

## 1. What the bench does now (g11/phy-t1-w10/index.html)

| Item | What the code does |
|---|---|
| Source charges (Q₁–Q₃, 1–8 nC) | Fixed on the ruler. They never move and **no force is drawn on them**. |
| Field | `bE()` adds E = kQ/r² for each charge (k = 9.0 × 10⁹). It draws E₁, E₂, E₃ and E net at P. Field lines are traced from `Ef()`. |
| Force | **Only on the probe at P**: F = qE for +1 nC, −1 nC or an electron (`bDraw`, the green "F" arrow; `bRead`, the "F on … at P = qE" line). |
| Newton's third law | **Not shown.** The probe pulls or pushes the source charges just as hard, but the bench does not show this or say that they are held in place. |

**Physics gap (minor, wording only).** For a field bench, fixed source charges are the right model. CAPS and the Examination Guidelines treat the field as the force on a small test charge with the sources in place. But the page never says that the sources are **held**. So the answer to Dr Ngcezu's question is: **yes**, in reality every charge feels a force, and the bench silently ignores the forces on the source charges. Fix this on the live page with one sentence whether or not "Let go" is merged. Suggested text: *"The charges on the ruler are held in place. They also feel forces (Newton's third law), but here we only look at the force on the probe."*

**Already covered elsewhere on the site:**
- The Week 8 explorer (g11/phy-t1-w08, Coulomb's law) shows two equal and opposite force arrows, with the text "equal, opposite, on different charges".
- Week 9 asks a = F ÷ m for an electron in a field (Newton's second law link).

So the Newton's third law idea is not new to learners. What no page shows yet is **equal forces giving unequal accelerations**.

**A bug in the live page, found while testing.** In `bDraw`, at line 494 of the live file, the field-line arrow head reads `P[j + 1]` without a bounds check. It throws `TypeError: Cannot read properties of undefined (reading '0')` when a traced line has only 3 points, which happens when charges are very close. The prototype fixes it with `j + 1 < P.length &&`. The same one-line fix should go into the live Week 10 page, and probably Week 9 too, which shares the tracer. Check Week 9 before changing it.

## 2. CAPS scope (sources)

| Question | Finding | Source |
|---|---|---|
| Is the motion of released charges in CAPS Grade 11 electrostatics? | **No.** Coulomb's law: "Solve problems using Coulomb's Law to calculate the force exerted on a charge by one or more charges". Electric field: F = qE and E from point charges. The only mention of motion is the field-direction definition, "the direction that a positive test charge (+1C) would move". | CAPS FET Physical Sciences, pp. 84–85 ([PDF](https://www.education.gov.za/Portals/0/CD/National%20Curriculum%20Statements%20and%20Vocational/CAPS%20FET%20%20PHYSICAL%20SCIENCE%20WEB.pdf)) |
| Does CAPS support forces on **both** charges? | **Yes.** The guidelines column for Coulomb's law says: "Get learners to draw free body diagrams showing the forces acting on the charges." | CAPS p. 84 |
| Is it examined in Grade 12? | **No, motion is not examined.** The Grade 12 Examination Guidelines cover F = kQ₁Q₂/r² in 1D (up to 3 charges) and 2D (right-angled triangle), E = F/q and E = kQ/r² (up to 3 charges in a line). There is nothing on released or freely moving charges. | Grade 12 Examination Guidelines, p. 12 ([PDF](https://www.education.gov.za/Portals/0/CD/2021%20Exam%20Guidelines/Physical%20Sciences%20GR%2012%20Exam%20Guidelines%202021%20Eng.pdf)) |
| Links that ARE in scope | Newton's second law: "When a net force, Fnet, is applied to an object of mass, m, it accelerates in the direction of the net force" (Grade 11, CAPS p. 64; F_net = ma is on the data sheet). Newton's third law: "object B simultaneously exerts an oppositely directed force of equal magnitude on object A" (CAPS p. 65; learners must identify action–reaction pairs, Exam Guidelines p. 9). Grade 12 Term 1 momentum: conservation in an isolated system. | CAPS pp. 64–65; Exam Guidelines pp. 8–9 |

Notes:
- In the original CAPS, electrostatics is in Grade 11 Term 3 (6 h). The site follows the current ATP, which puts it in Term 1, Weeks 8–10. Newton's laws (Weeks 4–7) therefore come just before it, which suits this link.
- I fetched and summarised the two PDFs with a web tool, so the page numbers come from that tool. Check them against the PDFs before quoting them in a video.

**Misconceptions this addresses (research):**
- **"The bigger charge exerts the bigger force."** On CSEM Q7, only about 40% chose the Newton's third law answer. About as many said the larger-magnitude charge exerts the larger force: 42% (algebra-based) and 38% (calculus-based) post-test. Source: Maloney et al., *Surveying students' conceptual knowledge of electricity and magnetism* ([PDF](https://mycourses.aalto.fi/pluginfile.php/1975489/mod_resource/content/1/Maloney_CSEM.pdf)).
- **"The bigger the charge, the bigger the force."** Galili's double-pendulum item: only about a third answered correctly, and students reasoned this way. Source: review in [arXiv physics/0503132](https://arxiv.org/pdf/physics/0503132).
- **Two related confusions this mode separates:**
  1. *Equal forces* but *unequal accelerations*: a = F/m, so the lighter ball moves faster.
  2. *Force* versus *motion*: the forces fall as 1/r² while the balls keep speeding up. Speed is not proportional to force.

## 3. Recommendation and risks

**Limited version: do it.** It costs little and reuses the existing canvas, shell and arrows. It turns a sentence learners memorise (equal and opposite) into something they can see (equal green arrows, unequal purple arrows). It also connects Weeks 5, 7 and 8 and Grade 12 momentum.

**Don't** make it core content. Don't add it to the mastery check. Don't allow three or more free charges: the motion becomes chaotic and the arrows on each ball become net forces, which hides the third-law pair.

| Risk | How the prototype handles it |
|---|---|
| Mass is a new variable on an electrostatics page | Mass appears only in the extension mode, in grams, with the kg conversion shown on its own line (house rule). |
| Acceleration blows up as r → 0 (1/r²) | Stops at contact (centres 24 mm apart, 12 mm balls) with a message that real balls would share charge. The fixed step (2 × 10⁻⁵ s) is small enough: time to contact matches the analytic two-body result to 1 × 10⁻⁶ s. |
| Real charged spheres are macroscopic: friction, gravity, air, charge leakage | Stated in the readout before the run: no gravity or friction (floating, or an air table), charges stay on the balls. nC charges and 0.1–5 g balls give real, believable motion at real-time speed, a few seconds over a few cm. |
| Learners think speed tracks force | The readout shows F falling while v₁ and v₂ rise. |
| Distraction from the exam skills (E, F calculations) | The mode is behind one toggle labelled "Extension". The Week 10 field work is untouched. |
| Clutter on phones | In "Let go" mode the field controls are hidden. The More button is also hidden because it has nothing to show. One row of 6 compact selects plus Let go and Reset. |

## 4. What the prototype does

- **File:** `_proto_release/index.html`. It is a copy of the Week 10 page with the lib paths changed to `../lib/`.
- **Size:** about 105 changed lines (diff count). Almost all are additions in one marked block: `// ---------- PROTOTYPE: "Let go" …`.

**Controls:**
- The switch is **Let go (Extension)**.
- **Q₁ and Q₂:** ±1, 2, 3, 4 or 8 nC.
- **m₁ and m₂:** 0.1, 0.2, 0.5, 1, 2 or 5 g.
- **Starting distance r:** 3, 5, 10, 15, 20 or 30 cm, or "other" when the balls are dragged.
- **Speed:** ¼ ×, real time or 4 ×.
- **Buttons:** ▶ Let go / ⏸ Pause / ▶ Again, and ↺ Reset.
- The balls can also be dragged on the ruler before the run.

**On the canvas:**
- **Green arrows F₁ and F₂:** always equal length.
- **Purple arrows a₁ and a₂:** length proportional to F/m.
- Each ball shows its m, and a t = … s clock runs.
- The field lines update live.
- For attraction, the arrows are scaled by one common factor so they stay inside the gap. Their ratios stay true.

**Readout:**
- F = kQ₁Q₂/r² with substitution (magnitudes only) and the words "on **each** ball", with the directions.
- a₁ = F ÷ m₁ and a₂ = F ÷ m₂ with substitution.
- While moving: t, r, v₁, v₂ and m₁v₁ + m₂v₂ = 0.

**Physics:**
- SI units, k = 9.0 × 10⁹ N·m²·C⁻².
- Velocity-Verlet integration with a fixed step of 2 × 10⁻⁵ s.

**Stops:**
- When the balls touch.
- When a ball leaves the screen.
- After 60 s.

**Verification** (`node _proto_release/shoot.js`), case +2 nC (0.2 g) and +3 nC (1 g), 10 cm apart:

| Check | Result |
|---|---|
| F at 10 cm | 5.40 × 10⁻⁶ N (hand calculation 5.40 × 10⁻⁶ N) |
| Accelerations | a₁ = 0.027 m·s⁻², a₂ = 5.4 × 10⁻³ m·s⁻² |
| After 2 s | r = 0.155 m; v₁ = 0.0400 m·s⁻¹ west, v₂ = 0.0080 m·s⁻¹ east, a 5 : 1 ratio = m₂ : m₁ |
| Momentum after 2 s | 1.6 × 10⁻¹⁹ kg·m·s⁻¹ (zero to rounding) |
| Energy drift | −8.6 × 10⁻¹² (relative) |
| Attraction, ±4 nC, 0.2 g each, 10 cm → contact at 2.4 cm | Simulated 0.87558 s, analytic 0.87558 s |

No page errors after the arrow-head fix.

**Number format:** the site writes decimal **points** (9.0 × 10⁹, 0.20 m), not commas. The prototype follows the site. NSC papers use the decimal comma. If the site is to switch to commas, that is a site-wide decision, not part of this change.

## 5. Screenshots (`_proto_release/shots/`)

Samsung A36 viewport (412 × 915, DPR 2.625, touch), full-screen bench:

| File | What it shows |
|---|---|
| `portrait_1_set.png` | Set-up: equal F arrows, unequal a arrows |
| `portrait_2_moving.png` | Repulsion at t ≈ 2.7 s |
| `portrait_3_end.png` | A ball has left the screen |
| `portrait_4_attract_set.png` | +2 nC (0.2 g) and −3 nC (2 g), 20 cm apart |
| `portrait_5_attract_moving.png` | Attraction in motion |
| `portrait_6_attract_end.png` | Contact at t = 5.66 s |
| `landscape_1…6` | The same six states in landscape |

**Layout notes:**
- No control is off-screen in either orientation.
- At contact, the existing charge labels (Q₁, Q₂) overlap. This is cosmetic.
- `lib/bench-ux.css` is modified but uncommitted in the working tree. I did not make that change; it looks like the button-size work in progress. With that version, the touch-target checker reports that bench buttons and selects are under 40 px tall. Re-check the targets once that work settles.

## 6. What it would take to merge (about 1–2 h)

1. **Live Week 10 page:**
   - Add the "held in place" sentence to the bench intro.
   - Fix the `P[j + 1]` arrow-head bug. Check Week 9 too, since it shares the tracer.
2. **Copy into `g11/phy-t1-w10/index.html`:**
   - The CSS block "release prototype".
   - The `bRel` button and the `#rBar` controls in `.tools`.
   - The JS module before `preset('pm'); sizeUI(); bResize();`.
   - The five one-line hooks: `relDraw` in `bDraw`, `relRead` in `bRead`, and the drag/bin guards in `pointermove` and `endPtr`.
3. **Add one "Try this" challenge**, for example: *"0.2 g and 1 g balls, +2 nC and +3 nC. Predict: which ball feels the bigger force? Which moves faster? Then let go."* Optionally add one guided-tour step.
4. **Update the page's Simulations list and meta description.** Optionally add a line on the Week 8 page that links to it.
5. **Run the tests:** `node tools/shoot_benches.js /tmp/shots phy-t1-w10`, `tools/test_features.js`, and `node _proto_release/shoot.js`, with its URL pointed at the live page. Fold the physics check into the test suite.
6. **Delete `_proto_release/`** before committing.
