// Builds data/technical-full-mock.json: every unique technical (CSE/IT) question
// from the APGCL, AEGCL, APDCL and AI Demo papers.
//
// Run: node scripts/build-technical-mock.cjs
//
// Notes and saved questions are keyed by question id, so regenerating after
// changing SOURCES or DUPLICATES can shift ids under existing notes.
const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "..", "data");
const SOURCES = {
  P: "apgcl-it-questions.json",
  M: "apgcl-am-it-questions.json",
  E: "aegcl-it-questions.json",
  D: "apdcl-it-questions.json",
  C: "demo-claude-questions.json",
  G: "demo-chatgpt-questions.json",
  H: "demo-chatgpt-mock2-questions.json",
  N: "demo-gemini-questions.json",
};

// Tag shown next to each question in the full mock, naming the paper it came from.
const SOURCE_LABELS = {
  P: "APGCL JM",
  M: "APGCL AM",
  E: "AEGCL",
  D: "APDCL",
  C: "AI Mock · Claude",
  G: "AI Mock · ChatGPT",
  H: "AI Mock · ChatGPT 2",
  N: "AI Mock · Gemini",
};

// Answers where the stored paper disagrees with the official APSC provisional
// key (APGCL series A, AEGCL series A, APDCL series D).
const OFFICIAL_KEY = { P91: "D", E17: "D", D18: "D", D20: "C", D24: "B", D53: "D", D70: "B" };

// kept question -> questions testing the same fact. Real exam wording is
// preferred over AI-written wording.
const DUPLICATES = `
P1: E2 N1
P2: G2 N2
E9: H3
E7: G3 H7 N3
E8: G9
H2: N4
G4: H15 N5
C11: G5 N7
C20: G7
H5: G8
D91: G10 N9
H1: C21 G1
C22: H14
C23: H6
H13: N8
D88: N6
H16: N10
P8: G11 N11
D1: M93
D97: N13
G12: H24
G13: H25
P13: C2 H36 G14 N17 M94
H37: G15
E14: M75
H29: N16
D96: C4 G18
C10: H26
C7: H27 N20 M39
C8: H33
C9: N19
E16: G94
H32: N15 M40
P16: N18
P21: G91
H23: G90
D12: G86 H42 N21
D8: G20 N26 M33
E20: D9 G23 H52 N24 M34
D11: G24
D6: N22
C25: G25
N29: M73
H60: N23
H57: M92
E74: C29
C30: H45 M74
C31: G26
C34: G88 H54
E24: N25 G27
P27: H47
E27: P88 N30
D5: M91
E82: N99
E28: G29 H61 N31
E35: G75 N37 M13
P30: H62 G97
E32: N36
D13: G30 H65
D14: E30
D15: H70 N34 M15
G31: H72
G32: H74
P36: N32
P33: N35
P31: N39
D19: G35
C36: G77 H75 M61
C37: G76 H76
C40: H78 M19
C41: H79
P41: G34
C42: H68 M18
N33: M64
M17: H80
P39: N38
E41: C56 H134 N41 M7
C59: N42
E39: N45
E42: D55 G49 H90 H131 M8
E44: C51 H89
E43: G47 H87
G48: H88
C60: H86
D22: N44
G45: H81
D28: G46
D27: H94 N46
D24: N47
D57: N48
P69: N75
C46: G51
C47: M10 H140 N80
E68: C55 H139
D51: G50 N73
P58: H138
E66: N74
D49: G53 H135 N79
G52: H136
P62: C52
P87: M84
P86: H133 N71 M6
P66: N76
P71: N77
D52: N78
H142: M56
H145: G72 H165
E65: G73
P47: G36
D31: P54 G41
C72: G40 H115 N52
D33: G39 N53
E46: G84 H107 N55
E49: N58
C71: G43
E50: N59
E51: H96 N56
E54: H100 N54 M49
P45: G38
E55: H110 N60
P93: H99 M80
C68: H97 N51
H98: M43
C67: H108
C69: G42 H106 M44
H111: N57
C64: H103
H104: G82
H105: G83
P49: H112
H114: M50
E56: N64
D41: N69
D43: N62
D44: N68
D45: N61
D46: G66 N70
D48: N63
D40: N65
E63: N66
E64: H127
H124: N67
C75: H121
P98: G67 H122
C76: H125
G65: H126
C81: H120
C80: H119
E72: G55 H148 N81
D61: G56 N82
C99: M51
E70: N83
E75: N85
D63: N90 G54
D62: N87
P57: H158 N88
P77: N89
P76: N86
C100: M4
H151: G57
M52: H164
D68: N93
D71: G60
C82: H172 G61
D69: G62 N92
P80: G63
P83: G64
P81: N100
C85: H174
C86: H175
D73: N91 H168
D79: G70 N94
C91: H186
D78: C92
C93: G69
D80: N96
E79: N97 H189
E80: N98
C88: H183
C87: H182
`;

const bank = new Map();
for (const [prefix, file] of Object.entries(SOURCES)) {
  for (const q of JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"))) {
    bank.set(prefix + q.id, q);
  }
}

const dropped = new Set();
const kept = new Set();
// kept question -> ids of its duplicates, so its tags list every paper that asked it.
const dupesOf = new Map();
for (const line of DUPLICATES.trim().split("\n")) {
  const [keep, rest] = line.split(":");
  kept.add(keep);
  const ids = rest.trim().split(/\s+/).filter(Boolean);
  dupesOf.set(keep, ids);
  for (const id of ids) {
    if (dropped.has(id)) throw new Error(`${id} listed twice`);
    dropped.add(id);
  }
}

const prefixOrder = Object.keys(SOURCES);
const sourcesFor = (key) =>
  [...new Set([key, ...(dupesOf.get(key) ?? [])].map((id) => id[0]))]
    .sort((a, b) => prefixOrder.indexOf(a) - prefixOrder.indexOf(b))
    .map((p) => SOURCE_LABELS[p]);
for (const id of [...dropped, ...kept, ...Object.keys(OFFICIAL_KEY)]) {
  if (!bank.has(id)) throw new Error(`Unknown question ${id}`);
}
for (const id of kept) if (dropped.has(id)) throw new Error(`${id} both kept and dropped`);

const out = [...bank]
  .filter(([key]) => !dropped.has(key))
  .map(([key, q], i) => ({
    ...q,
    id: i + 1,
    correctAnswer: OFFICIAL_KEY[key] ?? q.correctAnswer,
    sources: sourcesFor(key),
  }));

fs.writeFileSync(path.join(DATA, "technical-full-mock.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`${bank.size} questions, ${dropped.size} duplicates removed, ${out.length} written`);
