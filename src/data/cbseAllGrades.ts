import { CBSE_CLASS_10_SUBJECTS, type Subject, type Chapter } from "./cbse10";

export type { Subject, Chapter };

const GRADE_5_TO_9_TEMPLATE = (grade: number): Subject[] => [
  {
    id: `g${grade}-maths`,
    code: `M0${grade}`,
    name: `Mathematics (Class ${grade})`,
    shortName: "Maths",
    totalTheoryMarks: 80,
    internalMarks: 20,
    chapters: [
      {
        id: `g${grade}-number-system`,
        number: "01",
        title: grade <= 6 ? "Knowing Our Numbers & Fractions" : "Number Systems & Exponents",
        unit: "Number Sense",
        weightageMarks: 15,
        ncertBook: `NCERT Class ${grade} Mathematics`,
        keyTopics: ["Place Value & Factors", "Fractions & Decimals", "Laws of Exponents"],
        competencyFocus: "Numerical fluency & real-world word modeling",
        labType: "concept-matrix",
      },
      {
        id: `g${grade}-algebra`,
        number: "02",
        title: grade <= 7 ? "Simple Equations & Ratios" : "Algebraic Expressions & Linear Equations",
        unit: "Algebra",
        weightageMarks: 20,
        ncertBook: `NCERT Class ${grade} Mathematics`,
        keyTopics: ["Variables & Constants", "Linear Equations", "Factorization"],
        competencyFocus: "Symbolic reasoning & balance method",
        labType: "quadratic-graph",
      },
      {
        id: `g${grade}-geometry`,
        number: "03",
        title: "Lines, Angles, Triangles & Mensuration",
        unit: "Geometry",
        weightageMarks: 25,
        ncertBook: `NCERT Class ${grade} Mathematics`,
        keyTopics: ["Angle Properties", "Congruence & Similarity", "Perimeter, Area & Volume"],
        competencyFocus: "Spatial visualization & architectural measurement",
        labType: "concept-matrix",
      },
    ],
  },
  {
    id: `g${grade}-science`,
    code: `S0${grade}`,
    name: grade === 5 ? `EVS / Science (Class 5)` : `Science (Class ${grade})`,
    shortName: grade === 5 ? "EVS" : "Science",
    totalTheoryMarks: 80,
    internalMarks: 20,
    chapters: [
      {
        id: `g${grade}-matter`,
        number: "01",
        title: grade <= 6 ? "Sorting Materials & Separation" : "Acids, Bases, Physical & Chemical Changes",
        unit: "Matter & Chemistry",
        weightageMarks: 25,
        ncertBook: `NCERT Class ${grade} Science`,
        keyTopics: ["States of Matter", "Indicators & pH", "Reversible vs Irreversible Changes"],
        competencyFocus: "Experimental observation & daily-life chemistry",
        labType: "ph-explorer",
      },
      {
        id: `g${grade}-physics`,
        number: "02",
        title: "Motion, Force, Light & Electric Circuits",
        unit: "Physics",
        weightageMarks: 25,
        ncertBook: `NCERT Class ${grade} Science`,
        keyTopics: ["Speed & Force", "Reflection of Light", "Simple Electric Circuits"],
        competencyFocus: "Cause-effect reasoning & circuit building",
        labType: "ohms-circuit",
      },
      {
        id: `g${grade}-living`,
        number: "03",
        title: "Nutrition, Cell Structure & Ecosystems",
        unit: "Biology",
        weightageMarks: 30,
        ncertBook: `NCERT Class ${grade} Science`,
        keyTopics: ["Photosynthesis", "Human Organ Systems", "Food Webs & Conservation"],
        competencyFocus: "Diagram labeling & ecological case studies",
        labType: "concept-matrix",
      },
    ],
  },
  {
    id: `g${grade}-sst`,
    code: `H0${grade}`,
    name: `Social Science (Class ${grade})`,
    shortName: "SST",
    totalTheoryMarks: 80,
    internalMarks: 20,
    chapters: [
      {
        id: `g${grade}-history-civics`,
        number: "01",
        title: "Indian Heritage, Constitution & Democracy",
        unit: "History & Civics",
        weightageMarks: 40,
        ncertBook: `NCERT Class ${grade} Social Science`,
        keyTopics: ["Ancient & Modern India", "Fundamental Rights", "Local Governance"],
        competencyFocus: "Source-based analysis & civic reasoning",
        labType: "concept-matrix",
      },
      {
        id: `g${grade}-geo-econ`,
        number: "02",
        title: "Resources, Climate & Sustainable Development",
        unit: "Geography",
        weightageMarks: 40,
        ncertBook: `NCERT Class ${grade} Social Science`,
        keyTopics: ["Natural Resources", "Monsoon & Soil", "Map Skills"],
        competencyFocus: "Environmental stewardship & map interpretation",
        labType: "concept-matrix",
      },
    ],
  },
];

const GRADE_11_12_TEMPLATE = (grade: 11 | 12): Subject[] => [
  {
    id: `g${grade}-physics`,
    code: grade === 12 ? "042" : "042-XI",
    name: `Physics (Class ${grade})`,
    shortName: "Physics",
    totalTheoryMarks: 70,
    internalMarks: 30,
    chapters: [
      {
        id: `g${grade}-mechanics-em`,
        number: "01",
        title: grade === 11 ? "Laws of Motion, Work, Energy & Rotational Dynamics" : "Electrostatics, Current Electricity & Magnetism",
        unit: "Core Physics",
        weightageMarks: 24,
        ncertBook: `NCERT Class ${grade} Physics Part I`,
        keyTopics: grade === 11 ? ["Newton's Laws", "Conservation of Momentum", "Torque"] : ["Gauss's Law", "Kirchhoff's Rules", "Biot-Savart Law"],
        competencyFocus: "Derivations, vector analysis & multi-step numericals",
        labType: "ohms-circuit",
      },
      {
        id: `g${grade}-optics-modern`,
        number: "02",
        title: grade === 11 ? "Thermodynamics & Oscillations" : "Ray Optics, Wave Optics & Dual Nature",
        unit: "Applied Physics",
        weightageMarks: 22,
        ncertBook: `NCERT Class ${grade} Physics Part II`,
        keyTopics: grade === 11 ? ["First Law of Thermodynamics", "SHM"] : ["Lens Maker's Formula", "YDSE Interference", "Photoelectric Effect"],
        competencyFocus: "Ray diagrams, graphs & experimental case studies",
        labType: "optics-lens",
      },
    ],
  },
  {
    id: `g${grade}-chemistry`,
    code: grade === 12 ? "043" : "043-XI",
    name: `Chemistry (Class ${grade})`,
    shortName: "Chemistry",
    totalTheoryMarks: 70,
    internalMarks: 30,
    chapters: [
      {
        id: `g${grade}-physical-chem`,
        number: "01",
        title: grade === 11 ? "Atomic Structure, Equilibrium & pH" : "Solutions, Electrochemistry & Chemical Kinetics",
        unit: "Physical Chemistry",
        weightageMarks: 23,
        ncertBook: `NCERT Class ${grade} Chemistry Part I`,
        keyTopics: grade === 11 ? ["Quantum Numbers", "Le Chatelier Principle", "Ionic Equilibrium"] : ["Nernst Equation", "Colligative Properties", "Rate Law"],
        competencyFocus: "Numerical problem solving & thermodynamic reasoning",
        labType: "ph-explorer",
      },
      {
        id: `g${grade}-organic-chem`,
        number: "02",
        title: grade === 11 ? "Hydrocarbons & IUPAC Nomenclature" : "Aldehydes, Ketones, Amines & Biomolecules",
        unit: "Organic Chemistry",
        weightageMarks: 25,
        ncertBook: `NCERT Class ${grade} Chemistry Part II`,
        keyTopics: ["Reaction Mechanisms", "Named Reactions", "Distinction Tests"],
        competencyFocus: "Conversion roadmaps & structure-property deduction",
        labType: "concept-matrix",
      },
    ],
  },
  {
    id: `g${grade}-maths`,
    code: grade === 12 ? "041" : "041-XI",
    name: `Mathematics (Class ${grade})`,
    shortName: "Maths",
    totalTheoryMarks: 80,
    internalMarks: 20,
    chapters: [
      {
        id: `g${grade}-calculus`,
        number: "01",
        title: grade === 11 ? "Sets, Functions & Limits/Derivatives" : "Continuity, Integrals & Differential Equations",
        unit: "Calculus",
        weightageMarks: 35,
        ncertBook: `NCERT Class ${grade} Mathematics`,
        keyTopics: ["Derivatives", "Maxima & Minima", "Definite Integrals"],
        competencyFocus: "Optimization case studies & graphical analysis",
        labType: "quadratic-graph",
      },
      {
        id: `g${grade}-algebra-vectors`,
        number: "02",
        title: grade === 11 ? "Complex Numbers, Conic Sections & Probability" : "Matrices, Determinants, Vectors & 3D Geometry",
        unit: "Algebra & Vectors",
        weightageMarks: 28,
        ncertBook: `NCERT Class ${grade} Mathematics`,
        keyTopics: ["Matrix Equations", "Dot & Cross Product", "Bayes' Theorem"],
        competencyFocus: "Linear modeling & spatial vector geometry",
        labType: "concept-matrix",
      },
    ],
  },
  {
    id: `g${grade}-commerce`,
    code: grade === 12 ? "055" : "055-XI",
    name: `Accountancy & Business Studies (Class ${grade})`,
    shortName: "Commerce",
    totalTheoryMarks: 80,
    internalMarks: 20,
    chapters: [
      {
        id: `g${grade}-accounts`,
        number: "01",
        title: grade === 11 ? "Journal, Ledger, Trial Balance & Financial Statements" : "Partnership, Share Capital & Cash Flow Statement",
        unit: "Accountancy",
        weightageMarks: 40,
        ncertBook: `NCERT Class ${grade} Accountancy`,
        keyTopics: ["Double Entry", "Goodwill Valuation", "Ratio Analysis"],
        competencyFocus: "Balance sheet accuracy & financial case analysis",
        labType: "concept-matrix",
      },
    ],
  },
];

export const ALL_CBSE_GRADES: Record<number, Subject[]> = {
  5: GRADE_5_TO_9_TEMPLATE(5),
  6: GRADE_5_TO_9_TEMPLATE(6),
  7: GRADE_5_TO_9_TEMPLATE(7),
  8: GRADE_5_TO_9_TEMPLATE(8),
  9: GRADE_5_TO_9_TEMPLATE(9),
  10: CBSE_CLASS_10_SUBJECTS,
  11: GRADE_11_12_TEMPLATE(11),
  12: GRADE_11_12_TEMPLATE(12),
};

export function getSubjectsForGrade(grade: number): Subject[] {
  return ALL_CBSE_GRADES[grade] ?? CBSE_CLASS_10_SUBJECTS;
}

export function getSubjectAndChapterAnyGrade(
  subjectId: string,
  chapterId: string
): { grade: number; subject: Subject; chapter: Chapter } | null {
  for (const [gradeStr, subjects] of Object.entries(ALL_CBSE_GRADES)) {
    const subject = subjects.find((s) => s.id === subjectId);
    if (subject) {
      const chapter = subject.chapters.find((c) => c.id === chapterId);
      if (chapter) {
        return { grade: Number(gradeStr), subject, chapter };
      }
    }
  }
  return null;
}
