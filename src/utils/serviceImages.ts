export const SERVICE_IMAGE_PATHS = {
  techRepair: '/src/assets/images/tech_repair_desk_1797064051573.jpg',
  motherboardRepair: '/src/assets/images/motherboard_repair_black_1797248476873.jpg',
  phoneRepair: '/src/assets/images/phone_repair_bench_1797249303045.jpg',
  softwareWorks: '/src/assets/images/software_works_1797248683619.jpg',
  businessLaptop: '/src/assets/images/business_laptop_pro_1797250121510.jpg',
  smartphone: '/src/assets/images/smartphone_product_1797246951691.jpg',
  solarElectrical: '/src/assets/images/solar_electrical_power_1797064051588.jpg',
  hybridInverter: '/src/assets/images/hybrid_solar_inverter_1797249750730.jpg',
  electricalInstall: '/src/assets/images/electrical_installation_black_1797248477634.jpg',
  electricalWorks: '/src/assets/images/electrical_works_black_1797248480471.jpg',
  perimeterSecurity: '/src/assets/images/perimeter_gate_security_1797064054520.jpg',
  automaticGate: '/src/assets/images/automatic_gate_motor_1797250120871.jpg',
  electricFencing: '/src/assets/images/electric_fencing_1797249301419.jpg',
  razorWire: '/src/assets/images/razor_wire_install_1797249302943.jpg',
  cybersecurity: '/src/assets/images/cybersecurity_network_black_1797248480225.jpg',
  burglarAlarm: '/src/assets/images/burglar_alarm_1797247962063.jpg',
  fireAlarm: '/src/assets/images/fire_alarm_system_1797249302594.jpg',
  abcExtinguisher: '/src/assets/images/abc_fire_extinguisher_1797249750459.jpg',
  vehicleExtinguisher: '/src/assets/images/vehicle_extinguisher_2kg_1797250121083.jpg',
  fireSafety: '/src/assets/images/fire_safety_equipment_1797064053841.jpg',
  automotiveShade: '/src/assets/images/automotive_car_shade_1797064052911.jpg',
  carBattery: '/src/assets/images/car_battery_75ah_1797249749635.jpg',
  airConditioning: '/src/assets/images/air_conditioning_unit_1797064053372.jpg',
  acDelivery: '/src/assets/images/ac_delivery_black_1797248477972.jpg',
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
    (explicitUrl.startsWith('/src/assets/images/') ||
      (Object.values(SERVICE_IMAGE_PATHS) as readonly string[]).includes(explicitUrl));

  if (explicitUrl && !isBuiltInSheet) {
    return { url: explicitUrl, cropClass: 'object-center' };
  }

  if (hay.includes('fire alarm') || (hay.includes('fire') && hay.includes('alarm'))) {
    return { url: SERVICE_IMAGE_PATHS.fireAlarm, cropClass: 'object-center' };
  }
  if ((hay.includes('abc') && hay.includes('extinguisher')) || hay.includes('dry powder')) {
    return { url: SERVICE_IMAGE_PATHS.abcExtinguisher, cropClass: 'object-center' };
  }
  if (
    (hay.includes('vehicle') || hay.includes('compact') || hay.includes('2kg')) &&
    hay.includes('extinguisher')
  ) {
    return { url: SERVICE_IMAGE_PATHS.vehicleExtinguisher, cropClass: 'object-center' };
  }
  if (hay.includes('fire') || hay.includes('extinguisher')) {
    return { url: SERVICE_IMAGE_PATHS.fireSafety, cropClass: 'object-center' };
  }
  if (
    (hay.includes('air conditioning') || hay.includes('hvac') || /\bac\b/.test(hay)) &&
    hay.includes('deliver')
  ) {
    return {
      url: SERVICE_IMAGE_PATHS.acDelivery,
      cropClass: 'object-center',
    };
  }
  if (hay.includes('air conditioning') || hay.includes('hvac')) {
    return {
      url: SERVICE_IMAGE_PATHS.airConditioning,
      cropClass: 'object-[52%_22%] scale-[2.5] origin-[52%_22%]',
    };
  }
  if (hay.includes('battery') || hay.includes('batteries')) {
    return {
      url: SERVICE_IMAGE_PATHS.carBattery,
      cropClass: 'object-center',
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
      url: SERVICE_IMAGE_PATHS.electricFencing,
      cropClass: 'object-center',
    };
  }
  if (hay.includes('razor')) {
    return {
      url: SERVICE_IMAGE_PATHS.razorWire,
      cropClass: 'object-[50%_45%]',
    };
  }
  if (hay.includes('automatic gate') || hay.includes('gate')) {
    return {
      url: SERVICE_IMAGE_PATHS.automaticGate,
      cropClass: 'object-center',
    };
  }
  if (hay.includes('burglar') || hay.includes('alarm')) {
    return {
      url: SERVICE_IMAGE_PATHS.burglarAlarm,
      cropClass: 'object-center',
    };
  }
  if (hay.includes('cyber')) {
    return { url: SERVICE_IMAGE_PATHS.cybersecurity, cropClass: 'object-center' };
  }
  if (hay.includes('security')) {
    return { url: SERVICE_IMAGE_PATHS.perimeterSecurity, cropClass: 'object-center' };
  }
  if (hay.includes('inverter')) {
    return {
      url: SERVICE_IMAGE_PATHS.hybridInverter,
      cropClass: 'object-center',
    };
  }
  if (hay.includes('solar')) {
    return {
      url: SERVICE_IMAGE_PATHS.solarElectrical,
      cropClass: 'object-[28%_64%]',
    };
  }
  if (hay.includes('electrical') && hay.includes('install')) {
    return {
      url: SERVICE_IMAGE_PATHS.electricalInstall,
      cropClass: 'object-center',
    };
  }
  if (hay.includes('electrical') && hay.includes('work')) {
    return {
      url: SERVICE_IMAGE_PATHS.electricalWorks,
      cropClass: 'object-center',
    };
  }
  if (hay.includes('electrical')) {
    return {
      url: SERVICE_IMAGE_PATHS.electricalWorks,
      cropClass: 'object-center',
    };
  }
  if (hay.includes('phone') && hay.includes('repair')) {
    return {
      url: SERVICE_IMAGE_PATHS.phoneRepair,
      cropClass: 'object-[50%_62%]',
    };
  }
  if (hay.includes('phone') || hay.includes('smartphone')) {
    return {
      url: SERVICE_IMAGE_PATHS.smartphone,
      cropClass: 'object-center',
    };
  }
  if (hay.includes('software')) {
    return {
      url: SERVICE_IMAGE_PATHS.softwareWorks,
      cropClass: 'object-[50%_45%]',
    };
  }
  if (hay.includes('repair')) {
    return {
      url: SERVICE_IMAGE_PATHS.motherboardRepair,
      cropClass: 'object-center',
    };
  }
  if (hay.includes('computer') || hay.includes('laptop')) {
    return { url: SERVICE_IMAGE_PATHS.businessLaptop, cropClass: 'object-center' };
  }
  if (hay.includes('tech')) {
    return { url: SERVICE_IMAGE_PATHS.techRepair, cropClass: 'object-center' };
  }

  return { url: SERVICE_IMAGE_PATHS.techRepair, cropClass: 'object-center' };
}
