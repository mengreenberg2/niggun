const MB = 1024 * 1024;

const IMAGE = {
  extensions: [".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"],
  types: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"],
  maxBytes: 15 * MB,
  hint: "a JPG, PNG, WebP, AVIF or GIF up to 15 MB",
};

export const UPLOADS = {
  audio: {
    extensions: [".mp3"],
    types: ["audio/mpeg", "audio/mp3"],
    maxBytes: 200 * MB,
    hint: "an .mp3 file up to 200 MB",
  },
  banner: IMAGE,
  picture: IMAGE,
};

export type UploadKind = keyof typeof UPLOADS;
