import type { ProcedureBlock, ProcedureQuiz } from "../types";
import type { CourseChapterContentType } from "./model";
import {
  blockText,
  blockWarning,
  blockTable,
  blockVideo,
  shrimpCevicheBlocks,
} from "./blocks";

export interface ChapterDefinition {
  id: string;
  number: number;
  titleEn: string;
  titleEs: string;
  contentEn: string;
  contentEs: string;
  quizPassedTextEn?: string;
  quizPassedTextEs?: string;
  blocks?: ProcedureBlock[];
  previousBlocks?: ProcedureBlock[] | null;
  procedureId?: string;
  procedureSlug?: string;
  contentType?: CourseChapterContentType;
  estimatedMinutes?: number;
  quizId?: string;
  quiz?: ProcedureQuiz | null;
  minCorrectAnswers?: number;
  updatedAt?: string;
  contentRevision?: number;
}

export const COURSE_CHAPTER_REGISTRY: Record<
  string,
  {
    chapters: ChapterDefinition[];
    linkedProcedure?: {
      titleEn: string;
      titleEs: string;
      hrefSlug: string;
    };
  }
> = {
  // Orientation (course-004) - Matches reference specification
  "course-004": {
    chapters: [
      {
        id: "ch-welcome",
        number: 1,
        titleEn: "Welcome to Baysics",
        titleEs: "Bienvenido a Baysics",
        contentEn: "Guide and culture overview",
        contentEs: "Gu�a y resumen de cultura",
        quizPassedTextEn: "Quiz passed � 3 of 3 correct",
        quizPassedTextEs: "Cuestionario aprobado � 3 de 3 correctas",
        blocks: [
          blockText(
            "b-wlc-1",
            "Welcome to the Baysics family! Our kitchen is grounded in deep respect for Mexican culinary heritage, relentless cleanliness, and proud craftsmanship in every dish served.",
            "�Bienvenido a la familia Baysics! Nuestra cocina se basa en un profundo respeto por la herencia culinaria mexicana, la limpieza implacable y el orgullo por cada platillo servido.",
          ),
          blockWarning(
            "b-wlc-w1",
            "tip",
            "Your uniform is your professional armor. Always arrive in a clean pressed coat, certified slip-resistant shoes, and full hair restraint before stepping onto the line.",
            "Tu uniforme es tu armadura profesional. Llega siempre con filipina limpia, calzado antideslizante certificado y cabello recogido antes de entrar a la l�nea.",
          ),
          blockTable(
            "b-wlc-t1",
            [
              { en: "Phase", es: "Fase" },
              { en: "Standard Time", es: "Horario est�ndar" },
              { en: "Core Duty", es: "Deber principal" },
            ],
            [
              [
                { en: "Pre-Shift Arrival", es: "Llegada previa" },
                { en: "10 min before shift", es: "10 min antes del turno" },
                {
                  en: "Locker room check & wash hands",
                  es: "Casillero y lavado de manos",
                },
              ],
              [
                { en: "Line Briefing", es: "Junta de l�nea" },
                { en: "At shift start", es: "Al inicio del turno" },
                {
                  en: "Review 86 list, daily specials & stations",
                  es: "Revisar lista de agotados y especiales",
                },
              ],
              [
                { en: "Handover", es: "Entrega de turno" },
                { en: "At shift end", es: "Al final del turno" },
                {
                  en: "Restock station & sign off with Sous Chef",
                  es: "Resurtir estaci�n y firmar con Sous Chef",
                },
              ],
            ],
          ),
        ],
      },
      {
        id: "ch-kitchen-safety",
        number: 2,
        titleEn: "Kitchen safety and hygiene",
        titleEs: "Seguridad e higiene en cocina",
        contentEn: "Video, guide and quiz",
        contentEs: "Video, gu�a y cuestionario",
        blocks: [
          blockText(
            "b-safe-1",
            "Food safety is the foundation of customer trust. Maintaining strict temperature control, washing hands frequently, and eliminating cross-contact are mandatory on every station.",
            "La inocuidad Baysics es la base de la confianza del cliente. Mantener un estricto control de temperaturas, lavarse las manos frecuentemente y eliminar el contacto cruzado son obligatorios.",
          ),
          blockWarning(
            "b-safe-w1",
            "warn",
            "Gloves do not replace handwashing. You must ALWAYS wash hands vigorously with warm water and soap for 20 seconds before putting on a fresh pair of gloves.",
            "Los guantes no reemplazan el lavado de manos. SIEMPRE debes lavarte las manos con agua tibia y jab�n durante 20 segundos antes de colocarte guantes limpios.",
          ),
          blockTable(
            "b-safe-t1",
            [
              { en: "Area", es: "�rea" },
              { en: "Critical Limit", es: "L�mite cr�tico" },
              { en: "Action on Breach", es: "Acci�n correctiva" },
            ],
            [
              [
                { en: "Cold Station Line", es: "L�nea fr�a" },
                { en: "= 41�F (5�C)", es: "= 5�C (41�F)" },
                {
                  en: "Move to walk-in cooler immediately",
                  es: "Mover a c�mara frigor�fica de inmediato",
                },
              ],
              [
                { en: "Hot Holding Table", es: "Mesa caliente" },
                { en: "= 135�F (57�C)", es: "= 57�C (135�F)" },
                {
                  en: "Reheat to 165�F or discard",
                  es: "Recalentar a 74�C o desechar",
                },
              ],
            ],
          ),
        ],
      },
      {
        id: "ch-first-week",
        number: 3,
        titleEn: "Your first week",
        titleEs: "Tu primera semana",
        contentEn: "Expectations, uniform and conduct",
        contentEs: "Expectativas, uniforme y conducta",
        blocks: [
          blockText(
            "b-fw-1",
            "During your first week, you will shadow senior line cooks across tortillas, prep, and line service. Take notes on recipe proportions, station setup, and ticket timing.",
            "Durante tu primera semana, acompa�ar�s a cocineros experimentados en tortillas, producci�n y l�nea. Toma notas sobre proporciones de recetas y tiempos de comandas.",
          ),
          blockWarning(
            "b-fw-w1",
            "tip",
            "Never guess when in doubt about a ticket modification or allergy alert. Always stop and confirm with your Sous Chef or Line Lead.",
            "Nunca adivines ante una modificaci�n de comanda o alerta de alergia. Det�nte siempre y confirma con tu Sous Chef o L�der de L�nea.",
          ),
        ],
      },
    ],
    linkedProcedure: {
      titleEn: "Handwashing SOP",
      titleEs: "POE Lavado de manos",
      hrefSlug: "handwashing-glove-protocol",
    },
  },
  // Knife safety fundamentals (course-002)
  "course-002": {
    chapters: [
      {
        id: "ch-knife-grip",
        number: 1,
        titleEn: "Knife handling and pinch grip",
        titleEs: "Manejo del cuchillo y agarre de pinza",
        contentEn: "Video, technique, safety standard and linked procedure",
        contentEs:
          "Video, t�cnica, norma de seguridad y procedimiento vinculado",
        quizPassedTextEn: "Checklist completed",
        quizPassedTextEs: "Lista de verificaci�n completada",
        contentType: "checklist",
        estimatedMinutes: 4,
        blocks: [
          blockText(
            "b-grip-1",
            "Mastering the pinch grip gives you absolute directional control over the blade, prevents wrist strain during long prep shifts, and dramatically reduces accidental blade slipping on wet ingredients.",
            "Dominar el agarre de pinza te brinda un control direccional absoluto sobre la hoja, previene la fatiga de la mu�eca en turnos largos y reduce dr�sticamente el deslizamiento accidental sobre ingredientes h�medos.",
          ),
          blockVideo(
            "b-grip-v1",
            "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            {
              en: "Demonstration: Bolster Pinch & Guiding Claw (1:45 min)",
              es: "Demostraci�n: Agarre de pinza y garra protectora (1:45 min)",
            },
          ),
          blockWarning(
            "b-grip-w1",
            "tip",
            "Always place a damp towel or non-slip silicone mat directly under your cutting board. If your board shifts even 1 millimeter during prep, stop immediately and secure it.",
            "Coloca siempre un pa�o h�medo o tapete de silicona antideslizante directamente debajo de la tabla de corte. Si la tabla se mueve aunque sea 1 mil�metro, det�nte y aseg�rala.",
          ),
          blockTable(
            "b-grip-t1",
            [
              { en: "Hand", es: "Mano" },
              { en: "Standard Position", es: "Posici�n est�ndar" },
              { en: "Safety Function", es: "Funci�n de seguridad" },
            ],
            [
              [
                {
                  en: "Cutting Hand",
                  es: "Mano de corte",
                },
                {
                  en: "Thumb & index finger pinch bolster firmly",
                  es: "Pulgar e �ndice sujetan firmemente la virola",
                },
                {
                  en: "Provides blade balance & prevents twisting",
                  es: "Proporciona equilibrio y evita torceduras",
                },
              ],
              [
                {
                  en: "Guiding Hand",
                  es: "Mano gu�a",
                },
                {
                  en: "Fingers curled inward like a bear claw",
                  es: "Dedos doblados hacia adentro como garra",
                },
                {
                  en: "Knuckles rest against blade face; nails safe",
                  es: "Los nudillos tocan la hoja; u�as protegidas",
                },
              ],
              [
                {
                  en: "Cutting Stroke",
                  es: "Movimiento",
                },
                {
                  en: "Smooth rolling rock (locomotive motion)",
                  es: "Rodante suave hacia adelante y atr�s",
                },
                {
                  en: "Maintains contact with board at all times",
                  es: "Mantiene contacto con la tabla siempre",
                },
              ],
            ],
          ),
        ],
      },
      {
        id: "ch-knife-rules",
        number: 2,
        titleEn: "Carry and pass rules (Critical)",
        titleEs: "Reglas de transporte y entrega (Cr�tico)",
        contentEn: "Guide, safety rules and linked procedure",
        contentEs: "Gu�a, reglas de seguridad y procedimiento vinculado",
        quizPassedTextEn: "Quiz passed � 2 of 2 correct",
        quizPassedTextEs: "Cuestionario aprobado � 2 de 2 correctas",
        contentType: "quiz",
        estimatedMinutes: 4,
        blocks: [
          blockText(
            "b-rules-1",
            "Commercial kitchens are compact, high-speed environments. A carried knife is an invisible hazard unless strict transport and communication rules are followed without exception.",
            "Las cocinas comerciales son entornos compactos y de ritmo r�pido. Un cuchillo en movimiento es un peligro invisible a menos que se sigan estrictas reglas de transporte y comunicaci�n sin excepci�n.",
          ),
          blockWarning(
            "b-rules-w1",
            "warn",
            "A falling knife has no handle. NEVER attempt to catch a knife slipping from a counter or prep board. Step backward immediately with hands up.",
            "Un cuchillo que cae no tiene mango. NUNCA intentes atrapar un cuchillo que se resbale de una mesa o tabla. Da un paso atr�s de inmediato con las manos en alto.",
          ),
          blockTable(
            "b-rules-t1",
            [
              { en: "Situation", es: "Situaci�n" },
              { en: "Mandatory Callout", es: "Aviso obligatorio" },
              { en: "Physical Action", es: "Acci�n f�sica" },
            ],
            [
              [
                { en: "Navigating on line", es: "Caminar en la l�nea" },
                {
                  en: "'Knife behind' or 'Sharp moving'",
                  es: "'Cuchillo detr�s' o 'Cuchillo pasando'",
                },
                {
                  en: "Blade down against outer leg",
                  es: "Hoja hacia abajo junto a pierna",
                },
              ],
              [
                { en: "Handoff to cook", es: "Entrega a compa�ero" },
                {
                  en: "Confirm eye contact ('Knife on board')",
                  es: "Confirmar contacto visual",
                },
                {
                  en: "Place flat on board handle forward",
                  es: "Colocar plano con mango al frente",
                },
              ],
              [
                { en: "Rounding corners", es: "Doblar esquinas" },
                { en: "'Sharp corner'", es: "'Esquina con filo'" },
                { en: "Slow to steady walking pace", es: "Disminuir el paso" },
              ],
            ],
          ),
        ],
      },
      {
        id: "ch-shrimp-ceviche-procedure",
        number: 3,
        titleEn: "Shrimp Ceviche Verde / Roja",
        titleEs: "Ceviche Verde / Roja de Camarones",
        contentEn:
          "Preparation and plating procedure for Shrimp Ceviche Verde / Roja",
        contentEs:
          "Procedimiento de preparaci�n y emplatado del Ceviche de Camar�n",
        quizPassedTextEn: "Procedure read",
        quizPassedTextEs: "Procedimiento le�do",
        contentType: "procedure",
        estimatedMinutes: 4,
        blocks: shrimpCevicheBlocks,
        procedureSlug: "shrimp-ceviche-verde-roja-2",
      },
      {
        id: "ch-knife-maintenance",
        number: 4,
        titleEn: "Weekly whetstone maintenance and sign-off",
        titleEs: "Mantenimiento semanal en piedra y firma",
        contentEn: "Video, checklist � about 6 min",
        contentEs: "Video, lista � aprox. 6 min",
        quizPassedTextEn: "Whetstone checklist completed",
        quizPassedTextEs: "Lista de piedra completada",
        contentType: "video",
        estimatedMinutes: 5,
        blocks: [
          blockText(
            "b-stone-1",
            "Every Sunday shift, all station knives are restored on two-stage Japanese waterstones to maintain the optimal 15-20 degree factory bevel angle.",
            "Cada turno dominical, todos los cuchillos de estaci�n se restauran en piedras de agua japonesas de dos etapas para mantener el �ngulo �ptimo de 15 a 20 grados.",
          ),
          blockWarning(
            "b-stone-w1",
            "tip",
            "Never rinse away the gray slurry that develops on the stone surface during sharpening. That slurry contains microscopic particles that accelerate fine edge honing.",
            "Nunca enjuagues el lodo gris que se acumula en la superficie de la piedra durante el afilado. Ese lodo contiene part�culas microsc�picas que aceleran el asentado fino.",
          ),
          blockTable(
            "b-stone-t1",
            [
              { en: "Stone Stage", es: "Etapa de la piedra" },
              { en: "Grit Rating", es: "Grano" },
              { en: "Purpose", es: "Prop�sito" },
            ],
            [
              [
                { en: "Rough Resurfacing", es: "Desbaste inicial" },
                { en: "1000 Grit", es: "Grano 1000" },
                {
                  en: "Corrects micro-nicks and sets primary apex bevel",
                  es: "Corrige mellas y fija el bisel del �pice",
                },
              ],
              [
                { en: "Fine Polishing", es: "Pulido fino" },
                { en: "6000 Grit", es: "Grano 6000" },
                {
                  en: "Removes wire burr for effortless paper slicing",
                  es: "Elimina rebabas para cortar papel sin esfuerzo",
                },
              ],
            ],
          ),
        ],
      },
      {
        id: "ch-knife-final-check",
        number: 5,
        titleEn: "Final knife safety check",
        titleEs: "Evaluaci�n final de seguridad con cuchillo",
        contentEn: "Comprehensive review, station quiz and final sign-off",
        contentEs: "Revisi�n integral, cuestionario y firma final",
        quizPassedTextEn: "Safety check passed � 5 of 5 correct",
        quizPassedTextEs: "Verificaci�n de seguridad aprobada",
        contentType: "quiz",
        estimatedMinutes: 3,
      },
    ],
    linkedProcedure: {
      titleEn: "Shrimp Ceviche Verde / Roja",
      titleEs: "Ceviche Verde / Roja de Camarones",
      hrefSlug: "shrimp-ceviche-verde-roja-2",
    },
  },
  // Allergen awareness FOH (course-003)
  "course-003": {
    chapters: [
      {
        id: "ch-allergen-9",
        number: 1,
        titleEn: "The 9 major food allergens",
        titleEs: "Los 9 al�rgenos alimentarios principales",
        contentEn: "Identification and severity guide",
        contentEs: "Gu�a de identificaci�n y gravedad",
        quizPassedTextEn: "Quiz passed � 4 of 4 correct",
        quizPassedTextEs: "Cuestionario aprobado � 4 de 4 correctas",
      },
      {
        id: "ch-allergen-cross",
        number: 2,
        titleEn: "Cross-contact prevention on the line",
        titleEs: "Prevenci�n de contacto cruzado en l�nea",
        contentEn: "Video, checklist and prep rules",
        contentEs: "Video, lista de verificaci�n y reglas",
      },
      {
        id: "ch-allergen-ticket",
        number: 3,
        titleEn: "Allergen tickets and communication",
        titleEs: "Comandas con al�rgenos y comunicaci�n",
        contentEn: "Protocol guide and quiz",
        contentEs: "Gu�a de protocolo y cuestionario",
      },
    ],
  },
  // Handwashing & glove protocol (course-001)
  "course-001": {
    chapters: [
      {
        id: "ch-hw-when",
        number: 1,
        titleEn: "When to wash hands",
        titleEs: "Cu�ndo lavarse las manos",
        contentEn: "Contamination rules and triggers",
        contentEs: "Reglas de contaminaci�n y momentos clave",
        quizPassedTextEn: "Completed",
        quizPassedTextEs: "Completado",
      },
      {
        id: "ch-hw-technique",
        number: 2,
        titleEn: "20-second technique & temperature",
        titleEs: "T�cnica de 20 segundos y temperatura",
        contentEn: "Video and demonstration guide",
        contentEs: "Video y gu�a demostrativa",
        quizPassedTextEn: "Steps verified",
        quizPassedTextEs: "Pasos verificados",
      },
      {
        id: "ch-hw-gloves",
        number: 3,
        titleEn: "Glove protocol & disposal",
        titleEs: "Protocolo de guantes y descarte",
        contentEn: "Guide and quiz",
        contentEs: "Gu�a y cuestionario",
        quizPassedTextEn: "Quiz passed � 3 of 3 correct",
        quizPassedTextEs: "Cuestionario aprobado � 3 de 3 correctas",
      },
    ],
    linkedProcedure: {
      titleEn: "Handwashing SOP",
      titleEs: "POE Lavado de manos",
      hrefSlug: "handwashing-glove-protocol",
    },
  },
  // Cleaning fundamentals (course-005)
  "course-005": {
    chapters: [
      {
        id: "ch-clean-chemicals",
        number: 1,
        titleEn: "Chemical handling & dilution",
        titleEs: "Manejo y diluci�n de qu�micos",
        contentEn: "Safety data sheet and PPE",
        contentEs: "Ficha de datos de seguridad y EPP",
      },
      {
        id: "ch-clean-sink",
        number: 2,
        titleEn: "Three-compartment sink setup",
        titleEs: "Preparaci�n de tarjas de tres compartimentos",
        contentEn: "Wash, rinse and sanitize protocol",
        contentEs: "Protocolo de lavado, enjuague y desinfecci�n",
      },
      {
        id: "ch-clean-close",
        number: 3,
        titleEn: "End-of-shift closing checklist",
        titleEs: "Lista de cierre de turno",
        contentEn: "Breakdown, trash and sign-off",
        contentEs: "Desmontaje, basura y firma",
      },
    ],
  },
};

export function registerCourseChapters(
  courseId: string,
  chapters: ChapterDefinition[],
  linkedProcedure?: {
    titleEn: string;
    titleEs: string;
    hrefSlug: string;
  },
): void {
  COURSE_CHAPTER_REGISTRY[courseId] = {
    chapters,
    linkedProcedure,
  };
}

export function getChapterDefinitions(
  courseId: string,
): ChapterDefinition[] | undefined {
  if (!courseId) return undefined;
  return (
    COURSE_CHAPTER_REGISTRY[courseId]?.chapters ||
    COURSE_CHAPTER_REGISTRY[courseId.replace(/^course-/, "")]?.chapters ||
    COURSE_CHAPTER_REGISTRY[`course-${courseId}`]?.chapters
  );
}

/**
 * Resolves the chapters, progress and next step for an assigned course.
 * Adheres strictly to DESIGN.md tokens and clean separation of concerns.
 */
