// Real bottle photographs at public/bottles/photo/<id>.webp, each checked by eye
// against the named fragrance. All come from Wikimedia Commons; the originals were
// cut out and set on the archive's plaster stage, so CC BY-SA entries stay under
// the same licence. A photo without a traceable licence does not belong here.

export interface PhotoCredit {
  author: string;
  licence: string;
  licenceUrl: string;
  source: string;
}

export const PHOTO_CREDITS: Record<string, PhotoCredit> = {
  '1-million': { author: "Jacek Halicki", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:2023_Woda_toaletowa_Paco_Rabanne_1_Million.jpg" },
  'acqua-di-gio': { author: "Gonna Fly Now", licence: "CC BY-SA 2.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0", source: "https://commons.wikimedia.org/wiki/File:Acqua_di_Gio.jpg" },
  'calvin-klein-ck-one': { author: "Gonna Fly Now", licence: "CC BY-SA 2.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0", source: "https://commons.wikimedia.org/wiki/File:CK_One.jpg" },
  'calvin-klein-obsession': { author: "Bruce The Deus", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Obsession.png" },
  'calvin-klein-obsession-for-men': { author: "Bruce The Deus", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Obsession.png" },
  'chanel-allure-homme': { author: "bisonlux", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0", source: "https://commons.wikimedia.org/wiki/File:Allure_Homme.jpg" },
  'chanel-no5': { author: "arz", licence: "Public domain", licenceUrl: "", source: "https://commons.wikimedia.org/wiki/File:CHANEL_No5_parfum.jpg" },
  'coco-mademoiselle': { author: "Brownchl", licence: "CC BY 3.0", licenceUrl: "https://creativecommons.org/licenses/by/3.0", source: "https://commons.wikimedia.org/wiki/File:Coco_mademoiselle.jpg" },
  'cool-water': { author: "Bruce The Deus", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Davidoff_Cool_Water.jpg" },
  'eau-sauvage': { author: "Olinone", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:Eau_Sauvage_Christian_Dior.jpg" },
  'eros': { author: "Benny191", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:VersaceEros121.jpg" },
  'guerlain-vetiver': { author: "Thomso", licence: "CC BY-SA 3.0", licenceUrl: "http://creativecommons.org/licenses/by-sa/3.0/", source: "https://commons.wikimedia.org/wiki/File:Guerlain_vetiver.jpg" },
  'hugo-boss-boss-alive': { author: "Sleepytimecat", licence: "CC BY 4.0", licenceUrl: "https://creativecommons.org/licenses/by/4.0", source: "https://commons.wikimedia.org/wiki/File:A_bottle_of_BOSS_ALIVE_Perfume_that_smells_sweet_and_of_jasmine_sambac.jpg" },
  'hugo-boss-hugo': { author: "Banffy", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Hugo_Boss_Eau_de_Toilette.jpg" },
  'knize-ten-toilet-water': { author: "Gryffindor", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Knize3.JPG" },
  'le-male': { author: "Bruce The Deus", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Gaultier_Le_M%C3%A2le.jpg" },
  'paco-rabanne-million-lucky': { author: "DYVER", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:Paco_Rabanne_1_Million_Lucky,_Eau_de_Toilette.jpg" },
  'shalimar': { author: "Sheila in Moonducks", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0", source: "https://commons.wikimedia.org/wiki/File:Shalimar.jpg" },
  'terre-dhermes': { author: "IDiamond", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Terre_d%E2%80%99Herm%C3%A8s.JPG" },
  'the-one': { author: "Yanndelapenne", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:The_one,_D%26G.JPG" },
  'ultra-male': { author: "Amin", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:Jean-Paul_Gaultier_Ultra_Male.jpg" },
};

export const PHOTO_IDS = new Set(Object.keys(PHOTO_CREDITS));
