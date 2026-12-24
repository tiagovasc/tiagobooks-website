// The painting behind each section title, chosen by Tiago on 24 December 2026.
// y: which part of the painting shows (0 top, 100 bottom); shift: move it right, clear of the text; light: brightness; phone: on phones, where the painting starts behind the menu,
// y is the same position, zoom enlarges it (to hide a paper edge or to bring a face below the menu) and from is the height it grows from.
const art = '/uploads/artwork/';
export const SECTION_ART = {
  'podcast-overview': { src: art + 'associated-with-hildegard-of-bingen-the-cosmic-spheres-and-the-human-being-liber-divinorum-operum-0fd2ab8.webp', y: 48, shift: 20, light: 1, phone: { y: 39, zoom: 1.2, from: 40 } },
  talks: { src: art + 'jacques-louis-david-the-death-of-socrates-unique-3a5d55ae.webp', y: 67, shift: 0, light: 1.15, phone: { y: 50, zoom: 1, from: 0 } },
  books: { src: art + 'william-blake-the-ancient-of-days.webp', y: 32, shift: 8, light: 1, phone: { y: 22, zoom: 1.2, from: 40 } },
  interviews: { src: art + 'jean-francois-millet-the-angelus.webp', y: 39, shift: 0, light: 1.25, phone: { y: 0, zoom: 1.34, from: 0 } },
};
