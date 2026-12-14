// Placeholder guides shown until the library API exists (phase 5).
export interface GuideCard {
  tag: string;
  title: [string, string];
  caption: string;
  colors: [string, string];
}

export const PLACEHOLDER_GUIDES: GuideCard[] = [
  { tag: 'Guide 01', title: ['Bold', 'captions'], caption: 'Big words that pop on every beat of the voiceover.', colors: ['#1f2937', '#0b0b0b'] },
  { tag: 'Guide 02', title: ['Poster', 'style'], caption: 'Turn a talking clip into a clean magazine-cover look.', colors: ['#c2410c', '#431407'] },
  { tag: 'Guide 03', title: ['Smooth', 'zooms'], caption: 'Slow push-ins that keep viewers watching to the end.', colors: ['#1d4ed8', '#0c1a4b'] },
  { tag: 'Guide 04', title: ['Photo', 'story'], caption: 'Bring a set of still photos to life with simple motion.', colors: ['#047857', '#022c22'] },
  { tag: 'Guide 05', title: ['Split', 'screen'], caption: 'Show the before and after side by side in one frame.', colors: ['#9d174d', '#3b0a1f'] },
  { tag: 'Guide 06', title: ['Glow', 'titles'], caption: 'Soft glowing headlines that suit late-night content.', colors: ['#6d28d9', '#1e0b46'] },
  { tag: 'Guide 07', title: ['Film', 'look'], caption: 'Warm colour, grain and letterbox for a cinematic feel.', colors: ['#a16207', '#2d1c02'] },
  { tag: 'Guide 08', title: ['Podcast', 'cuts'], caption: 'Turn a long conversation into a tight 30-second reel.', colors: ['#0e7490', '#06242b'] },
  { tag: 'Guide 09', title: ['Fast', 'cuts'], caption: 'Quick, punchy cuts timed to the music.', colors: ['#b91c1c', '#2a0606'] },
];
