import { CLOSING, CLOSING_LINKS } from "./closing";
import { DEFAULT_BACKGROUND } from "./theme";
import { SWATCHES, type Niggun, type SiteContent } from "./schema";

// Starting content. The stories are drafts to replace in /admin, and the
// recordings in /public/audio are simple placeholder tones, not the niggunim.

const tags = (origin: string, tempo: string, moment: string) => [
  { label: "Origin", value: origin },
  { label: "Tempo", value: tempo },
  { label: "Moment", value: moment },
];

const items: Omit<Niggun, "id" | "color" | "chabadVideo" | "allowDownload" | "rich" | "audioUrl" | "imageUrl" | "imageAlt">[] = [
  {
    title: "Niggun HaDveikus",
    hook: "A yearning melody of deep devotion and inner stillness.",
    story:
      "Dveikus means cleaving: the wish to be close, and to stay close. A melody of dveikus does not hurry toward an ending. It circles, pauses and returns, each time a little nearer.\n\nListen once without following it. The second time, let your breath settle into its pace.",
    tags: tags("Chassidic tradition", "Slow, yearning", "Before prayer"),
    youtubeUrl: "",
  },
  {
    title: "Niggun of the Alter Rebbe",
    hook: "The Four Stanzas: an ascending journey of the soul through four spiritual worlds.",
    story:
      "Composed by Rabbi Schneur Zalman of Liadi, founder of Chabad, this wordless melody is known as Daled Bavos, the Four Stanzas. Each stanza is understood as a step upward through the four spiritual worlds.\n\nIt is kept for solemn and holy occasions, and sung slowly, with preparation.",
    tags: tags("Chabad, c. 1800", "Meditative, ascending", "Times of deep reflection"),
    youtubeUrl: "https://www.youtube-nocookie.com/embed/iQWISbJSXFY",
  },
  {
    title: "Niggun Sholom Aleichem",
    hook: "A serene greeting of peace, welcoming transcendent harmony.",
    story:
      "On Friday night, after the walk home from synagogue, the week falls quiet and the table is greeted with song. Sholom Aleichem welcomes the angels of peace who accompany a person into Shabbos.\n\nLet it be a threshold: what came before stays outside the door.",
    tags: tags("Friday night tradition", "Gentle, warm", "Welcoming Shabbos"),
    youtubeUrl: "https://www.youtube-nocookie.com/embed/WdCBebC87Ak",
  },
  {
    title: "Rostover Niggun",
    hook: "A poignant, heart-stirring melody of introspection and longing.",
    story:
      "Some melodies carry the name of a place, and with it the people who sang there. This one turns inward. It asks an honest question and leaves room for the answer.\n\nHear it when the day has been loud and something underneath has gone unheard.",
    tags: tags("Rostov", "Slow, searching", "Evening reflection"),
    youtubeUrl: "",
  },
  {
    title: "Niggun Simcha",
    hook: "A joyful, uplifting cadence that awakens dormant spiritual vitality.",
    story:
      "Joy is not always the reward at the end. Sometimes it is the way in. A niggun of simcha begins in the feet and the hands, and the heart follows after.\n\nTurn on repeat, and let it go around until you are singing too.",
    tags: tags("Chassidic gatherings", "Lively, bright", "When you need lifting"),
    youtubeUrl: "",
  },
  {
    title: "Niggun Hisvaadus",
    hook: "A communal song of unity, gathering disparate souls into one.",
    story:
      "A hisvaadus, or farbrengen, is a gathering of people who sit together, speak openly and sing. No single voice leads for long. One person begins, another leans in, and soon the melody belongs to the table.\n\nIt is best heard in company, and it makes company of whoever hears it.",
    tags: tags("Chassidic gatherings", "Steady, building", "Together with friends"),
    youtubeUrl: "",
  },
  {
    title: "Niggun HaNeshama",
    hook: "A quiet, transcendent lullaby for the restless inner spirit.",
    story:
      "Neshama means soul, and it shares its root with neshima, breath. This melody asks for very little. It rises and falls the way breathing does.\n\nLet it be the last thing you hear tonight.",
    tags: tags("Chassidic tradition", "Very slow, tender", "Before sleep"),
    youtubeUrl: "",
  },
];

export const seed: SiteContent = {
  siteName: "The Pen of the Soul",
  background: DEFAULT_BACKGROUND,
  darkMode: true,
  banner: { enabled: false, imageUrl: "", darkImageUrl: "", alt: "" },
  hero: {
    title: "Every Soul Has a Song",
    subtitle: "Words are the pen of the heart, and melody is the pen of the soul.",
    intro: "Explore seven contemplative melodies to connect with your inner voice.",
  },
  numerals: "roman",
  niggunim: items.map((item, i) => ({
    ...item,
    id: `niggun-${i + 1}`,
    color: SWATCHES[i].value,
    audioUrl: `/audio/sample-${i + 1}.mp3`,
    allowDownload: true,
    chabadVideo: "",
    rich: [],
    imageUrl: "",
    imageAlt: "",
  })),
  links: CLOSING_LINKS,
  closing: CLOSING,
  tagline: "Find Your Song",
};
