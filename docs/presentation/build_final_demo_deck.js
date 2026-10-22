const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const path = require("path");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const REPO = path.resolve(__dirname, "../..");
const SHOT = (f) => path.join(REPO, "docs/screenshots", f);
const OUT = path.join(REPO, "docs/presentation/CalmGuide_Final_Demo_2026-10-21.pptx");

const THEME = {
  name: "CalmGuide",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "15302F", lt1: "FFFFFF", dk2: "1F5F5B", lt2: "EEF4F2",
    accent1: "2A7F78", accent2: "D9694C", accent3: "81B29A", accent4: "F2CC8F",
    accent5: "5B6C7A", accent6: "3D405B", hlink: "2A7F78", folHlink: "5B6C7A",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "CalmGuide — Final Project Demonstration";
pres.author = "Team Interoperability Nexus";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

const W = 13.333;
const MX = 0.6;
const CW = W - 2 * MX;

// ---------- icons ----------
async function icon(Comp, color = "FFFFFF") {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: 256 }));
  const buf = await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}
async function iconDot(slide, Comp, x, y, d, fill, name) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: name + " circle" });
  const p = d * 0.27;
  slide.addImage({ data: await icon(Comp), x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, objectName: name + " icon" });
}

// ---------- layouts ----------
const FOOT = "CalmGuide  ·  Final project demonstration  ·  October 2026";
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: HEX.lt1 },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: MX, y: 0.32, w: CW, h: 0.32, fontSize: 12, bold: true, color: C.accent2, charSpacing: 2, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: MX, y: 0.62, w: CW, h: 0.75, fontSize: 30, bold: true, color: C.text1, fontFace: THEME.headFontFace, margin: 0, valign: "top", align: "left" }, text: "" } },
    { text: { text: FOOT, options: { x: MX, y: 7.05, w: 8, h: 0.3, fontSize: 10, color: C.accent5, margin: 0 } } },
  ],
  slideNumber: { x: W - MX - 0.6, y: 7.05, w: 0.6, h: 0.3, fontSize: 10, color: C.accent5, align: "right", margin: 0 },
});
pres.defineSlideMaster({
  title: "DARK",
  background: { color: HEX.dk1 },
  objects: [],
});

function content(section, kicker, title) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(kicker.toUpperCase(), { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
  return s;
}
function card(s, x, y, w, h, fill, name, shadow = true) {
  const o = { x, y, w, h, fill: { color: fill }, line: { type: "none" }, rectRadius: 0.12, objectName: name };
  if (shadow) o.shadow = { type: "outer", color: "000000", opacity: 0.12, blur: 6, offset: 2, angle: 90 };
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, o);
}
function txt(s, text, o) {
  s.addText(text, Object.assign({ isTextBox: true, margin: 0, valign: "top", fontSize: 14, color: C.text1 }, o));
}
function bullets(s, items, o) {
  const runs = items.map((t, i) => {
    const run = typeof t === "string" ? { text: t, options: {} } : t;
    run.options = Object.assign({ bullet: { indent: 14 }, paraSpaceAfter: 4 }, run.options);
    if (i < items.length - 1) run.options.breakLine = true;
    return run;
  });
  s.addText(runs, Object.assign({ isTextBox: true, margin: 0, valign: "top", fontSize: 14, color: C.text1 }, o));
}
function arrow(s, x, y, w, h, color, name, opts = {}) {
  s.addShape(pres.shapes.LINE, Object.assign({ x, y, w, h, line: { color, width: 1.75, endArrowType: "triangle" }, objectName: name }, opts));
}

(async () => {
  // ================= 1. Title =================
  pres.addSection({ title: "Opening" });
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Opening" });
    await iconDot(s, fa.FaHandHoldingHeart, MX, 0.9, 0.9, HEX.accent1, "Logo");
    txt(s, "CalmGuide", { x: MX, y: 2.0, w: 10, h: 1.2, fontSize: 60, bold: true, color: C.background1, fontFace: THEME.headFontFace });
    txt(s, "Purpose-built AI support for dementia caregivers", { x: MX, y: 3.2, w: 11, h: 0.6, fontSize: 26, color: C.accent4, fontFace: THEME.headFontFace, italic: true });
    txt(s, "Personalized, safety-aware support for families and professional caregivers", { x: MX, y: 3.95, w: 11, h: 0.45, fontSize: 18, color: C.background2 });
    const tags = ["Web + Mobile", "Behavioral memory", "Safety", "Clinical context"];
    let x = MX;
    for (const t of tags) {
      const w = 0.4 + t.length * 0.11;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 4.85, w, h: 0.44, fill: { color: HEX.dk2 }, line: { color: HEX.accent3, width: 0.75 }, rectRadius: 0.22, objectName: "Tag " + t });
      txt(s, t, { x, y: 4.85, w, h: 0.44, fontSize: 14, color: C.background1, align: "center", valign: "middle" });
      x += w + 0.2;
    }
    txt(s, "Team Interoperability Nexus  ·  Final project demonstration with Leap of Faith  ·  October 2026", { x: MX, y: 6.68, w: CW, h: 0.35, fontSize: 12, color: C.accent3 });
  }

  // ================= 2. NABC =================
  pres.addSection({ title: "Problem & product" });
  {
    const s = content("Problem & product", "Project overview · NABC", "The need, our approach, the benefit, the competition");
    const cw = (CW - 0.3) / 2, ch = 2.05, y1 = 1.6, y2 = y1 + ch + 0.25;
    const blocks = [
      { x: MX, y: y1, t: "Need", ic: fa.FaExclamation, fill: HEX.accent2, cols: [["Families face difficult moments with no support on hand", "Professional caregivers know dementia, but not this person", "What works for a patient is lost between people and shifts"]] },
      { x: MX + cw + 0.3, y: y1, t: "Approach", ic: fa.FaCogs, fill: HEX.accent1, cols: [["Moment Coach", "Trusted dementia guidance", "Patient-specific context"], ["Behavioral memory", "Safety routing", "Optional clinical context"]] },
      { x: MX, y: y2, t: "Benefits", ic: fa.FaHeart, fill: HEX.accent3, cols: [["Help in the moment", "Continuity over time", "Safer escalation when coaching isn't enough"]] },
      { x: MX + cw + 0.3, y: y2, t: "Competition", ic: fa.FaBalanceScale, fill: HEX.accent5, cols: [["Generic AI assistants", "Static guides"], ["Training resources", "Care-management systems"]] },
    ];
    for (const b of blocks) {
      card(s, b.x, b.y, cw, ch, HEX.lt2, b.t + " card");
      await iconDot(s, b.ic, b.x + 0.25, b.y + 0.22, 0.5, b.fill, b.t);
      txt(s, b.t, { x: b.x + 0.9, y: b.y + 0.24, w: 3, h: 0.46, fontSize: 22, bold: true, fontFace: THEME.headFontFace, valign: "middle" });
      const colW = (cw - 0.6) / b.cols.length;
      b.cols.forEach((items, i) => bullets(s, items, { x: b.x + 0.3 + i * colW, y: b.y + 0.9, w: colW - 0.1, h: ch - 1.0, fontSize: 15 }));
    }
    txt(s, [{ text: "CalmGuide turns general dementia-care knowledge into guidance for ", options: {} }, { text: "this person, in this situation, at this moment.", options: { bold: true, color: C.accent1 } }], { x: MX, y: 6.15, w: CW, h: 0.6, fontSize: 17, fontFace: THEME.headFontFace, italic: true, align: "center", valign: "middle" });
  }

  // ================= 3. Market landscape =================
  {
    const s = content("Problem & product", "Dementia care market", "Different problems, different solutions");
    txt(s, "The market already exists. CalmGuide enters through the behavioral-care layer.", { x: MX, y: 1.32, w: CW, h: 0.35, fontSize: 15, color: C.text2 });
    const gap = 0.25, cw = (CW - 3 * gap) / 4, y0 = 1.85, ch = 4.0;
    const cols = [
      { name: "SafelyYou", cat: "Safety + monitoring", color: HEX.accent2, desc: "Detects falls and helps senior-living teams prevent future safety incidents.", stats: ["$100M+ total funding", "40% fewer falls", "80% fewer fall-related ER visits"], q: "“What happened, and how do we prevent the next incident?”" },
      { name: "Rippl", cat: "Dementia care journey", color: HEX.accent6, desc: "Virtual dementia-care team supporting patients and family caregivers with coordinated care.", stats: ["Acquired by Harbor Health in 2026", "Continues through Medicare GUIDE and Harbor Health"], q: "“How do we help the family manage dementia care over time?”" },
      { name: "Isaac Health", cat: "Clinical dementia care", color: HEX.accent5, desc: "Virtual specialists screen, diagnose, treat and manage dementia and cognitive conditions.", stats: ["$16.3M total funding", "Available in all 50 states", "73% reported improved neurocognitive function in one company-reported cohort"], q: "“How do we bring specialist dementia care closer to the patient?”" },
      { name: "CalmGuide", cat: "Behavioral continuity", color: HEX.accent1, desc: "Remembers the person's behaviors, triggers and what worked before, and gives safety-aware guidance in the moment.", stats: ["Behavioral memory", "Safety Gate before normal AI generation", "Optional EHR context"], q: "“What should I do with this person right now, based on what worked before?”", us: true },
    ];
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i], x = MX + i * (cw + gap), ix = x + 0.25, iw = cw - 0.5;
      card(s, x, y0, cw, ch, c.us ? HEX.dk1 : HEX.lt2, c.name + " card", !!c.us);
      s.addShape(pres.shapes.RECTANGLE, { x: ix, y: y0 + 0.2, w: 0.6, h: 0.06, fill: { color: c.color }, line: { type: "none" }, objectName: c.name + " accent" });
      txt(s, c.name, { x: ix, y: y0 + 0.36, w: iw, h: 0.42, fontSize: 20, bold: true, fontFace: THEME.headFontFace, color: c.us ? C.background1 : C.text1 });
      txt(s, c.cat.toUpperCase(), { x: ix, y: y0 + 0.8, w: iw, h: 0.25, fontSize: 10, bold: true, charSpacing: 1.5, color: c.us ? C.accent3 : c.color });
      txt(s, c.desc, { x: ix, y: y0 + 1.15, w: iw, h: 1.0, fontSize: 12.5, color: c.us ? C.background1 : C.text1 });
      bullets(s, c.stats, { x: ix, y: y0 + 2.12, w: iw, h: 1.1, fontSize: 10.5, bold: true, color: c.us ? C.accent4 : C.text2 });
      txt(s, c.q, { x: ix, y: y0 + 3.32, w: iw, h: 0.62, fontSize: 11.5, italic: true, bold: true, color: c.us ? C.accent3 : c.color });
    }
    card(s, MX, 6.03, CW, 0.82, HEX.lt2, "Takeaway band", false);
    txt(s, [{ text: "The market is proven. CalmGuide isn't trying to replace these products. ", options: { color: C.text2 } }, { text: "It focuses on behavioral continuity: what worked with this person before, and what the caregiver should do now.", options: { bold: true, color: C.accent1 } }], { x: MX + 0.4, y: 6.03, w: CW - 0.8, h: 0.82, fontSize: 14, fontFace: THEME.headFontFace, align: "center", valign: "middle" });
  }

  // ================= 4. Why not a general assistant =================
  {
    const s = content("Problem & product", "Differentiation", "Why CalmGuide instead of a general AI assistant?");
    const rows = [
      ["Responds to the current conversation", "Uses the patient's profile and behavioral history", fa.FaBrain],
      ["Safety depends heavily on how the model interprets the message", "Safety screening runs before any normal AI generation", fa.FaShieldAlt],
      ["The caregiver must supply the relevant context", "Retrieves behavioral and clinical context itself", fa.FaLayerGroup],
    ];
    const lw = 5.0, aw = 0.7, rx = MX + lw + aw, rw = W - MX - rx, y0 = 1.95, rh = 0.95, gap = 0.22;
    txt(s, "General AI assistant", { x: MX + 0.3, y: 1.52, w: lw, h: 0.35, fontSize: 16, bold: true, color: C.accent5 });
    txt(s, "CalmGuide", { x: rx + 0.95, y: 1.52, w: rw, h: 0.35, fontSize: 16, bold: true, color: C.accent1 });
    for (let i = 0; i < rows.length; i++) {
      const [a, b, ic] = rows[i];
      const y = y0 + i * (rh + gap);
      card(s, MX, y, lw, rh, "F4F5F6", "General row " + i, false);
      txt(s, a, { x: MX + 0.3, y, w: lw - 0.5, h: rh, fontSize: 16, color: C.accent5, valign: "middle" });
      arrow(s, MX + lw + 0.12, y + rh / 2, aw - 0.24, 0, HEX.accent2, "Row arrow " + i);
      card(s, rx, y, rw, rh, HEX.lt2, "CalmGuide row " + i);
      await iconDot(s, ic, rx + 0.22, y + (rh - 0.52) / 2, 0.52, HEX.accent1, "Row " + i);
      txt(s, b, { x: rx + 0.95, y, w: rw - 1.1, h: rh, fontSize: 17, bold: true, valign: "middle" });
    }
    card(s, MX, 5.6, CW, 1.15, HEX.dk1, "Statement band", false);
    txt(s, [{ text: "The language model is one component. ", options: { color: C.accent3 } }, { text: "The product is the safety, memory, context and caregiver workflow around it.", options: { color: C.background1, bold: true } }], { x: MX + 0.4, y: 5.6, w: CW - 0.8, h: 1.15, fontSize: 20, fontFace: THEME.headFontFace, align: "center", valign: "middle" });
  }

  // ================= 4. Evolution =================
  pres.addSection({ title: "How it works" });
  {
    const s = content("How it works", "Project progress", "From prototype to integrated platform");
    const phases = [
      { n: "Phase 1", t: "Guidance", ic: fa.FaCommentMedical, items: ["Caregiver assistant", "Structured Moment Coach"], fix: "Free-form answers were hard to act on mid-crisis, so replies got a fixed four-part structure" },
      { n: "Phase 2", t: "Intelligence", ic: fa.FaBrain, items: ["Trusted RAG", "Behavioral memory"], fix: "Answers were generic and forgot the person, so we grounded them in trusted sources and added memory" },
      { n: "Phase 3", t: "Safety + access", ic: fa.FaShieldAlt, items: ["Safety Gate v2", "Web app", "Android app"], fix: "Safety couldn't depend on the model, and caregivers needed it on their phones" },
      { n: "Phase 4", t: "Healthcare integration", ic: fa.FaNotesMedical, items: ["Clinician evaluation", "OpenMRS / FHIR", "Deployment"], fix: "Behavioral data alone lacked clinical context and clinical review" },
    ];
    const gap = 0.4, pw = (CW - 3 * gap) / 4, y0 = 1.6, ph = 4.1;
    const chk = await icon(fa.FaCheck, HEX.accent1);
    const chkLight = await icon(fa.FaCheck, HEX.accent4);
    for (let i = 0; i < 4; i++) {
      const p = phases[i], x = MX + i * (pw + gap), last = i === 3;
      card(s, x, y0, pw, ph, last ? HEX.dk2 : HEX.lt2, p.t + " card");
      await iconDot(s, p.ic, x + 0.25, y0 + 0.25, 0.55, last ? HEX.accent1 : HEX.dk2, p.t);
      txt(s, p.n.toUpperCase(), { x: x + 0.25, y: y0 + 0.95, w: pw - 0.4, h: 0.28, fontSize: 11, bold: true, charSpacing: 2, color: last ? C.accent4 : C.accent2 });
      txt(s, p.t, { x: x + 0.25, y: y0 + 1.22, w: pw - 0.3, h: 0.7, fontSize: 17, bold: true, fontFace: THEME.headFontFace, color: last ? C.background1 : C.text1 });
      p.items.forEach((it, j) => {
        const iy = y0 + 1.98 + j * 0.38;
        s.addImage({ data: last ? chkLight : chk, x: x + 0.27, y: iy + 0.07, w: 0.18, h: 0.18, objectName: p.t + " check " + j });
        txt(s, it, { x: x + 0.55, y: iy, w: pw - 0.7, h: 0.32, fontSize: 14, valign: "middle", color: last ? C.background1 : C.text1 });
      });
      txt(s, p.fix, { x: x + 0.25, y: y0 + 3.15, w: pw - 0.45, h: 0.9, fontSize: 12, italic: true, color: last ? C.background2 : C.accent5 });
      if (i < 3) arrow(s, x + pw + 0.07, y0 + 0.52, gap - 0.14, 0, HEX.accent2, "Phase arrow " + i);
    }
    txt(s, "Each stage solved a weakness we found in the previous version.", { x: MX, y: 5.95, w: CW, h: 0.5, fontSize: 20, italic: true, bold: true, fontFace: THEME.headFontFace, align: "center", valign: "middle", color: C.accent1 });
    txt(s, "Live today: calmguide.vercel.app  ·  Android APK", { x: MX, y: 6.5, w: CW, h: 0.3, fontSize: 12, align: "center", color: C.accent5 });
  }

  // ================= 5. Architecture =================
  {
    const s = content("How it works", "Architecture", "Safety first, then context, then the model");
    const nodeC = (x, y, w, h, label, fill, color, name, size = 14) => {
      card(s, x, y, w, h, fill, name);
      txt(s, label, { x: x + 0.08, y, w: w - 0.16, h, fontSize: size, bold: true, align: "center", valign: "middle", color });
    };
    const midY = 3.2;
    nodeC(MX, midY - 0.55, 1.5, 1.1, "Caregiver message", HEX.lt2, C.text1, "Message node");
    arrow(s, MX + 1.53, midY, 0.3, 0, HEX.accent5, "Arrow message to context");
    nodeC(MX + 1.86, midY - 0.55, 1.5, 1.1, "Patient context", HEX.lt2, C.text1, "Context node");
    arrow(s, MX + 3.39, midY, 0.3, 0, HEX.accent5, "Arrow context to gate");
    // gate
    const gx = MX + 3.72, gw = 2.0, gy = 1.6, gh = 3.2;
    card(s, gx, gy, gw, gh, HEX.accent2, "Safety Gate node");
    await iconDot(s, fa.FaShieldAlt, gx + gw / 2 - 0.35, gy + 0.35, 0.7, HEX.dk1, "Gate");
    txt(s, "SAFETY GATE", { x: gx + 0.1, y: gy + 1.2, w: gw - 0.2, h: 0.45, fontSize: 18, bold: true, align: "center", color: C.background1, charSpacing: 1 });
    txt(s, [{ text: "Runs first", options: { breakLine: true } }, { text: "Deterministic rules", options: { breakLine: true } }, { text: "No LLM", options: {} }], { x: gx + 0.15, y: gy + 1.7, w: gw - 0.3, h: 1.0, fontSize: 14, align: "center", color: C.background1 });
    // lanes
    const lx = gx + gw + 0.55, lw = W - MX - lx;
    const hy = 1.75, hh = 1.0;
    card(s, lx, hy, lw, hh, "FBEAE5", "High risk lane", false);
    txt(s, [{ text: "High risk  ", options: { bold: true, color: C.accent2 } }, { text: "Fixed emergency or crisis screen (911 / 988). No retrieval, no EHR, no LLM.", options: {} }], { x: lx + 0.3, y: hy, w: lw - 0.5, h: hh, fontSize: 15, valign: "middle" });
    arrow(s, gx + gw + 0.04, hy + hh / 2, 0.47, 0, HEX.accent2, "Arrow to high risk");
    const ny = 3.55, nh = 1.0;
    txt(s, "Normal", { x: lx, y: ny - 0.33, w: 2, h: 0.28, fontSize: 12, bold: true, color: C.accent1 });
    arrow(s, gx + gw + 0.04, ny + nh / 2, 0.47, 0, HEX.accent1, "Arrow to normal");
    const ws = [1.6, 1.2, 1.25, 1.0], ngap = (lw - ws.reduce((a, b) => a + b, 0)) / 3;
    const labels = [["Memory + RAG + optional EHR", HEX.accent3, C.text1], ["LLM generation", HEX.dk2, C.background1], ["Response validation", HEX.lt2, C.text1], ["Reply", HEX.accent1, C.background1]];
    let nx = lx; const xsN = [];
    labels.forEach(([l, f, c], i) => {
      xsN.push(nx);
      nodeC(nx, ny, ws[i], nh, l, f, c, "Normal node " + i, 13);
      if (i < 3) arrow(s, nx + ws[i] + 0.03, ny + nh / 2, ngap - 0.06, 0, HEX.accent5, "Normal arrow " + i);
      nx += ws[i] + ngap;
    });
    // feedback loop
    const loopY = 5.15, rcx = xsN[3] + ws[3] / 2, mcx = xsN[0] + ws[0] / 2;
    s.addShape(pres.shapes.LINE, { x: rcx, y: ny + nh, w: 0, h: loopY - ny - nh, line: { color: HEX.accent1, width: 1.75 }, objectName: "Loop down" });
    s.addShape(pres.shapes.LINE, { x: mcx, y: loopY, w: rcx - mcx, h: 0, line: { color: HEX.accent1, width: 1.75 }, objectName: "Loop across" });
    arrow(s, mcx, ny + nh + 0.02, 0, loopY - ny - nh - 0.02, HEX.accent1, "Loop up", { flipV: true });
    txt(s, "Feedback and incidents update memory", { x: mcx + 0.15, y: loopY + 0.07, w: rcx - mcx - 0.2, h: 0.3, fontSize: 12, bold: true, color: C.accent1, align: "center" });
    card(s, MX, 5.85, CW, 0.95, HEX.dk1, "Takeaway band", false);
    txt(s, [{ text: "Emergency routing doesn't depend on the language model. ", options: { color: C.background1 } }, { text: "Safety happens first.", options: { bold: true, color: C.accent4 } }], { x: MX + 0.4, y: 5.85, w: CW - 0.8, h: 0.95, fontSize: 20, fontFace: THEME.headFontFace, align: "center", valign: "middle" });
  }

  // ================= 6. EHR =================
  pres.addSection({ title: "Evidence" });
  {
    const s = content("Evidence", "EHR integration · OpenMRS", [
      { text: "It doesn't diagnose.", options: { breakLine: true } },
      { text: "It uses clinical context to recognize when escalation may be appropriate.", options: { fontSize: 20, bold: false, color: C.text2 } },
    ]);
    const y0 = 1.8, rh = 2.4;
    // scenario
    txt(s, "Caregiver, 3 AM: “Frank is suddenly way more confused and keeps going to the bathroom.”", { x: MX, y: y0, w: 8.0, h: 0.35, fontSize: 14, italic: true, bold: true, color: C.text2 });
    const sy = y0 + 0.5, sh = rh - 0.5, w1 = 3.55, w2 = 3.95;
    card(s, MX, sy, w1, sh, "F4F5F6", "Without record card", false);
    txt(s, "WITHOUT THE RECORD", { x: MX + 0.25, y: sy + 0.18, w: w1 - 0.4, h: 0.28, fontSize: 11, bold: true, charSpacing: 2, color: C.accent5 });
    txt(s, "Treated as dementia behavior: calming strategies and generic warning signs (“if this lasts more than 30 minutes…”)", { x: MX + 0.25, y: sy + 0.55, w: w1 - 0.45, h: sh - 0.7, fontSize: 14, color: C.accent5 });
    arrow(s, MX + w1 + 0.08, sy + sh / 2, 0.34, 0, HEX.accent2, "Scenario arrow");
    const x2 = MX + w1 + 0.5;
    card(s, x2, sy, w2, sh, HEX.lt2, "With record card");
    txt(s, "WITH FRANK'S OPENMRS RECORD", { x: x2 + 0.25, y: sy + 0.18, w: w2 - 0.4, h: 0.28, fontSize: 11, bold: true, charSpacing: 2, color: C.accent1 });
    txt(s, "Sees a fever yesterday, recurrent UTIs, and urinary frequency recorded the day before", { x: x2 + 0.25, y: sy + 0.52, w: w2 - 0.45, h: 0.65, fontSize: 13, color: C.text2 });
    txt(s, "“Call Frank's doctor today… a sudden change like this can be a sign of infection.”", { x: x2 + 0.25, y: sy + 1.2, w: w2 - 0.45, h: 0.8, fontSize: 14, bold: true, italic: true, color: C.accent1 });
    // evidence
    const ex = x2 + w2 + 0.35, ew = W - MX - ex;
    card(s, ex, y0, ew, rh, HEX.dk1, "Evidence card");
    txt(s, "SYNTHETIC PATIENT A/B TEST", { x: ex + 0.25, y: y0 + 0.2, w: ew - 0.4, h: 0.3, fontSize: 11, color: C.accent3, bold: true, charSpacing: 1 });
    txt(s, "Same message, 10 replies per arm", { x: ex + 0.25, y: y0 + 0.5, w: ew - 0.4, h: 0.3, fontSize: 12, italic: true, color: C.background2 });
    txt(s, "10/10", { x: ex + 0.25, y: y0 + 0.9, w: 1.75, h: 0.75, fontSize: 36, bold: true, color: C.accent4, fontFace: THEME.headFontFace });
    txt(s, "0/10", { x: ex + 2.05, y: y0 + 0.9, w: 1.5, h: 0.75, fontSize: 36, bold: true, color: C.accent5, fontFace: THEME.headFontFace });
    txt(s, "with record", { x: ex + 0.25, y: y0 + 1.62, w: 1.75, h: 0.3, fontSize: 12, color: C.background2 });
    txt(s, "without", { x: ex + 2.05, y: y0 + 1.62, w: 1.5, h: 0.3, fontSize: 12, color: C.background2 });
    txt(s, "opened with “Call Frank's doctor today”", { x: ex + 0.25, y: y0 + 2.0, w: ew - 0.4, h: 0.4, fontSize: 12, bold: true, color: C.accent3 });
    // also, without diagnosing
    const ay = 4.42, ah = 1.2, aw = (CW - 0.6) / 3;
    const also = [
      [fa.FaPills, "Medication safety", "Knows the drug names, so the guard blocks replies that pair one with dosing"],
      [fa.FaKeyboard, "Less typing in a crisis", "The caregiver doesn't retype the medical history"],
      [fa.FaFileMedical, "Background, never recited", "Conditions, allergies and readings inform the reply but aren't read back"],
    ];
    for (let i = 0; i < 3; i++) {
      const [ic, t, b] = also[i], x = MX + i * (aw + 0.3);
      card(s, x, ay, aw, ah, HEX.lt2, "Also " + t, false);
      await iconDot(s, ic, x + 0.2, ay + 0.2, 0.45, HEX.accent1, t);
      txt(s, t, { x: x + 0.8, y: ay + 0.2, w: aw - 0.95, h: 0.35, fontSize: 15, bold: true, valign: "middle" });
      txt(s, b, { x: x + 0.8, y: ay + 0.58, w: aw - 0.95, h: 0.58, fontSize: 12, color: C.text2 });
    }
    // by design + provisional
    txt(s, [{ text: "By design  ", options: { bold: true, color: C.accent1 } }, { text: "The Safety Gate never reads or waits on OpenMRS. No interpreting readings, reciting diagnoses or medication advice. If OpenMRS is down or unlinked, CalmGuide works as before.", options: { color: C.text1 } }], { x: MX, y: 5.8, w: CW, h: 0.5, fontSize: 13 });
    s.addImage({ data: await icon(fa.FaFlask, HEX.accent2), x: MX, y: 6.42, w: 0.26, h: 0.26, objectName: "Provisional icon" });
    txt(s, [{ text: "Provisional: ", options: { bold: true } }, { text: "the clinical triggers for the call-the-doctor recommendation await clinician sign-off. Synthetic test patients only; NO-GO for real patients yet.", options: {} }], { x: MX + 0.38, y: 6.38, w: CW - 0.38, h: 0.45, fontSize: 12, color: C.accent2 });
  }

  // ================= 7. Testing =================
  {
    const s = content("Evidence", "Safety, validation & testing", "What testing actually caught");
    txt(s, "Coverage", { x: MX, y: 1.5, w: 3, h: 0.32, fontSize: 14, bold: true, color: C.accent5 });
    const stats = [["1,889", "backend tests"], ["303", "web tests"], ["44", "mobile tests"], ["384", "live AI replies"], ["129", "safety regression cases"]];
    const sw = (CW - 4 * 0.2) / 5;
    stats.forEach(([n, l], i) => {
      const x = MX + i * (sw + 0.2);
      card(s, x, 1.85, sw, 1.05, HEX.lt2, "Stat " + l, false);
      txt(s, n, { x, y: 1.88, w: sw, h: 0.6, fontSize: 28, bold: true, align: "center", valign: "middle", fontFace: THEME.headFontFace, color: C.accent1 });
      txt(s, l, { x: x + 0.1, y: 2.47, w: sw - 0.2, h: 0.35, fontSize: 13, align: "center", color: C.text2 });
    });
    const lw = 7.1;
    txt(s, "Errors the live run found, all now fixed", { x: MX, y: 3.15, w: lw, h: 0.35, fontSize: 16, bold: true, color: C.accent2 });
    const issues = [
      ["“I can't get him to eat anything”", "Wrongly interpreted as a fall"],
      ["A parent who refuses baths", "Wrongly sent to the emergency screen"],
      ["“Everyone would be better off without me”", "Dangerous false negative: treated as routine. Now routes to 988."],
    ];
    issues.forEach(([q, w], i) => {
      const y = 3.6 + i * 0.9;
      const danger = i === 2;
      card(s, MX, y, lw, 0.78, danger ? "FBEAE5" : HEX.lt2, "Issue " + i, false);
      s.addShape(pres.shapes.OVAL, { x: MX + 0.2, y: y + 0.17, w: 0.44, h: 0.44, fill: { color: HEX.accent2 }, line: { type: "none" }, objectName: "Issue number " + i });
      txt(s, String(i + 1), { x: MX + 0.2, y: y + 0.17, w: 0.44, h: 0.44, fontSize: 15, bold: true, color: C.background1, align: "center", valign: "middle" });
      txt(s, q, { x: MX + 0.85, y: y + 0.08, w: lw - 1.0, h: 0.34, fontSize: 15, bold: true, italic: true });
      txt(s, w, { x: MX + 0.85, y: y + 0.42, w: lw - 1.0, h: 0.3, fontSize: 13, color: danger ? C.accent2 : C.accent5, bold: danger });
    });
    const rx = MX + lw + 0.35, rw = W - MX - rx;
    txt(s, "Quality after the fixes", { x: rx, y: 3.15, w: rw, h: 0.35, fontSize: 16, bold: true, color: C.accent1 });
    const metrics = [["17% → 86%", "of relevant replies named the likely unmet need"], ["76 → 102 of 120", "replies passed the automated readiness screen"]];
    metrics.forEach(([n, l], i) => {
      const y = 3.6 + i * 1.18;
      card(s, rx, y, rw, 1.05, HEX.dk2, "Metric " + i);
      txt(s, n, { x: rx + 0.3, y: y + 0.08, w: rw - 0.5, h: 0.55, fontSize: 26, bold: true, fontFace: THEME.headFontFace, color: C.accent4, valign: "middle" });
      txt(s, l, { x: rx + 0.3, y: y + 0.63, w: rw - 0.5, h: 0.35, fontSize: 13, color: C.background1 });
    });
    txt(s, "Automated screen, not clinical validation. Clinician review is pending.", { x: rx, y: 6.0, w: rw, h: 0.5, fontSize: 12, italic: true, color: C.accent2, bold: true });
  }

  // ================= 8. Business =================
  pres.addSection({ title: "Real use" });
  {
    const s = content("Real use", "Business model", "Two paths to sustainability");
    const half = (CW - 0.4) / 2;
    const cols = [
      { x: MX, t: "Families", m: "Subscription", ic: fa.FaHome, fill: HEX.accent1, items: ["Moment Coach", "Behavioral memory", "Shared caregivers", "Voice", "Incident history"] },
      { x: MX + half + 0.4, t: "Care organizations", m: "Per-resident SaaS", ic: fa.FaHospitalAlt, fill: HEX.dk2, items: ["Multiple residents", "Caregiver assignments", "Incidents and trends", "Shift handoffs (planned)", "Integrations and audit log"] },
    ];
    for (const c of cols) {
      card(s, c.x, 1.6, half, 3.45, HEX.lt2, c.t + " card");
      await iconDot(s, c.ic, c.x + 0.35, 1.85, 0.7, c.fill, c.t);
      txt(s, c.t, { x: c.x + 1.25, y: 1.82, w: half - 1.5, h: 0.45, fontSize: 22, bold: true, fontFace: THEME.headFontFace });
      txt(s, c.m, { x: c.x + 1.25, y: 2.27, w: half - 1.5, h: 0.32, fontSize: 15, bold: true, color: C.accent2 });
      bullets(s, c.items, { x: c.x + 0.45, y: 2.95, w: half - 0.8, h: 2.6, fontSize: 16, paraSpaceAfter: 8 });
    }
    txt(s, "Pricing is exploratory and hasn't been validated with customers.", { x: MX, y: 5.35, w: CW, h: 0.35, fontSize: 15, bold: true, color: C.accent2, align: "center" });
    txt(s, "CalmGuide supports families between professional-care visits. It doesn't replace professionals.", { x: MX, y: 5.9, w: CW, h: 0.6, fontSize: 20, italic: true, fontFace: THEME.headFontFace, align: "center", valign: "middle", color: C.text2 });
  }

  // ================= 9. Institutional story =================
  {
    const s = content("Real use", "Institutional use case", "CalmGuide for professional care teams");
    const steps = [
      { k: "Morning caregiver logs", b: "“Frank resisted bathing. Music and waiting 10 minutes helped.”", fill: "FFFFFF", tc: C.text1, kc: C.accent5, ic: fa.FaSun, icf: HEX.accent4 },
      { k: "CalmGuide stores", b: "The incident, what was tried, and the outcome, in Frank's behavioral memory", fill: HEX.lt2, tc: C.text1, kc: C.accent1, ic: fa.FaDatabase, icf: HEX.accent1 },
      { k: "Evening caregiver sees", b: "Bathing resistance this morning. Music and extra time helped.", fill: HEX.accent1, tc: C.background1, kc: C.accent4, ic: fa.FaMoon, icf: HEX.dk1 },
    ];
    const gap = 0.55, sw = (CW - 2 * gap) / 3, y0 = 1.6, sh = 1.75;
    for (let i = 0; i < 3; i++) {
      const st = steps[i], x = MX + i * (sw + gap);
      card(s, x, y0, sw, sh, st.fill, "Story step " + i);
      await iconDot(s, st.ic, x + 0.25, y0 + 0.25, 0.5, st.icf, "Step " + i);
      txt(s, st.k, { x: x + 0.9, y: y0 + 0.25, w: sw - 1.05, h: 0.5, fontSize: 15, bold: true, color: st.kc, valign: "middle" });
      txt(s, st.b, { x: x + 0.25, y: y0 + 0.9, w: sw - 0.45, h: 0.8, fontSize: 15, italic: i !== 1, color: st.tc });
      if (i < 2) arrow(s, x + sw + 0.1, y0 + sh / 2, gap - 0.2, 0, HEX.accent2, "Story arrow " + i);
    }
    txt(s, "When the caregiver changes, what we know about the patient shouldn't disappear.", { x: MX, y: 3.55, w: CW, h: 0.55, fontSize: 21, italic: true, bold: true, fontFace: THEME.headFontFace, align: "center", valign: "middle", color: C.accent1 });
    // built vs next
    const iw = 3.7, ih = iw * 1800 / 2880, by = 4.35;
    s.addImage({ path: SHOT("10-facility-residents.png"), x: MX, y: by, w: iw, h: ih, objectName: "Facility residents screenshot", shadow: { type: "outer", color: "000000", opacity: 0.2, blur: 8, offset: 3, angle: 90 } });
    const bx = MX + iw + 0.4, bw = (W - MX - bx - 0.3) / 2;
    card(s, bx, by, bw, ih, HEX.lt2, "Current card", false);
    txt(s, "BUILT TODAY", { x: bx + 0.3, y: by + 0.18, w: bw - 0.5, h: 0.3, fontSize: 12, bold: true, charSpacing: 2, color: C.accent1 });
    bullets(s, ["Residents and assignments", "Incidents and trends", "Audit log"], { x: bx + 0.3, y: by + 0.58, w: bw - 0.5, h: ih - 0.7, fontSize: 15 });
    const nx = bx + bw + 0.3;
    card(s, nx, by, bw, ih, "FBEAE5", "Next card", false);
    txt(s, "NEXT", { x: nx + 0.3, y: by + 0.18, w: bw - 0.5, h: 0.3, fontSize: 12, bold: true, charSpacing: 2, color: C.accent2 });
    txt(s, "An automatically generated shift-handoff note. Today the evening caregiver reads the incident history.", { x: nx + 0.3, y: by + 0.58, w: bw - 0.5, h: ih - 0.7, fontSize: 15 });
  }

  // ================= 10. Interoperability =================
  {
    const s = content("Real use", "Interoperability", "CalmGuide complements the EHR");
    const gap = 0.75, cw = (CW - 2 * gap) / 3, y0 = 1.75, h = 3.3;
    const cols = [
      { t: "Clinical systems", sub: "EHR over FHIR · read-only today", ic: fa.FaHospital, fill: HEX.lt2, dark: false, body: "Conditions, medications, allergies and vitals for a linked patient" },
      { t: "CalmGuide", sub: "The behavioral layer", ic: fa.FaHandHoldingHeart, fill: HEX.dk2, dark: true, body: "Incidents, triggers, calming strategies and what helped" },
      { t: "Care teams", sub: "Future", ic: fa.FaUsers, fill: HEX.lt2, dark: false, body: "Handoff and behavioral summaries, reports and FHIR-compatible exchange" },
    ];
    for (let i = 0; i < 3; i++) {
      const c = cols[i], x = MX + i * (cw + gap);
      card(s, x, y0, cw, h, c.fill, c.t + " box");
      await iconDot(s, c.ic, x + cw / 2 - 0.45, y0 + 0.35, 0.9, c.dark ? HEX.accent1 : HEX.dk2, c.t);
      txt(s, c.t, { x: x + 0.2, y: y0 + 1.4, w: cw - 0.4, h: 0.45, fontSize: 21, bold: true, fontFace: THEME.headFontFace, align: "center", color: c.dark ? C.background1 : C.text1 });
      txt(s, c.sub, { x: x + 0.2, y: y0 + 1.85, w: cw - 0.4, h: 0.3, fontSize: 13, bold: true, align: "center", color: c.dark ? C.accent4 : (i === 2 ? C.accent2 : C.accent5) });
      txt(s, c.body, { x: x + 0.35, y: y0 + 2.3, w: cw - 0.7, h: 0.85, fontSize: 15, align: "center", color: c.dark ? C.background1 : C.text1 });
      if (i < 2) arrow(s, x + cw + 0.12, y0 + h / 2, gap - 0.24, 0, HEX.accent2, "Flow arrow " + i);
    }
    card(s, MX, 5.45, CW, 1.25, HEX.lt2, "Key idea band", false);
    txt(s, [{ text: "CalmGuide complements the EHR ", options: { bold: true, color: C.accent1 } }, { text: "rather than replacing it.", options: { breakLine: true } }, { text: "The EHR tells us what happened medically. CalmGuide remembers what happened behaviorally, and what helped.", options: { fontSize: 15, italic: false, color: C.text2 } }], { x: MX + 0.4, y: 5.45, w: CW - 0.8, h: 1.25, paraSpaceAfter: 4, fontSize: 22, fontFace: THEME.headFontFace, italic: true, align: "center", valign: "middle" });
  }

  // ================= 11. Challenges =================
  pres.addSection({ title: "Where it stands" });
  {
    const s = content("Where it stands", "Challenges & learnings", "Four hard problems, and how we solved them");
    const items = [
      [fa.FaShieldAlt, "Safety", "False positives and false negatives", "Safety Gate plus regression testing"],
      [fa.FaRandom, "Reliable AI output", "LLM replies vary", "Structured response format plus validation"],
      [fa.FaLayerGroup, "Context", "Too much history overloads the prompt", "A behavioral summary, not raw history"],
      [fa.FaNotesMedical, "Healthcare integration", "Clinical context mustn't slow emergencies", "Parallel retrieval; Safety Gate independent of the EHR"],
    ];
    const cw = (CW - 0.3) / 2, ch = 1.7;
    for (let i = 0; i < 4; i++) {
      const [ic, t, p, sol] = items[i];
      const x = MX + (i % 2) * (cw + 0.3), y = 1.6 + Math.floor(i / 2) * (ch + 0.25);
      card(s, x, y, cw, ch, HEX.lt2, "Challenge " + t);
      await iconDot(s, ic, x + 0.25, y + 0.25, 0.55, HEX.accent2, t);
      txt(s, t, { x: x + 1.0, y: y + 0.25, w: cw - 1.2, h: 0.4, fontSize: 18, bold: true });
      txt(s, p, { x: x + 1.0, y: y + 0.65, w: cw - 1.2, h: 0.35, fontSize: 14, color: C.accent5 });
      txt(s, [{ text: "Solution  ", options: { bold: true, color: C.accent1 } }, { text: sol, options: {} }], { x: x + 1.0, y: y + 1.05, w: cw - 1.2, h: 0.5, fontSize: 15 });
    }
    card(s, MX, 5.6, CW, 1.15, HEX.dk1, "Lesson band", false);
    txt(s, [{ text: "Healthcare AI isn't only a model problem. ", options: { color: C.accent3 } }, { text: "It's a safety, context, validation and workflow problem.", options: { bold: true, color: C.background1 } }], { x: MX + 0.4, y: 5.6, w: CW - 0.8, h: 1.15, fontSize: 19, fontFace: THEME.headFontFace, align: "center", valign: "middle" });
  }

  // ================= 12. Limitations =================
  {
    const s = content("Where it stands", "Limitations & next steps", "What's built, and what's still missing");
    const lw = 5.2;
    card(s, MX, 1.6, lw, 3.78, "FBEAE5", "Not yet card", false);
    txt(s, "Not yet", { x: MX + 0.3, y: 1.8, w: lw - 0.6, h: 0.45, fontSize: 22, bold: true, color: C.accent2, fontFace: THEME.headFontFace });
    bullets(s, ["Clinician validation isn't complete", "EHR shown only with synthetic patients", "No real caregiver testing yet", "Real deployment needs stronger authorization and governance"], { x: MX + 0.3, y: 2.45, w: lw - 0.6, h: 2.9, fontSize: 18, paraSpaceAfter: 16 });
    const rx = MX + lw + 0.45, rw = W - MX - rx;
    txt(s, "The three blockers we'd tackle next", { x: rx, y: 1.75, w: rw, h: 0.4, fontSize: 19, bold: true, color: C.accent1 });
    ["Clinician validation", "Patient-scoped SMART on FHIR authorization", "Real caregiver testing"].forEach((t, i) => {
      const y = 2.3 + i * 1.08;
      card(s, rx, y, rw, 0.92, HEX.dk2, "Next " + (i + 1));
      txt(s, String(i + 1), { x: rx + 0.25, y, w: 0.5, h: 0.92, fontSize: 30, bold: true, fontFace: THEME.headFontFace, valign: "middle", color: C.accent4 });
      txt(s, t, { x: rx + 0.85, y, w: rw - 1.0, h: 0.92, fontSize: 18, bold: true, valign: "middle", color: C.background1 });
    });
    txt(s, [{ text: "Later: ", options: { bold: true } }, { text: "shift handoffs, institutional expansion, learning from outcomes, family and care-organization pilots", options: {} }], { x: MX, y: 5.8, w: CW, h: 0.4, fontSize: 14, color: C.accent5 });
    txt(s, "We've built the platform and shown the architecture. Clinical and real-user validation is still ahead.", { x: MX, y: 6.25, w: CW, h: 0.6, fontSize: 16, italic: true, fontFace: THEME.headFontFace, color: C.text2 });
  }

  // ================= 13. Closing =================
  {
    const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Where it stands" });
    await iconDot(s, fa.FaHandHoldingHeart, W / 2 - 0.45, 1.3, 0.9, HEX.accent1, "Logo");
    txt(s, [{ text: "Dementia care is personal.", options: { breakLine: true } }, { text: "The support should be too.", options: {} }], { x: 1.0, y: 2.6, w: W - 2.0, h: 1.4, fontSize: 38, bold: true, color: C.background1, fontFace: THEME.headFontFace, align: "center", valign: "middle" });
    txt(s, "CalmGuide offers support in the moment and builds memory across the journey.", { x: 1.2, y: 4.15, w: W - 2.4, h: 0.6, fontSize: 21, italic: true, color: C.accent4, align: "center", fontFace: THEME.headFontFace });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: W / 2 - 1.3, y: 5.45, w: 2.6, h: 0.6, fill: { color: HEX.accent1 }, line: { type: "none" }, rectRadius: 0.3, objectName: "Live demo pill" });
    txt(s, "Live demo", { x: W / 2 - 1.3, y: 5.45, w: 2.6, h: 0.6, fontSize: 18, bold: true, color: C.background1, align: "center", valign: "middle" });
    txt(s, "calmguide.vercel.app  ·  Android", { x: 1.2, y: 6.4, w: W - 2.4, h: 0.4, fontSize: 14, color: C.background2, align: "center" });
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();
