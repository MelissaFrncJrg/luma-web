import clin from "../assets/icons/led-wink.svg";
import coeur from "../assets/icons/led-heart.svg";
import fleche from "../assets/icons/led-arrow.svg";
import pause from "../assets/icons/led-pause.svg";
import soleil from "../assets/icons/led-sun.svg";
import sourire from "../assets/icons/led-smile.svg";

export const PICTOGRAMS = {
  Sourire: {
    image: sourire,
    bits: "00111100/01000010/10100101/10000001/10100101/10011001/01000010/00111100",
  },
  Cœur: {
    image: coeur,
    bits: "00000000/01100110/11111111/11111111/01111110/00111100/00011000/00000000",
  },
  Flèche: {
    image: fleche,
    bits: "00010000/00011000/11111100/11111110/11111100/00011000/00010000/00000000",
  },
  Soleil: {
    image: soleil,
    bits: "00011000/01011010/00111100/11111111/11111111/00111100/01011010/00011000",
  },
  "Clin d’œil": {
    image: clin,
    bits: "00111100/01000010/10101101/10000001/10100101/10011001/01000010/00111100",
  },
  Pause: {
    image: pause,
    bits: "01100110/01100110/01100110/01100110/01100110/01100110/01100110/00000000",
  },
};

export type Pictogram = keyof typeof PICTOGRAMS;
