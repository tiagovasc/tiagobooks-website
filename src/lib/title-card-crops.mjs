// Where a painting sits inside its title card when the list thumbnail's crop does not suit that shape.
// x, y: the point kept in view on a computer. phone: the same for phones; `lift` raises the painting by
// that many pixels so its subject clears the title, and the card's own blurred colours fill the foot.
export const TITLE_CARD_CROPS = {
  'geniuses-cocktails-and-the-meaning-of-life': { y: 0 },
  'how-to-help-someone-with-ai-psychosis-a-framework-for-navigating-delusion-in-the-age-of-llms': { y: 28 },
  'the-connection-between-jungian-psychology-and-psychedelics': { y: 0 },
  'the-sacred-as-participatory-disclosure-psychedelic-experience-4e-cognition-and-the-role-of-attention': { y: 12 },
  'the-science-of-how-we-become-human': { y: 0 },
  'from-shamans-to-psychiatrists-the-history-of-healing': { y: 10 },
  'the-restless-life-of-soren-kierkegaard': { y: 0, phone: { x: 22 } },
  'do-we-use-reason-to-find-the-truth': { y: 5, phone: { x: 88 } },
  'the-modern-denial-of-human-nature': { phone: { x: 84 } },
  'the-terrifying-responsibility-of-creating-yourself': { phone: { lift: 110 } },
  'the-monster-of-nihilism': { phone: { y: 100, lift: 150 } },
  'is-mental-illness-a-disease-or-a-human-trait': { phone: { y: 100, lift: 170 } },
  'what-does-it-mean-to-fit-into-existence': { phone: { y: 100, lift: 170 } },
};
