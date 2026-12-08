// Bygger server/data/all_programs.json från all_courses.json.
// Bara de tio civilingenjörsprogrammen och kurserna under de tre första åren.
// Kör från projektmappen: node server/scripts/buildAllPrograms.js
import { readFileSync, writeFileSync } from "fs";

// Civilingenjörsprogrammen som ingår i spelet, med sina förkortningar.
const NICKNAMES = {
  TEL2Y: "E",
  TES2Y: "ES",
  TIE2Y: "I",
  TIT2Y: "IT",
  TKT2Y: "K",
  TMB2Y: "X",
  TMV2Y: "W",
  TST2Y: "STS",
  TTF2Y: "F",
  TTM2Y: "Q"
};
const PROGRAM_IDS = Object.keys(NICKNAMES);

// År 1–3 är termin 1–6.
const LAST_SEMESTER = 6;

const dataFile = fileName => new URL(`../data/${fileName}`, import.meta.url);
const loadJSON = fileName => JSON.parse(readFileSync(dataFile(fileName), "utf8"));

const courses = loadJSON("all_courses.json");
const programNames = {
  sv: loadJSON("program_names_sv.json"),
  en: loadJSON("program_names_en.json")
};
const courseNames = {
  sv: loadJSON("course_names_sv.json"),
  en: loadJSON("course_names_en.json")
};

// Skapa ett tomt program för varje civilingenjörsprogram.
const programs = {};
for (const programId of PROGRAM_IDS) {
  programs[programId] = {
    name: {
      nickname: NICKNAMES[programId],
      sv: programNames.sv[programId]?.[0] ?? null,
      en: programNames.en[programId]?.[0] ?? null
    },
    courses: []
  };
}

// Den tidigaste terminen en kurs läses i ett program.
const firstSemester = entry =>
  Math.min(...(entry["semester-period"] || []).map(s => s.semester ?? Infinity));

// Gå igenom varje kurs och lägg den under de program den ingår i år 1–3.
for (const [courseId, course] of Object.entries(courses)) {
  for (const entry of course.in_programs || []) {
    const program = programs[entry.program];
    if (!program || firstSemester(entry) > LAST_SEMESTER) continue;
    if (program.courses.some(c => c.id === courseId)) continue;

    program.courses.push({
      id: courseId,
      name: {
        sv: courseNames.sv[courseId]?.[0] ?? null,
        en: courseNames.en[courseId]?.[0] ?? null
      },
      credits: course.credits,
      classifications: course.classifications,
      mandatory: entry.mandatory,
      semester: firstSemester(entry)
    });
  }
}

// Sortera kurserna efter termin, sedan kurskod. Terminen behövs bara för sorteringen.
for (const program of Object.values(programs)) {
  program.courses.sort((a, b) => a.semester - b.semester || a.id.localeCompare(b.id));
  for (const course of program.courses) delete course.semester;
}

writeFileSync(dataFile("all_programs.json"), JSON.stringify(programs, null, 2) + "\n");
const courseCount = Object.values(programs).reduce((sum, p) => sum + p.courses.length, 0);
console.log(`Skrev all_programs.json med ${PROGRAM_IDS.length} program och ${courseCount} kurser.`);
