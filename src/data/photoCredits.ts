import { PRODUCT_IMAGES } from './productImages.ts';

export interface PhotoCredit {
  author: string;
  licence: string;
  licenceUrl: string;
  source: string;
}

// The Wikimedia and Flickr cutouts in bottles/photo retain their individual licences.
export const STUDIO_CREDITS: Record<string, PhotoCredit> = {
  '1-million': { author: "Jacek Halicki", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:2023_Woda_toaletowa_Paco_Rabanne_1_Million.jpg" },
  'a-men': { author: "Michel Ngilen from Des Moines, United States", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0", source: "https://commons.wikimedia.org/wiki/File:Angel_Men_(1413014127).jpg" },
  'acqua-di-gio': { author: "Gonna Fly Now", licence: "CC BY-SA 2.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0", source: "https://commons.wikimedia.org/wiki/File:Acqua_di_Gio.jpg" },
  'aventus': { author: "alan abdulkadir Sae'd", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0", source: "https://www.flickr.com/photos/24326549@N04/35154608906" },
  'bvlgari-aqva-pour-homme-marine': { author: "Ramon FVelasquez", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Bvlgarijf3758.JPG" },
  'byredo-oud-immortel': { author: "Vnsyangz", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:Picture_of_Byredo_perfume.jpg" },
  'calvin-klein-ck-one': { author: "Gonna Fly Now", licence: "CC BY-SA 2.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/2.0", source: "https://commons.wikimedia.org/wiki/File:CK_One.jpg" },
  'calvin-klein-eternity-for-men': { author: "Arad", licence: "CC BY-SA 3.0", licenceUrl: "http://creativecommons.org/licenses/by-sa/3.0/", source: "https://commons.wikimedia.org/wiki/File:Ck-Eternity_Men.jpg" },
  'calvin-klein-obsession': { author: "Bruce The Deus", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Obsession.png" },
  'calvin-klein-obsession-for-men': { author: "Bruce The Deus", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Obsession.png" },
  'chanel-allure-homme': { author: "bisonlux", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0", source: "https://commons.wikimedia.org/wiki/File:Allure_Homme.jpg" },
  'chanel-no5': { author: "arz", licence: "Public domain", licenceUrl: "", source: "https://commons.wikimedia.org/wiki/File:CHANEL_No5_parfum.jpg" },
  'coco-mademoiselle': { author: "Brownchl", licence: "CC BY 3.0", licenceUrl: "https://creativecommons.org/licenses/by/3.0", source: "https://commons.wikimedia.org/wiki/File:Coco_mademoiselle.jpg" },
  'cool-water': { author: "Bruce The Deus", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Davidoff_Cool_Water.jpg" },
  'davidoff-cool-water-woman': { author: "Anita Martinz from Klagenfurt, Austria", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0", source: "https://commons.wikimedia.org/wiki/File:Davidoff_Cool_Water_Women.jpg" },
  'davidoff-hot-water': { author: "Benny191", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:DavidoffHotWater121.jpg" },
  'eau-sauvage': { author: "Olinone", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:Eau_Sauvage_Christian_Dior.jpg" },
  'eros': { author: "Benny191", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:VersaceEros121.jpg" },
  'guerlain-vetiver': { author: "Thomso", licence: "CC BY-SA 3.0", licenceUrl: "http://creativecommons.org/licenses/by-sa/3.0/", source: "https://commons.wikimedia.org/wiki/File:Guerlain_vetiver.jpg" },
  'hugo-boss-boss-alive': { author: "Sleepytimecat", licence: "CC BY 4.0", licenceUrl: "https://creativecommons.org/licenses/by/4.0", source: "https://commons.wikimedia.org/wiki/File:A_bottle_of_BOSS_ALIVE_Perfume_that_smells_sweet_and_of_jasmine_sambac.jpg" },
  'hugo-boss-boss-bottled-intense': { author: "Chatbot10", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:Bossperfumitake.jpg" },
  'hugo-boss-hugo': { author: "Banffy", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Hugo_Boss_Eau_de_Toilette.jpg" },
  'hypnotic-poison': { author: "TriggerHappyDave", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0", source: "https://www.flickr.com/photos/41018892@N00/5115537376" },
  'kenzo-flower-by': { author: "Svetlana", licence: "Public domain", licenceUrl: "", source: "https://commons.wikimedia.org/wiki/File:Kenzo.jpg" },
  'knize-ten-toilet-water': { author: "Gryffindor", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Knize3.JPG" },
  'le-male': { author: "Bruce The Deus", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Gaultier_Le_M%C3%A2le.jpg" },
  'luna-rossa-carbon': { author: "Shack", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:Bottles_of_Eau_de_Toilette.jpg" },
  'paco-rabanne-million-lucky': { author: "DYVER", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:Paco_Rabanne_1_Million_Lucky,_Eau_de_Toilette.jpg" },
  'shalimar': { author: "Sheila in Moonducks", licence: "CC BY 2.0", licenceUrl: "https://creativecommons.org/licenses/by/2.0", source: "https://commons.wikimedia.org/wiki/File:Shalimar.jpg" },
  'terre-dhermes': { author: "IDiamond", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:Terre_d%E2%80%99Herm%C3%A8s.JPG" },
  'the-one': { author: "Yanndelapenne", licence: "CC BY-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/3.0", source: "https://commons.wikimedia.org/wiki/File:The_one,_D%26G.JPG" },
  'ultra-male': { author: "Amin", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0", source: "https://commons.wikimedia.org/wiki/File:Jean-Paul_Gaultier_Ultra_Male.jpg" },
};

// The compilation has one credit. Its publisher does not name the photographers.
export const DATASET_CREDIT: PhotoCredit = {
  author: 'Max Skobeev',
  licence: 'MIT dataset',
  licenceUrl: `${import.meta.env?.BASE_URL ?? '/'}bottles/catalog/NOTICE.txt`,
  source: 'https://huggingface.co/datasets/doevent/perfume/tree/9d2db452d8f0d649c4bfb0189a2fcc5282028a3c',
};

export const PHOTO_CREDITS: Record<string, PhotoCredit> = {
  ...STUDIO_CREDITS,
  ...Object.fromEntries(Object.keys(PRODUCT_IMAGES).map((id) => [id, DATASET_CREDIT])),
};
