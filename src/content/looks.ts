import type { BodyShape } from "@/lib/garment";
/** Outfits for the lookbook and home page. `pieces` are product slugs, main piece first. */
export const LOOKS: { id: string; label: string; text: string; shape: BodyShape; pieces: string[] }[] = [
  { id: "camel", label: "The long walk home", text: "Camel over white over denim. Three things that never argue.", shape: "women", pieces: ["single-breasted-camel-coat", "shawl-collar-white-blouse", "straight-leg-blue-jeans", "pointed-toe-black-pumps"] },
  { id: "navy", label: "Meeting at ten, drinks at six", text: "The mock neck tee makes a blazer feel like a cardigan. Boots do the rest.", shape: "men", pieces: ["two-button-blazer-navy", "ribbed-mock-neck-tee-cream", "straight-leg-trousers-stone", "lace-up-cap-toe-boots"] },
  { id: "scarlet", label: "Yes to the invitation", text: "One dress, one pair of heels, ready in four minutes.", shape: "women", pieces: ["scallop-neck-maxi-dress", "pointed-toe-black-pumps"] },
  { id: "stripe", label: "Saturday, no plans", text: "Stripes, loose trousers and boots you can walk across town in.", shape: "men", pieces: ["striped-pocket-shirt-rust", "straight-leg-trousers-stone", "burnished-chelsea-boots"] },
  { id: "pleats", label: "Somewhere by the water", text: "A soft cardigan for when the wind picks up, and a skirt that likes it when it does.", shape: "women", pieces: ["chunky-button-cardigan-green", "pleated-ivory-maxi-skirt", "toe-loop-leather-sandals"] },
  { id: "pink", label: "Pink with burgundy", text: "Two reds that should clash and do not. Keep the shoes black.", shape: "women", pieces: ["cropped-utility-shirt-pink", "wide-leg-trousers-burgundy", "pointed-toe-black-pumps"] },
  { id: "tan", label: "Last train", text: "All black underneath, tan on top. It is hard to get wrong.", shape: "men", pieces: ["tan-leather-look-biker-jacket", "black-crew-neck-tee", "black-cargo-trousers", "burnished-chelsea-boots"] },
];
