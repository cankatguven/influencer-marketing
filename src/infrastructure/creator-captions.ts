/**
 * Facts that can be read from a caption itself: an ad label, the accounts it mentions
 * and its language. Nothing is guessed; what is unclear stays out.
 */

/** "Anzeige" as creators write it to slip past the algorithm: "a n z e ig e", "A.n.z.e.i.g.e". */
const spaced = (word: string) => [...word].join("[\\s.\\-_*]*");
const word = (pattern: string) => `(?<![\\p{L}\\p{N}_])(?:${pattern})(?![\\p{L}\\p{N}_])`;
const AD = new RegExp(
  [
    word(`${spaced("anzeige")}|${spaced("werbung")}`),
    word("paid (?:partnership|ad|promotion)|sponsored(?: by| post)?|bezahlte (?:partnerschaft|werbung)"),
    "#(?:ad|ads|advert|advertisement|sponsored|sponsoredpost|paidpartnership|werbung|anzeige|publicidad|publi|reklam|işbirliği|isbirligi)(?![\\p{L}\\p{N}_])",
  ].join("|"),
  "iu",
);
/** Says the opposite, or only that a product was named: not a paid post. */
const NOT_AD =
  /(?:unbezahlte|unbeauftragte|keine)\s+(?:werbung|anzeige)|(?:not|nicht)\s+(?:sponsored|gesponsert)|#?(?:reklam|[iİ]şbirliği|isbirligi)\s+(?:yok(?:tur)?|değil(?:dir)?|içermez)(?![\p{L}])/giu;
const MENTION = /(?<![\p{L}\p{N}_.@])@([a-z0-9_](?:[a-z0-9_.]{0,28}[a-z0-9_])?)/giu;

export function readCaption(caption: string | null, ownHandle: string) {
  const text = (caption ?? "").normalize("NFC");
  const mentions = [...text.matchAll(MENTION)].map(([, handle]) => handle.toLowerCase());
  return {
    ad: AD.test(text.replace(NOT_AD, " ")),
    mentions: [...new Set(mentions)].filter((handle) => handle !== ownHandle.toLowerCase()),
  };
}

const COMMON: Record<string, string> = {
  en: "the and is are you my your this with for of was it's it what have which just how",
  de: "der die das und ist ich nicht mit auf für ein eine den euch ihr mein meine auch wie schaut sind",
  es: "el los las que y con para una por mi muy pero cómo este esta nos hay todos",
  fr: "le les des et est pour avec une vous nous mon dans sur pas je c'est",
  it: "il gli che di e per con una sono non mi della questo questa come",
  pt: "os uma que não com para muito meu minha você isso em do da",
  tr: "ve bir bu için çok ile ama benim gibi daha nasıl en ne da de",
  nl: "het een en van ik niet met voor zijn deze mijn dat op",
};
const words = Object.entries(COMMON).map(([code, list]) => [code, new Set(list.split(" "))] as const);

/** ISO code of the language the captions are written in, or null when it is not clear. */
export function captionLanguage(captions: (string | null)[]) {
  const tokens =
    captions
      .join(" ")
      .toLowerCase()
      .replace(/[#@][^\s#@]+/g, " ")
      .match(/[\p{L}'’]+/gu)
      ?.map((token) => token.replace("’", "'")) ?? [];
  const scores = words
    .map(([code, list]) => [code, tokens.filter((token) => list.has(token)).length] as const)
    .sort((a, b) => b[1] - a[1]);
  const [[code, best], [, second]] = scores;
  return best >= 4 && best >= second * 2 ? code : null;
}
