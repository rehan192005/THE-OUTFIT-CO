// ---------------------------------------------------------------------------
// THE FIT ROOM: the one place to edit pants, fits and photos.
//
// Swap a photo: replace fitroom/photos/<id>.webp with a new file of the same
// name. Use a transparent background and crop tight to the waist and hems, so
// every pair lines up at the same height.
//
// Names, prices and brands come from catalog.js, matched by id.
// Nothing here repeats them. Leave a field null or empty if you don't have it:
// the control for it stays hidden.
// ---------------------------------------------------------------------------
import photo42 from "./photos/42.webp";
import photo4 from "./photos/4.webp";
import photo32 from "./photos/32.webp";
import photo39 from "./photos/39.webp";
import photo9 from "./photos/9.webp";
import photo10 from "./photos/10.webp";

// Listed in line-up order. The first pair starts in the middle.
export const FIT_ROOM_PANTS = [
  {
    id: "42",
    photo: photo42,
    fit: null, // Waiting for confirmation. Change to "Wide" to show it.
    color: "Brown",
  },
  {
    id: "4",
    photo: photo4,
    view: "Back", // The front photo has hands over the pockets.
    fit: "Slim",
    color: "Charcoal", // Same colour name as in the hero.
  },
  {
    id: "32",
    photo: photo32,
    fit: "Relaxed straight",
    color: "Light blue", // Same colour name as in the hero.
  },
  {
    id: "39",
    photo: photo39,
    fit: "Straight",
    color: "Washed black",
    replacePhoto: true, // Shows a "Replace photo" note. Delete this line after swapping.
  },
  {
    id: "9",
    photo: photo9,
    view: "Back", // The front photo has a hand over the thigh.
    fit: "Slim",
    color: "Navy",
  },
  {
    id: "10",
    photo: photo10,
    fit: "Slim",
    color: "Black",
  },
];

// Set to e.g. ["28", "30", "32", "34", "36"] to sell by waist. Make the same change to
// sizeOptions in catalog.js, or the bag and checkout will not accept the sizes.
// null uses the same sizes as the product page.
export const WAIST_SIZES = null;
