export type ChangelogEntry = {
  version: string;
  title: string;
  date: string;
  changes: string;
};

export const changelog: ChangelogEntry[] = [
  {
    version: "v0.1",
    title: "Website launch",
    date: "May 15, 2026",
    changes: `
1. Launched the Mirenta website with the ad library and demo button.
    `.trim(),
  },
];

export function getEntry(version: string): ChangelogEntry | undefined {
  return changelog.find((e) => e.version === version);
}
