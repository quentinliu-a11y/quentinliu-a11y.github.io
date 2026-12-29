// The two pieces of lettering: HELLO in the opening, and the name in the header.
//
// Both are live text, set in two small fonts that hold just these letters ("Site Hello" and
// "Site Name", inlined in assets/css/fonts.css; docs/design/typography.md §3.1, §3.2). When
// either word changes, run tools/build-fonts.py again: the fonts are cut to the letters here.
//
// Either one can be replaced by an image of lettering: put the files in assets/img/brand/ and
// change the entry below. Nothing else needs to change.
//
//   Text (now):
//     { kind: 'text', text: 'HELLO', capRatio: 0.625 }
//       capRatio = height of the capitals ÷ font size, for the font the word is set in.
//       For HELLO the height and line-height of .hello-slot in site.css are the same number.
//
//   Image:
//     hello: { kind: 'image', src: 'assets/img/brand/hello.svg', width: 812, height: 124 }
//       Crop the image to the capitals: top and bottom edges on the top and bottom of the
//       letters, left and right edges on the glyphs, no margin. Colour #111111.
//     name:  { kind: 'image', src: 'assets/img/brand/name.svg', width: 137, height: 32, capRatio: 19 / 32 }
//       Top edge on the top of the ascenders, bottom edge on the bottom of the g, left edge on
//       the leftmost point of the Q. Colour #111111.
//       capRatio = height of the capitals ÷ height of the image, measured when exporting.
//     width and height are the pixel size of the exported file (only their ratio matters).
//     PNG instead of SVG: export 1×, 2× and 3× and add
//       srcset: 'assets/img/brand/name@2x.png 2x, assets/img/brand/name@3x.png 3x'
//
// The header in index.html also contains the name as plain text. That copy is what visitors
// without scripts see; it can stay.

export const BRAND = {
  hello: { kind: 'text', text: 'HELLO', capRatio: 0.625 },
  name: { kind: 'text', text: 'Qiming Liu', capRatio: 0.625 },
};
