import { ProductItem, ServiceItem } from '../types';
import { SERVICE_IMAGE_PATHS } from './serviceImages';

export interface ServiceTile {
  id: string;
  label: string;
  categoryId: string;
  keywords: string[];
  matchWholeCategory?: boolean;
  tint: string;
  iconColor: string;
  imageUrl: string;
  imageCropClass: string;
}

export const SERVICE_TILES: ServiceTile[] = [
  {
    id: 'phones',
    label: 'Phones',
    categoryId: 'cat_technology',
    keywords: ['phone', 'smartphone'],
    tint: 'bg-violet-50/95 border-violet-200/80 dark:bg-violet-950/60 dark:border-violet-800/60',
    iconColor: 'text-[#7C2AE8] dark:text-violet-300',
    imageUrl: SERVICE_IMAGE_PATHS.techRepair,
    imageCropClass: 'object-[18%_58%] scale-[1.45] origin-[18%_58%]',
  },
  {
    id: 'computers',
    label: 'Computers',
    categoryId: 'cat_technology',
    keywords: ['computer', 'laptop'],
    tint: 'bg-sky-50/95 border-sky-200/80 dark:bg-sky-950/60 dark:border-sky-800/60',
    iconColor: 'text-[#0284C7] dark:text-sky-300',
    imageUrl: SERVICE_IMAGE_PATHS.techRepair,
    imageCropClass: 'object-[46%_46%] scale-[1.15] origin-[46%_46%]',
  },
  {
    id: 'software',
    label: 'Software',
    categoryId: 'cat_technology',
    keywords: ['software'],
    tint: 'bg-indigo-50/95 border-indigo-200/80 dark:bg-indigo-950/60 dark:border-indigo-800/60',
    iconColor: 'text-indigo-700 dark:text-indigo-300',
    imageUrl: SERVICE_IMAGE_PATHS.techRepair,
    imageCropClass: 'object-[52%_38%] scale-[1.55] origin-[52%_38%]',
  },
  {
    id: 'repairs',
    label: 'Repairs',
    categoryId: 'cat_technology',
    keywords: ['repair'],
    tint: 'bg-slate-100/95 border-slate-200 dark:bg-slate-800/80 dark:border-slate-700',
    iconColor: 'text-slate-800 dark:text-slate-200',
    imageUrl: SERVICE_IMAGE_PATHS.techRepair,
    imageCropClass: 'object-[80%_72%] scale-[1.4] origin-[80%_72%]',
  },
  {
    id: 'electrical',
    label: 'Electrical',
    categoryId: 'cat_electrical',
    keywords: ['electrical'],
    tint: 'bg-amber-50/95 border-amber-200/80 dark:bg-amber-950/60 dark:border-amber-800/60',
    iconColor: 'text-amber-600 dark:text-amber-300',
    imageUrl: SERVICE_IMAGE_PATHS.solarElectrical,
    imageCropClass: 'object-[84%_45%] scale-[1.45] origin-[84%_45%]',
  },
  {
    id: 'solar',
    label: 'Solar Systems',
    categoryId: 'cat_electrical',
    keywords: ['solar'],
    tint: 'bg-yellow-50/95 border-yellow-200/80 dark:bg-yellow-950/60 dark:border-yellow-800/60',
    iconColor: 'text-amber-600 dark:text-yellow-300',
    imageUrl: SERVICE_IMAGE_PATHS.solarElectrical,
    imageCropClass: 'object-[24%_70%] scale-[1.25] origin-[24%_70%]',
  },
  {
    id: 'security',
    label: 'Security Systems',
    categoryId: 'cat_security',
    keywords: ['security', 'cybersecurity'],
    matchWholeCategory: true,
    tint: 'bg-indigo-50/95 border-indigo-200/80 dark:bg-indigo-950/60 dark:border-indigo-800/60',
    iconColor: 'text-[#080514] dark:text-indigo-300',
    imageUrl: SERVICE_IMAGE_PATHS.perimeterSecurity,
    imageCropClass: 'object-center',
  },
  {
    id: 'electric_fencing',
    label: 'Electric Fencing',
    categoryId: 'cat_security',
    keywords: ['electric fencing', 'energizer'],
    tint: 'bg-violet-50/95 border-violet-200/80 dark:bg-violet-950/60 dark:border-violet-800/60',
    iconColor: 'text-[#7C2AE8] dark:text-violet-300',
    imageUrl: SERVICE_IMAGE_PATHS.perimeterSecurity,
    imageCropClass: 'object-[45%_20%] scale-[1.45] origin-[45%_20%]',
  },
  {
    id: 'automatic_gates',
    label: 'Automatic Gates',
    categoryId: 'cat_security',
    keywords: ['automatic gate', 'gate'],
    tint: 'bg-sky-50/95 border-sky-200/80 dark:bg-sky-950/60 dark:border-sky-800/60',
    iconColor: 'text-[#0284C7] dark:text-sky-300',
    imageUrl: SERVICE_IMAGE_PATHS.perimeterSecurity,
    imageCropClass: 'object-[55%_68%] scale-[1.2] origin-[55%_68%]',
  },
  {
    id: 'razor_wire',
    label: 'Razor Wire',
    categoryId: 'cat_security',
    keywords: ['razor-wire', 'razor wire', 'razor'],
    tint: 'bg-slate-100/95 border-slate-200 dark:bg-slate-800/80 dark:border-slate-700',
    iconColor: 'text-slate-800 dark:text-slate-200',
    imageUrl: SERVICE_IMAGE_PATHS.perimeterSecurity,
    imageCropClass: 'object-[58%_38%] scale-[1.45] origin-[58%_38%]',
  },
  {
    id: 'burglar_alarms',
    label: 'Burglar Alarms',
    categoryId: 'cat_security',
    keywords: ['burglar'],
    tint: 'bg-rose-50/95 border-rose-200/80 dark:bg-rose-950/60 dark:border-rose-800/60',
    iconColor: 'text-rose-600 dark:text-rose-300',
    imageUrl: SERVICE_IMAGE_PATHS.perimeterSecurity,
    imageCropClass: 'object-[35%_45%] scale-[1.8] origin-[35%_45%]',
  },
  {
    id: 'fire_safety',
    label: 'Fire Safety',
    categoryId: 'cat_security',
    keywords: ['fire', 'extinguisher'],
    tint: 'bg-orange-50/95 border-orange-200/80 dark:bg-orange-950/60 dark:border-orange-800/60',
    iconColor: 'text-orange-600 dark:text-orange-300',
    imageUrl: SERVICE_IMAGE_PATHS.fireSafety,
    imageCropClass: 'object-center',
  },
  {
    id: 'car_batteries',
    label: 'Car Batteries',
    categoryId: 'cat_automotive',
    keywords: ['car battery', 'car batteries', 'automotive battery'],
    tint: 'bg-emerald-50/95 border-emerald-200/80 dark:bg-emerald-950/60 dark:border-emerald-800/60',
    iconColor: 'text-emerald-700 dark:text-emerald-300',
    imageUrl: SERVICE_IMAGE_PATHS.automotiveShade,
    imageCropClass: 'object-[72%_82%] scale-[1.6] origin-[72%_82%]',
  },
  {
    id: 'car_shades',
    label: 'Car Shades',
    categoryId: 'cat_automotive',
    keywords: ['car shade', 'carport', 'shade'],
    tint: 'bg-cyan-50/95 border-cyan-200/80 dark:bg-cyan-950/60 dark:border-cyan-800/60',
    iconColor: 'text-cyan-700 dark:text-cyan-300',
    imageUrl: SERVICE_IMAGE_PATHS.automotiveShade,
    imageCropClass: 'object-[38%_28%] scale-[1.2] origin-[38%_28%]',
  },
  {
    id: 'air_conditioning',
    label: 'Air Conditioning',
    categoryId: 'cat_electrical',
    keywords: ['air conditioning', 'hvac'],
    tint: 'bg-sky-50/95 border-sky-200/80 dark:bg-sky-950/60 dark:border-sky-800/60',
    iconColor: 'text-[#00A8E8] dark:text-cyan-300',
    imageUrl: SERVICE_IMAGE_PATHS.airConditioning,
    imageCropClass: 'object-[52%_26%] scale-[1.45] origin-[52%_26%]',
  },
];

export function matchesTileService(tile: ServiceTile, service: ServiceItem): boolean {
  if (tile.matchWholeCategory && service.categoryId === tile.categoryId) return true;
  const hay = `${service.name} ${service.description}`.toLowerCase();
  return tile.keywords.some((kw) => hay.includes(kw));
}

export function matchesTileProduct(tile: ServiceTile, product: ProductItem): boolean {
  if (tile.matchWholeCategory && product.categoryId === tile.categoryId) return true;
  const hay = `${product.name} ${product.description}`.toLowerCase();
  return tile.keywords.some((kw) => hay.includes(kw));
}
