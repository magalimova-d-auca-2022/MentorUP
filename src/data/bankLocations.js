// Location IDs also serve as the branch keys in employee records.
// City coordinates position the city marker, not individual offices.
const office = (id, ru, en, addressRu, addressEn, type = 'branch', note = null) =>
  ({ id, name: { ru, en }, address: { ru: addressRu, en: addressEn }, type, note });

export const bankCities = [
  { name: 'Bishkek', region: 'Бишкек', coordinates: [42.8746, 74.5698], locations: [
    office('DemirBank-Head Office', 'Головной офис', 'Head Office', 'проспект Чуй, 245', 'Chuy Avenue, 245', 'head'),
    office('DemirBank-Chuy 304', 'Точка · Чуй, 304', 'Office · Chuy 304', 'проспект Чуй, 304', 'Chuy Avenue, 304', 'office', 'Адрес и тип требуют подтверждения.'),
    office('DemirBank-Tsum Branch', 'ЦУМ', 'TSUM', 'проспект Чуй, 96', 'Chuy Avenue, 96', 'branch'),
    office('DemirBank-Ankara 288', 'Точка · Анкара, 288', 'Office · Ankara 288', 'ул. Анкара, 288', 'Ankara Street, 288', 'office', 'Адрес и тип требуют подтверждения.'),
    office('DemirBank-Manas Branch', 'Манас', 'Manas', 'ул. Исы Ахунбаева, 187', 'Isa Akhunbaev Street, 187', 'branch', 'В исходном списке указан 187/2.'),
    office('DemirBank-Beishenalieva Branch', 'Бейшеналиева', 'Beishenalieva', 'ул. Бейшеналиевой, 33', 'Beishenalieva Street, 33', 'branch'),
    office('DemirBank-Center Branch', 'Центр', 'Center', 'ул. Боконбаева, 104а', 'Bokonbaev Street, 104A', 'branch'),
    office('DemirBank-Yuzhny Branch', 'Южный · Ала-Арча', 'Yuzhny · Ala-Archa', 'проспект Чынгыза Айтматова, 299В, ТРЦ «Ала-Арча»', 'Chyngyz Aitmatov Avenue, 299V, Ala-Archa mall', 'branch', 'В исходном списке указан 163.'),
    office('DemirBank-Beta 2', 'Бета 2', 'Beta 2', 'Beta Stores 2, ул. Юнусалиева, 177/2', 'Beta Stores 2, Yunusaliev Street, 177/2', 'savings'),
    office('DemirBank-Bishkek Park', 'Bishkek Park', 'Bishkek Park', 'Bishkek Park, ул. Киевская, 148', 'Bishkek Park, Kievskaya Street, 148', 'savings'),
    office('DemirBank-Dordoy Plaza 2', 'Дордой Плаза 2', 'Dordoy Plaza 2', 'ул. Ибраимова, 115', 'Ibraimov Street, 115', 'savings', 'В исходном списке указан проспект Чуй, 296.'),
    office('DemirBank-Tommi Mall', 'Tommi Mall', 'Tommi Mall', 'ул. Аалы Токомбаева, 21/1Б', 'Aaly Tokombaev Street, 21/1B', 'savings', 'В исходном списке указан дом 172.'),
    office('DemirBank-Asia Mall', 'Asia Mall', 'Asia Mall', 'проспект Айтматова, 3', 'Aitmatov Avenue, 3', 'savings'),
    // Existing location retained for existing employee records.
    office('DemirBank-Gorky Branch', 'Горький', 'Gorky', 'ул. Тыныстанова, 105', 'Tynystanov Street, 105'),
  ] },
  { name: 'Osh', region: 'Ошская область', coordinates: [40.5283, 72.7985], locations: [
    office('DemirBank-Osh-Datka Branch', 'Ош-Датка', 'Osh-Datka', 'ул. Раззакова, 44Б', 'Razzakov Street, 44B'),
    office('DemirBank-Osh Branch', 'Ош', 'Osh', 'ул. Курманжан Датка, 180а', 'Kurmanjan Datka Street, 180A'),
    office('DemirBank-Osh Razzakov 19', 'Точка · Раззакова, 19в', 'Office · Razzakov 19V', 'ул. Раззакова, 19в', 'Razzakov Street, 19V', 'office', 'Адрес и тип требуют подтверждения.'),
  ] },
  { name: 'Jalal-Abad', region: 'Джалал-Абадская область', coordinates: [40.9333, 73.0], locations: [
    office('DemirBank-Jalal-Abad Branch', 'Джалал-Абад', 'Jalal-Abad', 'ул. Эркиндик, 17Б', 'Erkindik Street, 17B', 'branch', 'В исходном списке указан дом 24/1.'),
  ] },
  { name: 'Karakol', region: 'Иссык-Кульская область', coordinates: [42.4907, 78.3936], locations: [
    office('DemirBank-Karakol Branch', 'Каракол', 'Karakol', 'ул. Гебзе, 124', 'Gebze Street, 124'),
  ] },
  { name: 'Cholpon-Ata', region: 'Иссык-Кульская область', coordinates: [42.6494, 77.0823], locations: [
    office('Cholpon-Ata Savings Office', 'Чолпон-Ата', 'Cholpon-Ata', 'ул. Советская, 75', 'Sovetskaya Street, 75', 'savings'),
  ] },
  { name: 'Naryn', region: 'Нарынская область', coordinates: [41.4287, 75.9911], locations: [
    office('DemirBank-Naryn Branch', 'Нарын', 'Naryn', 'ул. Токтосунова, 24', 'Toktosunov Street, 24', 'branch', 'В исходном списке указан адрес ул. Ленина, 43/2.'),
  ] },
  { name: 'Talas', region: 'Таласская область', coordinates: [42.5228, 72.2427], locations: [
    office('DemirBank-Talas Branch', 'Талас', 'Talas', 'ул. Койчукулова, 187', 'Koychukulov Street, 187'),
  ] },
  { name: 'Kyzyl-Kiya', region: 'Баткенская область', coordinates: [40.26, 72.13], locations: [
    office('DemirBank-Kyzyl-Kiya Branch', 'Кызыл-Кия', 'Kyzyl-Kiya', 'ул. Асаналиева, б/н', 'Asanaliev Street, no number'),
  ] },
];

export const bankLocations = bankCities.flatMap(city => city.locations.map(location => ({ ...location, city: city.name, region: city.region })));
const normalize = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').toLowerCase() : '';
export function bankLocation(value) {
  const key = normalize(value);
  if (!key) return null;
  const matches = bankLocations.filter(location => [location.id, location.name.ru, location.name.en]
    .some(label => normalize(label) === key));
  return matches.length === 1 ? matches[0] : null;
}
export function canonicalBranchId(value) {
  return bankLocation(value)?.id.toLowerCase() || normalize(value);
}
export function branchLabel(id, language = 'ru') {
  return bankLocation(id)?.name[language] || id || '';
}
