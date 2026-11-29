import { buildSchoolCampusMap } from './mapsPart1';
import { buildMangoFarmMap } from './mangoFarmMap';
import { buildOldMarketMap } from './oldMarketMap';
import { buildRailwayColonyMap } from './railwayColonyMap';
import { buildHauntedHaveliMap } from './hauntedHaveliMap';
import { buildRiverVillageMap } from './riverVillageMap';
import { buildFestivalVillageMap } from './mapsPart2';
import {
  buildCoastalLighthouseMap,
  buildDesertFortMap,
  buildHillStationMap,
  buildTeaEstateMap,
} from './pixarMapsPart1';
import {
  buildGrandMelaMap,
  buildPalaceGardensMap,
  buildSnowHamletMap,
} from './pixarMapsPart2';
import {
  buildCricketStadiumMap,
  buildModernShoppingMallMap,
  buildStatueOfUnityMap,
} from './modernMapsPart1';
import {
  buildIndianWeddingMap,
  buildInternationalAirportMap,
  buildUniversityCampusMap,
} from './modernMapsPart2';
import {
  buildHypermarketMap,
  buildLuxuryMegaMallMap,
  buildRioDeJaneiroMap,
  buildStatueOfLibertyMap,
} from './modernMapsPart3';
import { VillageTextureSet } from './textures';
import { buildIndianVillage, VillageBuildResult } from './village';

/**
 * Builds the 3D environment, colliders, hiding spots, patrol points,
 * minimap layout, and optional animation/interactive rigs for all 25 playable levels.
 */
export function buildLevelMap(
  levelId: number,
  textures: VillageTextureSet,
): VillageBuildResult {
  switch (levelId) {
    case 2:
      return buildSchoolCampusMap(textures);
    case 3:
      return buildMangoFarmMap(textures);
    case 4:
      return buildOldMarketMap(textures);
    case 5:
      return buildRailwayColonyMap(textures);
    case 6:
      return buildHauntedHaveliMap(textures);
    case 7:
      return buildRiverVillageMap(textures);
    case 8:
      return buildFestivalVillageMap(textures);
    case 9:
      return buildHillStationMap(textures);
    case 10:
      return buildDesertFortMap(textures);
    case 11:
      return buildTeaEstateMap(textures);
    case 12:
      return buildCoastalLighthouseMap(textures);
    case 13:
      return buildPalaceGardensMap(textures);
    case 14:
      return buildGrandMelaMap(textures);
    case 15:
      return buildSnowHamletMap(textures);
    case 16:
      return buildStatueOfUnityMap(textures);
    case 17:
      return buildCricketStadiumMap(textures);
    case 18:
      return buildModernShoppingMallMap(textures);
    case 19:
      return buildInternationalAirportMap(textures);
    case 20:
      return buildUniversityCampusMap(textures);
    case 21:
      return buildIndianWeddingMap(textures);
    case 22:
      return buildHypermarketMap(textures);
    case 23:
      return buildLuxuryMegaMallMap(textures);
    case 24:
      return buildStatueOfLibertyMap(textures);
    case 25:
      return buildRioDeJaneiroMap(textures);
    case 1:
    default:
      return buildIndianVillage(textures);
  }
}
