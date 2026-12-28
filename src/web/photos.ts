// Real photos from Wikimedia Commons, resized and cropped. Credits below are
// shown on the Photo credits page, as the licences ask. To use the company's
// own project photos, replace a file in ./photos and its line here.
import blockJpg from "./photos/block.jpg";
import gardenJpg from "./photos/garden.jpg";
import heroJpg from "./photos/hero.jpg";
import homesJpg from "./photos/homes.jpg";
import houseJpg from "./photos/house.jpg";
import laneJpg from "./photos/lane.jpg";
import panelsJpg from "./photos/panels.jpg";
import roofJpg from "./photos/roof.jpg";
import streetJpg from "./photos/street.jpg";
import townJpg from "./photos/town.jpg";
import tropicalJpg from "./photos/tropical.jpg";
import villageJpg from "./photos/village.jpg";

const photo = (src: string, en: string, ms: string) => ({ src, en, ms });
const blockPhoto = photo(blockJpg, "A large building with rows of solar panels on its flat roof, seen from above", "Bangunan besar dengan barisan panel solar di bumbung rata, dilihat dari atas");
const gardenPhoto = photo(gardenJpg, "A tiled-roof house with solar panels behind palm trees", "Rumah berbumbung jubin dengan panel solar di sebalik pokok palma");
const heroPhoto = photo(heroJpg, "Houses with solar panels on their roofs among green trees", "Rumah dengan panel solar di bumbung di tengah pokok hijau");
const homesPhoto = photo(homesJpg, "Houses with solar panels on a sunny day", "Rumah dengan panel solar pada hari cerah");
const housePhoto = photo(houseJpg, "Two large houses with solar panels, seen from the road", "Dua rumah besar dengan panel solar, dilihat dari jalan");
const lanePhoto = photo(laneJpg, "A row of houses with solar panels in evening light", "Deretan rumah dengan panel solar dalam cahaya petang");
const panelsPhoto = photo(panelsJpg, "Solar panels covering a house roof", "Panel solar menutupi bumbung rumah");
const roofPhoto = photo(roofJpg, "Rows of solar panels on a tiled roof under a blue sky", "Barisan panel solar di atas bumbung jubin di bawah langit biru");
const streetPhoto = photo(streetJpg, "A street of houses, one with a roof full of solar panels", "Jalan perumahan, satu rumah dengan bumbung penuh panel solar");
const townPhoto = photo(townJpg, "A house roof covered in solar panels beside a road", "Bumbung rumah penuh panel solar di tepi jalan");
const tropicalPhoto = photo(tropicalJpg, "A house with solar panels and tall palm trees", "Rumah dengan panel solar dan pokok palma tinggi");
const villagePhoto = photo(villageJpg, "A town seen from above, with solar panels on several roofs", "Pekan dilihat dari atas, dengan panel solar pada beberapa bumbung");

export const hero = heroPhoto;
export const peek = blockPhoto;
export const day = roofPhoto;
export const evening = gardenPhoto;
export const usage = townPhoto;
export const sum = villagePhoto;
export const build = housePhoto;
export const work = panelsPhoto;
export const monitor = blockPhoto;
export const about = homesPhoto;
export const street = streetPhoto;
export const questions = lanePhoto;
export const contact = housePhoto;
export const closing = tropicalPhoto;
export const footer = villagePhoto;

export const credits = [
  { title: "2025-03-17 PV-Generator 2018 2021", author: "Michael32710", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/wiki/File:2025-03-17_PV-Generator_2018_2021.jpg" },
  { title: "AUS Brisbane, West End, Daventry Street 003", author: "-wuppertaler", licence: "CC BY 4.0", licenceUrl: "https://creativecommons.org/licenses/by/4.0/", page: "https://commons.wikimedia.org/wiki/File:AUS_Brisbane,_West_End,_Daventry_Street_003.jpg" },
  { title: "AUS Kawana Waters, Buddina, Pacific Boulevard 001", author: "-wuppertaler", licence: "CC BY 4.0", licenceUrl: "https://creativecommons.org/licenses/by/4.0/", page: "https://commons.wikimedia.org/wiki/File:AUS_Kawana_Waters,_Buddina,_Pacific_Boulevard_001.jpg" },
  { title: "AUS Kawana Waters, Buddina, Pacific Boulevard 009", author: "-wuppertaler", licence: "CC BY 4.0", licenceUrl: "https://creativecommons.org/licenses/by/4.0/", page: "https://commons.wikimedia.org/wiki/File:AUS_Kawana_Waters,_Buddina,_Pacific_Boulevard_009.jpg" },
  { title: "Dachintegrierte Solaranlage", author: "KS4805", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/wiki/File:Dachintegrierte_Solaranlage.jpg" },
  { title: "GER Aichach, Grubetstraße 004", author: "-wuppertaler", licence: "CC BY 4.0", licenceUrl: "https://creativecommons.org/licenses/by/4.0/", page: "https://commons.wikimedia.org/wiki/File:GER_Aichach,_Grubetstra%C3%9Fe_004.jpg" },
  { title: "GER Dollnstein, Wehrwinkel 002", author: "-wuppertaler", licence: "CC BY 4.0", licenceUrl: "https://creativecommons.org/licenses/by/4.0/", page: "https://commons.wikimedia.org/wiki/File:GER_Dollnstein,_Wehrwinkel_002.jpg" },
  { title: "Hector building Warsaw 2025 aerial top", author: "Emptywords", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/wiki/File:Hector_building_Warsaw_2025_aerial_top.jpg" },
  { title: "Lingenau Dorfzentrum Schrägluftbild", author: "Herbert Heim", licence: "CC BY-SA 4.0", licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/", page: "https://commons.wikimedia.org/wiki/File:Lingenau_Dorfzentrum_Schr%C3%A4gluftbild.jpg" },
];
