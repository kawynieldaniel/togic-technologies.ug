export const SERVICE_IMAGE_PATHS = {
  techRepair: '/src/assets/images/tech_repair_desk_1797064051573.jpg',
  solarElectrical: '/src/assets/images/solar_electrical_power_1797064051588.jpg',
  perimeterSecurity: '/src/assets/images/perimeter_gate_security_1797064054520.jpg',
  fireSafety: '/src/assets/images/fire_safety_equipment_1797064053841.jpg',
  automotiveShade: '/src/assets/images/automotive_car_shade_1797064052911.jpg',
  airConditioning: '/src/assets/images/air_conditioning_unit_1797064053372.jpg',
} as const;

export interface ResolvedVisual {
  url: string;
  cropClass: string;
}

export function resolveCatalogVisual(
  title: string,
  categoryName: string,
  explicitUrl?: string
): ResolvedVisual {
  const hay = `${title} ${categoryName}`.toLowerCase();
  const isBuiltInSheet =
    !!explicitUrl &&
    (Object.values(SERVICE_IMAGE_PATHS) as readonly string[]).includes(explicitUrl);

  if (explicitUrl && !isBuiltInSheet) {
    return { url: explicitUrl, cropClass: 'object-center' };
  }

  if (hay.includes('fire') || hay.includes('extinguisher')) {
    return { url: SERVICE_IMAGE_PATHS.fireSafety, cropClass: 'object-center' };
  }
  if (hay.includes('air conditioning') || hay.includes('hvac')) {
    return {
      url: SERVICE_IMAGE_PATHS.airConditioning,
      cropClass: 'object-[52%_26%] scale-[1.25] origin-[52%_26%]',
    };
  }
  if (hay.includes('battery') || hay.includes('batteries')) {
    return {
      url: SERVICE_IMAGE_PATHS.automotiveShade,
      cropClass: 'object-[72%_82%] scale-[1.35] origin-[72%_82%]',
    };
  }
  if (hay.includes('car shade') || hay.includes('carport') || hay.includes('automotive')) {
    return {
      url: SERVICE_IMAGE_PATHS.automotiveShade,
      cropClass: 'object-[42%_34%]',
    };
  }
  if (hay.includes('electric fencing') || hay.includes('fence')) {
    return {
      url: SERVICE_IMAGE_PATHS.perimeterSecurity,
      cropClass: 'object-[45%_22%] scale-[1.25] origin-[45%_22%]',
    };
  }
  if (hay.includes('razor')) {
    return {
      url: SERVICE_IMAGE_PATHS.perimeterSecurity,
      cropClass: 'object-[58%_38%] scale-[1.35] origin-[58%_38%]',
    };
  }
  if (hay.includes('automatic gate') || hay.includes('gate')) {
    return {
      url: SERVICE_IMAGE_PATHS.perimeterSecurity,
      cropClass: 'object-[55%_66%]',
    };
  }
  if (hay.includes('burglar') || hay.includes('alarm')) {
    return {
      url: SERVICE_IMAGE_PATHS.perimeterSecurity,
      cropClass: 'object-[36%_45%] scale-[1.45] origin-[36%_45%]',
    };
  }
  if (hay.includes('security') || hay.includes('cyber')) {
    return { url: SERVICE_IMAGE_PATHS.perimeterSecurity, cropClass: 'object-center' };
  }
  if (hay.includes('solar') || hay.includes('inverter')) {
    return {
      url: SERVICE_IMAGE_PATHS.solarElectrical,
      cropClass: 'object-[28%_64%]',
    };
  }
  if (hay.includes('electrical')) {
    return {
      url: SERVICE_IMAGE_PATHS.solarElectrical,
      cropClass: 'object-[84%_45%] scale-[1.25] origin-[84%_45%]',
    };
  }
  if (hay.includes('phone') || hay.includes('smartphone')) {
    return {
      url: SERVICE_IMAGE_PATHS.techRepair,
      cropClass: 'object-[18%_58%] scale-[1.3] origin-[18%_58%]',
    };
  }
  if (hay.includes('software')) {
    return {
      url: SERVICE_IMAGE_PATHS.techRepair,
      cropClass: 'object-[52%_38%] scale-[1.35] origin-[52%_38%]',
    };
  }
  if (hay.includes('repair')) {
    return {
      url: SERVICE_IMAGE_PATHS.techRepair,
      cropClass: 'object-[78%_70%] scale-[1.25] origin-[78%_70%]',
    };
  }
  if (hay.includes('computer') || hay.includes('laptop') || hay.includes('tech')) {
    return { url: SERVICE_IMAGE_PATHS.techRepair, cropClass: 'object-center' };
  }

  return { url: SERVICE_IMAGE_PATHS.techRepair, cropClass: 'object-center' };
}
