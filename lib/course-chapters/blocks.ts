import type { ProcedureBlock } from "../types";

// Block builders mapping 1:1 to ProcedureBlock from the procedure system
export const blockText = (
  id: string,
  en: string,
  es: string,
): ProcedureBlock => ({
  id,
  kind: "text",
  body: { en, es },
});

export const blockHeading = (
  id: string,
  level: 1 | 2 | 3,
  en: string,
  es: string,
): ProcedureBlock => ({
  id,
  kind: "heading",
  level,
  text: { en, es },
});

export const blockWarning = (
  id: string,
  severity: "warn" | "tip" | "alt" | "equip" | "allergen",
  en: string,
  es: string,
): ProcedureBlock => ({
  id,
  kind: "warning",
  severity,
  body: { en, es },
});

export const blockTable = (
  id: string,
  headers: { en: string; es: string }[],
  rows: { en: string; es: string }[][],
): ProcedureBlock => ({
  id,
  kind: "table",
  headers,
  rows,
});

export const blockImage = (
  id: string,
  src: string,
  alt: { en: string; es: string },
  caption?: { en: string; es: string },
): ProcedureBlock => ({
  id,
  kind: "image",
  src,
  alt,
  caption,
  hint: "photo",
});

export const blockVideo = (
  id: string,
  src: string,
  caption?: { en: string; es: string },
): ProcedureBlock => ({
  id,
  kind: "video",
  src,
  caption,
});

export const blockIngredients = (
  id: string,
  ingredients: {
    name: string;
    amounts: string[];
    unit?: string;
    allergen?: boolean;
  }[],
  allergenSummary?: { en: string; es: string },
  yieldItems?: {
    label: string;
    value: string;
    unit?: string;
    scales?: boolean;
  }[],
): ProcedureBlock => ({
  id,
  kind: "ingredients",
  factors: [1],
  yieldItems: yieldItems ?? [
    { label: "Batch weight", value: "350", unit: "g" },
    { label: "Portions", value: "1", unit: "order" },
    { label: "Portion size", value: "1", unit: "plate" },
    { label: "Cook time", value: "15", unit: "mins" },
  ],
  ingredients: ingredients.map((i) => ({
    name: i.name,
    amounts: i.amounts,
    unit: i.unit,
    allergen: i.allergen,
  })),
  allergen: allergenSummary
    ? {
        summary: allergenSummary.en,
        detail: allergenSummary.en,
        selectedAllergens: ["Crustaceans / Shellfish"],
      }
    : undefined,
});

export const blockMethod = (
  id: string,
  steps: { en: string; es: string; critical?: boolean }[],
): ProcedureBlock => ({
  id,
  kind: "method",
  steps: steps.map((s, idx) => ({
    id: `step-${idx + 1}`,
    body: { en: s.en, es: s.es },
    critical: s.critical,
  })),
});

/**
 * Full procedure blocks for "Shrimp Ceviche Verde / Roja"
 * Directly mirrors the procedure at /admin/library/shrimp-ceviche-verde-roja-2
 */
export const shrimpCevicheBlocks: ProcedureBlock[] = [
  blockHeading(
    "shrimp-head-1",
    1,
    "Shrimp Ceviche Verde / Roja",
    "Ceviche Verde / Roja de Camarones",
  ),
  blockText(
    "shrimp-info-1",
    "Recipe Information\nCategory: Recipes � Type: Ceviche � Yield: 1 order � Serving: 1 plate (chilled curved plate)\n\nFollow the recipe for Shrimp Ceviche Verde / Roja carefully.",
    "Informaci�n de la Receta\nCategor�a: Recetas � Tipo: Ceviche � Rendimiento: 1 orden � Porci�n: 1 plato (plato curvado fr�o)\n\nSiga la receta de Ceviche Verde / Roja de Camarones con cuidado.",
  ),
  blockWarning(
    "shrimp-allergen-1",
    "allergen",
    "Allergen Notice: Contains Crustaceans / Shellfish (Prepared Shrimp). Never cross-contaminate prep bowls, cutting boards, or utensils with non-shellfish tickets.",
    "Aviso de al�rgenos: Contiene crust�ceos / mariscos (camar�n preparado). Nunca contamine tazones, tablas o utensilios de preparaci�n con comandas sin mariscos.",
  ),
  blockIngredients(
    "shrimp-ing-1",
    [
      {
        name: "Prepared shrimp",
        amounts: ["1"],
        unit: "container",
        allergen: true,
      },
      { name: "Sliced cucumber", amounts: ["1"], unit: "handful" },
      { name: "Diced white onion", amounts: ["2�"], unit: "spoonfuls" },
      { name: "Cut tomatillo", amounts: ["3�4"], unit: "pieces" },
      { name: "Lime juice", amounts: ["4�5"], unit: "tablespoons" },
      { name: "Ceviche Verde sauce", amounts: ["As needed"] },
      { name: "Salt", amounts: ["�"], unit: "tablespoon" },
      { name: "Avocado", amounts: ["�"], unit: "avocado" },
      { name: "Virgin olive oil", amounts: ["As needed"] },
      { name: "Red onion", amounts: ["A few"], unit: "slices" },
      { name: "Cilantro", amounts: ["A few"], unit: "pieces" },
    ],
    {
      en: "Shellfish / Shrimp allergen alert",
      es: "Alerta de al�rgenos: mariscos / camar�n",
    },
  ),
  blockWarning(
    "shrimp-tip-1",
    "tip",
    "Always taste the ceviche before plating. If salt or lime is too strong, add a small amount of Ceviche Verde sauce to rebalance the mixture.",
    "Siempre pruebe el ceviche antes de emplatar. Si la sal o la lima est�n muy fuertes, agregue una peque�a cantidad de salsa Ceviche Verde para reequilibrar la mezcla.",
  ),
  blockMethod("shrimp-method-1", [
    {
      en: "Use a large mixing bowl to prepare the ceviche.",
      es: "Use un taz�n grande para preparar el ceviche.",
    },
    {
      en: "Transfer 1 prepared container of shrimp from Prep into the mixing bowl.",
      es: "Transfiera 1 contenedor preparado de camarones de la preparaci�n al taz�n.",
    },
    {
      en: "Add 1 handful of sliced cucumber.",
      es: "Agregue 1 pu�ado de pepino en rodajas.",
    },
    {
      en: "Add 2� spoonfuls of diced white onion.",
      es: "Agregue 2� cucharadas de cebolla blanca picada.",
    },
    {
      en: "Add 3�4 pieces of cut tomatillo.",
      es: "Agregue 3�4 piezas de tomatillo cortado.",
    },
    {
      en: "Add approximately 4�5 tablespoons of lime juice.",
      es: "Agregue aproximadamente 4�5 cucharadas de jugo de lima.",
    },
    {
      en: "Add enough Ceviche Verde sauce to evenly coat all ingredients.",
      es: "Agregue suficiente salsa Ceviche Verde para cubrir uniformemente todos los ingredientes.",
    },
    {
      en: "Add approximately � tablespoon of salt.",
      es: "Agregue aproximadamente � cucharada de sal.",
    },
    {
      en: "Using a spoon, gently mix all ingredients until the shrimp and vegetables are evenly coated with the sauce, lime juice, and seasoning.",
      es: "Usando una cuchara, mezcle suavemente todos los ingredientes hasta que los camarones y las verduras est�n cubiertos uniformemente con la salsa, el jugo de lima y el condimento.",
    },
    {
      en: "Taste the mixture and check the balance of salt, lime, and Ceviche Verde sauce.",
      es: "Pruebe la mezcla y verifique el equilibrio de sal, lima y salsa Ceviche Verde.",
      critical: true,
    },
    {
      en: "If the salt or lime is too strong, add a small amount of Ceviche Verde sauce to rebalance the mixture.",
      es: "Si la sal o la lima son demasiado fuertes, agregue una peque�a cantidad de salsa Ceviche Verde para reequilibrar la mezcla.",
    },
    {
      en: "If the salt level is too low, add a small amount of salt.",
      es: "Si el nivel de sal es demasiado bajo, agregue una peque�a cantidad de sal.",
    },
    {
      en: "If additional acidity is needed, add a small amount of lime juice.",
      es: "Si se necesita m�s acidez, agregue una peque�a cantidad de jugo de lima.",
    },
    {
      en: "Mix thoroughly and taste again after making any adjustment.",
      es: "Mezcle bien y pruebe nuevamente despu�s de hacer cualquier ajuste.",
    },
    {
      en: "The measurements above provide a starting standard. With experience, develop a feel for the correct amount of each ingredient needed to achieve the proper balance.",
      es: "Las medidas anteriores proporcionan un est�ndar inicial. Con la experiencia, desarrolle una sensaci�n de la cantidad correcta para lograr el equilibrio adecuado.",
    },
    {
      en: "Always taste the ceviche before plating.",
      es: "Siempre pruebe el ceviche antes de emplatar.",
      critical: true,
    },
    {
      en: "Use one of the curved plates stored in the cooler underneath the main GM station.",
      es: "Use uno de los platos curvados almacenados en el refrigerador debajo de la estaci�n principal de GM.",
    },
    {
      en: "Cut an avocado in half. Take one half and cut it in half again. Cut once more to create two small avocado slices.",
      es: "Corte un aguacate por la mitad. Tome una mitad y c�rtela por la mitad nuevamente. Corte una vez m�s para crear dos peque�as rodajas de aguacate.",
    },
    {
      en: "Place the two avocado slices together at the corner of the curved plate.",
      es: "Coloque las dos rodajas de aguacate juntas en la esquina del plato curvado.",
    },
    {
      en: "Using a gloved hand or spoon, transfer the ceviche from the mixing bowl onto the plate.",
      es: "Usando una mano con guante o una cuchara, transfiera el ceviche del taz�n al plato.",
    },
    {
      en: "Build the ceviche upward rather than spreading it flat, creating a compact, mountain-like shape.",
      es: "Construya el ceviche hacia arriba en lugar de extenderlo plano, creando una forma compacta, similar a una monta�a.",
    },
    {
      en: "Lightly drizzle virgin olive oil over the plated ceviche.",
      es: "Roc�e ligeramente aceite de oliva virgen sobre el ceviche emplatado.",
    },
    {
      en: "Finish with a few slices of red onion and cilantro.",
      es: "Termine con unas rodajas de cebolla roja y cilantro.",
    },
    {
      en: "Arrange the garnish toward the top of the ceviche to create a clean, tower-like presentation.",
      es: "Coloque la guarnici�n hacia la parte superior del ceviche para crear una presentaci�n limpia y similar a una torre.",
    },
    {
      en: "Before sending the dish to Expo, confirm height, shape, even coating, clean plate edge, and no pooling sauce.",
      es: "Antes de enviar a Expo, confirme altura, forma, cobertura uniforme, borde limpio y sin charcos de salsa.",
      critical: true,
    },
    {
      en: "Hand the completed dish to the Expo Chef for the final quality check and service.",
      es: "Entregue el plato terminado al Chef de Expo para la verificaci�n final de calidad y servicio.",
    },
  ]),
];
