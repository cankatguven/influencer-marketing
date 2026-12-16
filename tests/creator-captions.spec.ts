import { expect, test } from "@playwright/test";
import { captionLanguage, readCaption } from "../src/infrastructure/creator-captions";

test("ad labels are recognised however they are written", () => {
  for (const caption of [
    "Was ist dein Favorit? a n z e ig e @brand",
    "The viral hack A n z e i g e #makeup",
    "Anzeige | neue Mascara",
    "Werbung. Mein Look",
    "New shade #ad",
    "Paid partnership with Brand",
    "Yeni ürün #işbirliği",
    "Harika bir gün #reklam",
  ])
    expect(readCaption(caption, "me").ad, caption).toBe(true);
  for (const caption of [
    null,
    "",
    "Unbezahlte Werbung, selbst gekauft",
    "keine Werbung",
    "#bebek #pizza #reklam yoktur",
    "Bu bir işbirliği değildir",
    "Kleinanzeigen Fund",
    "my #adventure in Vienna",
    "bad hair day",
  ])
    expect(readCaption(caption, "me").ad, String(caption)).toBe(false);
});

test("mentions are read once, without emails or the creator", () => {
  expect(
    readCaption("Look mit @Brand.One, @brand.one und @me! Mail: hi@studio.example @two.", "Me").mentions,
  ).toEqual(["brand.one", "two"]);
});

test("the caption language is only named when it is clear", () => {
  expect(captionLanguage(["Der Fokus ist die ganze Zeit auf meinen Haaren", "Schaut euch das an und sagt mir was"])).toBe("de");
  expect(captionLanguage(["This is the best hack for you and it is easy"])).toBe("en");
  expect(captionLanguage(["Wow 😍 @brand #makeup", null, "☺️"])).toBeNull();
});
