// What the cellar of the layouts' pages holds.
const names = [
  ["Comté", "Jura"],
  ["Beaufort", "Savoie"],
  ["Reblochon", "Haute-Savoie"],
  ["Roquefort", "Aveyron"],
  ["Brie de Meaux", "Seine-et-Marne"],
  ["Camembert", "Normandie"],
  ["Munster", "Vosges"],
  ["Morbier", "Jura"],
  ["Cantal", "Auvergne"],
  ["Saint-Nectaire", "Auvergne"],
  ["Ossau-Iraty", "Pays Basque"],
  ["Époisses", "Bourgogne"],
  ["Mimolette", "Nord"],
  ["Tomme de Savoie", "Savoie"],
  ["Banon", "Provence"],
  ["Langres", "Champagne"],
  ["Maroilles", "Nord"],
  ["Pont-l'Évêque", "Normandie"],
  ["Livarot", "Normandie"],
  ["Abondance", "Haute-Savoie"],
  ["Laguiole", "Aubrac"],
  ["Salers", "Auvergne"],
  ["Bleu d'Auvergne", "Auvergne"],
  ["Fourme d'Ambert", "Auvergne"],
] as const;

export const cheeses = names.map(([name, origin], index) => ({
  name,
  origin,
  stock: (index * 7 + 3) % 31,
}));
