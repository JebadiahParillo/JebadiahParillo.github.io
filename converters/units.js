// Unit tables. `factor` is how many of the category's base unit one unit is.
// Units that don't scale from zero (temperature, L/100 km) give `to` and `from` functions instead.
const u = (id, label, symbol, factor) => ({ id, label, symbol, factor });
const fn = (id, label, symbol, to, from) => ({ id, label, symbol, to, from });

const IN = 0.0254, FT = 0.3048, MI = 1609.344, LB = 0.45359237, G0 = 9.80665;
const LBF = LB * G0, GAL = 3.785411784, IGAL = 4.54609, PSI = LBF / IN ** 2;
const MPG = MI / 1000 / GAL, IMPG = MI / 1000 / IGAL;

export const CATEGORIES = [
  { id: 'length', label: 'length', pair: ['in', 'mm'], units: [
    u('um', 'micrometers', 'µm', 1e-6), u('mm', 'millimeters', 'mm', 1e-3), u('cm', 'centimeters', 'cm', 1e-2), u('m', 'meters', 'm', 1), u('km', 'kilometers', 'km', 1e3),
    u('mil', 'mils (thou)', 'mil', IN / 1e3), u('in', 'inches', 'in', IN), u('ft', 'feet', 'ft', FT), u('yd', 'yards', 'yd', 3 * FT), u('mi', 'miles', 'mi', MI), u('nmi', 'nautical miles', 'nmi', 1852)] },
  { id: 'area', label: 'area', pair: ['ft2', 'm2'], units: [
    u('mm2', 'square millimeters', 'mm²', 1e-6), u('cm2', 'square centimeters', 'cm²', 1e-4), u('m2', 'square meters', 'm²', 1), u('ha', 'hectares', 'ha', 1e4), u('km2', 'square kilometers', 'km²', 1e6),
    u('in2', 'square inches', 'in²', IN ** 2), u('ft2', 'square feet', 'ft²', FT ** 2), u('yd2', 'square yards', 'yd²', 9 * FT ** 2), u('acre', 'acres', 'ac', 4046.8564224), u('mi2', 'square miles', 'mi²', MI ** 2)] },
  { id: 'volume', label: 'volume', pair: ['gal', 'l'], units: [
    u('ml', 'milliliters', 'mL', 1e-3), u('l', 'liters', 'L', 1), u('m3', 'cubic meters', 'm³', 1e3), u('tsp', 'teaspoons (US)', 'tsp', GAL / 768), u('tbsp', 'tablespoons (US)', 'tbsp', GAL / 256),
    u('floz', 'fluid ounces (US)', 'fl oz', GAL / 128), u('cup', 'cups (US)', 'cup', GAL / 16), u('pt', 'pints (US)', 'pt', GAL / 8), u('qt', 'quarts (US)', 'qt', GAL / 4), u('gal', 'gallons (US)', 'gal', GAL),
    u('igal', 'gallons (imperial)', 'imp gal', IGAL), u('in3', 'cubic inches', 'in³', IN ** 3 * 1e3), u('ft3', 'cubic feet', 'ft³', FT ** 3 * 1e3), u('yd3', 'cubic yards', 'yd³', 27 * FT ** 3 * 1e3)] },
  { id: 'mass', label: 'mass', pair: ['lb', 'kg'], units: [
    u('mg', 'milligrams', 'mg', 1e-6), u('g', 'grams', 'g', 1e-3), u('kg', 'kilograms', 'kg', 1), u('t', 'metric tons', 't', 1e3),
    u('oz', 'ounces', 'oz', LB / 16), u('lb', 'pounds', 'lb', LB), u('st', 'stone', 'st', 14 * LB), u('ton', 'short tons (US)', 'ton', 2000 * LB), u('lton', 'long tons (UK)', 'long ton', 2240 * LB)] },
  { id: 'temperature', label: 'temperature', pair: ['f', 'c'], units: [
    fn('c', 'Celsius', '°C', v => v + 273.15, k => k - 273.15), fn('f', 'Fahrenheit', '°F', v => (v + 459.67) / 1.8, k => k * 1.8 - 459.67),
    u('k', 'kelvin', 'K', 1), u('r', 'Rankine', '°R', 1 / 1.8)] },
  { id: 'speed', label: 'speed', pair: ['mph', 'kmh'], units: [
    u('mms', 'millimeters per second', 'mm/s', 1e-3), u('ms', 'meters per second', 'm/s', 1), u('kmh', 'kilometers per hour', 'km/h', 1 / 3.6), u('ins', 'inches per second', 'in/s', IN),
    u('fps', 'feet per second', 'ft/s', FT), u('fpm', 'feet per minute', 'ft/min', FT / 60), u('mph', 'miles per hour', 'mph', MI / 3600), u('kn', 'knots', 'kn', 1852 / 3600)] },
  { id: 'time', label: 'time', pair: ['h', 's'], units: [
    u('us', 'microseconds', 'µs', 1e-6), u('ms', 'milliseconds', 'ms', 1e-3), u('s', 'seconds', 's', 1), u('min', 'minutes', 'min', 60), u('h', 'hours', 'h', 3600),
    u('day', 'days', 'd', 86400), u('wk', 'weeks', 'wk', 604800), u('yr', 'years (365.25 days)', 'yr', 31557600)] },
  { id: 'force', label: 'force', pair: ['lbf', 'n'], units: [
    u('n', 'newtons', 'N', 1), u('kn', 'kilonewtons', 'kN', 1e3), u('gf', 'grams-force', 'gf', G0 / 1e3), u('kgf', 'kilograms-force', 'kgf', G0), u('ozf', 'ounces-force', 'ozf', LBF / 16), u('lbf', 'pounds-force', 'lbf', LBF), u('kip', 'kips', 'kip', LBF * 1e3)] },
  { id: 'torque', label: 'torque', pair: ['lbft', 'nm'], units: [
    u('nm', 'newton-meters', 'N·m', 1), u('ncm', 'newton-centimeters', 'N·cm', 1e-2), u('kgfcm', 'kilogram-force centimeters', 'kgf·cm', G0 / 100), u('ozin', 'ounce-force inches', 'ozf·in', LBF * IN / 16), u('lbin', 'pound-force inches', 'lbf·in', LBF * IN), u('lbft', 'pound-force feet', 'lbf·ft', LBF * FT)] },
  { id: 'pressure', label: 'pressure', pair: ['psi', 'bar'], units: [
    u('pa', 'pascals', 'Pa', 1), u('kpa', 'kilopascals', 'kPa', 1e3), u('mpa', 'megapascals', 'MPa', 1e6), u('mbar', 'millibars', 'mbar', 100), u('bar', 'bar', 'bar', 1e5), u('atm', 'atmospheres', 'atm', 101325),
    u('psi', 'pounds per square inch', 'psi', PSI), u('mmhg', 'millimeters of mercury', 'mmHg', 133.322387415), u('inhg', 'inches of mercury', 'inHg', 133.322387415 * 25.4), u('inh2o', 'inches of water', 'inH₂O', 249.08891)] },
  { id: 'energy', label: 'energy', pair: ['kwh', 'j'], units: [
    u('j', 'joules', 'J', 1), u('kj', 'kilojoules', 'kJ', 1e3), u('wh', 'watt-hours', 'Wh', 3600), u('kwh', 'kilowatt-hours', 'kWh', 3.6e6), u('cal', 'calories', 'cal', 4.184), u('kcal', 'kilocalories', 'kcal', 4184),
    u('btu', 'British thermal units', 'BTU', 1055.05585262), u('ftlb', 'foot-pounds', 'ft·lbf', LBF * FT)] },
  { id: 'power', label: 'power', pair: ['hp', 'kw'], units: [
    u('w', 'watts', 'W', 1), u('kw', 'kilowatts', 'kW', 1e3), u('mw', 'megawatts', 'MW', 1e6), u('hp', 'horsepower (mechanical)', 'hp', 550 * LBF * FT), u('ehp', 'horsepower (electric motor)', 'hp(E)', 746), u('ps', 'horsepower (metric)', 'PS', 75 * G0),
    u('btuh', 'BTU per hour', 'BTU/h', 1055.05585262 / 3600), u('ton', 'tons of refrigeration', 'TR', 12000 * 1055.05585262 / 3600)] },
  { id: 'rotation', label: 'rotation', pair: ['rpm', 'rads'], units: [
    u('hz', 'hertz (turns per second)', 'Hz', 1), u('rpm', 'turns per minute', 'rpm', 1 / 60), u('rads', 'radians per second', 'rad/s', 1 / (2 * Math.PI)), u('degs', 'degrees per second', '°/s', 1 / 360)] },
  { id: 'angle', label: 'angle', pair: ['deg', 'rad'], units: [
    u('deg', 'degrees', '°', Math.PI / 180), u('rad', 'radians', 'rad', 1), u('grad', 'gradians', 'gon', Math.PI / 200), u('arcmin', 'arcminutes', '′', Math.PI / 10800), u('arcsec', 'arcseconds', '″', Math.PI / 648000), u('turn', 'turns', 'turn', 2 * Math.PI)] },
  { id: 'data', label: 'data size', pair: ['gib', 'gb'], units: [
    u('bit', 'bits', 'bit', 1 / 8), u('byte', 'bytes', 'B', 1), u('kb', 'kilobytes', 'kB', 1e3), u('mb', 'megabytes', 'MB', 1e6), u('gb', 'gigabytes', 'GB', 1e9), u('tb', 'terabytes', 'TB', 1e12),
    u('kib', 'kibibytes', 'KiB', 1024), u('mib', 'mebibytes', 'MiB', 1024 ** 2), u('gib', 'gibibytes', 'GiB', 1024 ** 3), u('tib', 'tebibytes', 'TiB', 1024 ** 4), u('mbit', 'megabits', 'Mbit', 1e6 / 8), u('gbit', 'gigabits', 'Gbit', 1e9 / 8)] },
  { id: 'flow', label: 'flow', pair: ['gpm', 'lpm'], units: [
    u('lps', 'liters per second', 'L/s', 60), u('lpm', 'liters per minute', 'L/min', 1), u('m3h', 'cubic meters per hour', 'm³/h', 1000 / 60), u('gpm', 'gallons per minute (US)', 'gpm', GAL), u('cfm', 'cubic feet per minute', 'cfm', FT ** 3 * 1e3)] },
  { id: 'fuel', label: 'fuel economy', pair: ['mpg', 'l100'], units: [
    u('kml', 'kilometers per liter', 'km/L', 1), u('mpg', 'miles per gallon (US)', 'mpg', MPG), u('impg', 'miles per gallon (imperial)', 'mpg imp', IMPG), fn('l100', 'liters per 100 km', 'L/100 km', v => 100 / v, k => 100 / k)] },
];

export function convertUnit(value, from, to, category) {
  const units = CATEGORIES.find(c => c.id === category).units;
  const a = units.find(x => x.id === from), b = units.find(x => x.id === to);
  if (a === b) return value;
  const base = a.to ? a.to(value) : value * a.factor;
  const out = b.from ? b.from(base) : base / b.factor;
  // Subtracting 273.15 leaves dust where the answer is zero.
  return category === 'temperature' && Math.abs(out) < 1e-9 ? 0 : out;
}

// Whole numbers print in full; the rest get ten significant digits, which hides floating point noise.
export function formatNumber(n) {
  if (Number.isSafeInteger(n)) return String(n);
  return Number.isFinite(n) ? String(Number(n.toPrecision(10))) : '–';
}
