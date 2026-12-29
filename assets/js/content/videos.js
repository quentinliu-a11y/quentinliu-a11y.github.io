// Demo videos, per project, in the order they are shown. A project without videos is left out.
// Proofreaders: edit the text between the quotes of `caption` and nothing else.
//
//   file      name of the pair in assets/video/: <file>.mp4 and its cover <file>.webp
//   seconds   running time in whole seconds, as the player's clock shows it (29.6 s is 29).
//             Written here so that the page never has to open the video to know it;
//             tools/check-content.mjs compares it with the file.
//   caption   one line without a full stop (Chinese ≤ 14 characters, English ≤ 36, German ≤ 40):
//             shown with the video and used in the names read by screen readers.
//             \u00a0 is a non-breaking space; it keeps a number on the line of its word.
//   desc      optional: one sentence on what can be seen, for screen readers only
//             (Chinese ≤ 60 characters, English and German ≤ 160)
//
// The videos have no sound track, and the page says so. The check refuses a file that has one.

export const VIDEOS = {
  unicycle: [
    {
      file: 'unicycle-indoor',
      seconds: 29,
      caption: { zh: '室内测试', en: 'Indoor test', de: 'Testfahrt in der Halle' },
    },
    {
      file: 'unicycle-outdoor-1',
      seconds: 35,
      caption: { zh: '室外测试\u00a01', en: 'Outdoor test\u00a01', de: 'Testfahrt im Freien\u00a01' },
    },
    {
      file: 'unicycle-outdoor-2',
      seconds: 29,
      caption: { zh: '室外测试\u00a02', en: 'Outdoor test\u00a02', de: 'Testfahrt im Freien\u00a02' },
    },
  ],
};
