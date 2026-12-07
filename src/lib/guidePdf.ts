"use client";

// Branded, multi-page interview report (text stays selectable).
type Q = { section: string; q: string; why: string; tip: string; olq?: string; followUps?: string[] };
type Swot = { strengths: string[]; weaknesses: string[]; opportunities: string[]; threats: string[] };
export type ReportGuide = { summary: string; weakSpots: string[]; questions: Q[]; direction: string[]; swot?: Swot };

type RGB = [number, number, number];
const NAVY: RGB = [12, 37, 86], BLUE: RGB = [28, 76, 176], GOLD: RGB = [232, 170, 0], OLIVE: RGB = [74, 122, 46], INK: RGB = [30, 41, 59], MUTED: RGB = [100, 116, 139], TINT: RGB = [244, 247, 252];
const W = 210, H = 297, M = 18, CW = W - M * 2, TOP = 28, BOTTOM = H - 20;

async function dataUrl(src: string) {
  const blob = await (await fetch(src)).blob();
  return new Promise<string>((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = bad; r.readAsDataURL(blob); });
}
const ascii = (t: string) => t.replace(/[^\x20-\x7e]/g, (c) => ({ "“": '"', "”": '"', "’": "'", "‘": "'", "–": "-", "—": "-", "₹": "Rs ", "→": "->", "…": "...", "‑": "-", "·": "|" })[c] ?? "");

export async function saveReport(g: ReportGuide, title: string, name: string, img?: { logo: string; mark: string }, bank?: [string, string[]][]) {
  const { jsPDF, GState } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const pics = img ?? { logo: await dataUrl("/brand/emblem-pdf.jpg"), mark: await dataUrl("/brand/emblem-watermark.png") };
  const faint = (o: number) => doc.setGState(new GState({ opacity: o }));
  const watermark = () => {
    doc.addImage(pics.mark, "PNG", W / 2 - 55, H / 2 - 55, 110, 110, "mark", "FAST");
   
  };
  let y = 0;

  const font = (size: number, bold = false, color: RGB = INK) => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(...color); };
  const lines = (t: string, w: number, size: number, bold = false) => { font(size, bold); return doc.splitTextToSize(ascii(t), w) as string[]; };
  const lh = (size: number) => size * 0.42;
  const fill = (c: RGB) => doc.setFillColor(...c);
  const stripe = (yy: number) => { const t = W / 3; fill(OLIVE); doc.rect(0, yy, t, 1.2, "F"); fill(NAVY); doc.rect(t, yy, t, 1.2, "F"); doc.setFillColor(59, 156, 255); doc.rect(t * 2, yy, t, 1.2, "F"); };
  const header = () => {
    doc.addImage(pics.logo, "JPEG", M, 7, 10, 10, "logo", "FAST");
    font(10, true, NAVY); doc.text("SSB", M + 12, 11.4); font(6, true, BLUE); doc.text("MADE SIMPLE", M + 12, 14.8);
    font(8, false, MUTED); doc.text(ascii(title).slice(0, 60), W - M, 12.6, { align: "right" });
    stripe(20);
  };
  const page = () => { doc.addPage(); header(); y = TOP; };
  const need = (h: number) => { if (y + h > BOTTOM) page(); };
  const write = (rows: string[], x: number, size: number, bold: boolean, color: RGB) => { font(size, bold, color); rows.forEach((r) => { doc.text(r, x, y); y += lh(size); }); };

  // Cover: simple navy band with the logo
  fill(NAVY); doc.rect(0, 0, W, 54, "F"); stripe(54);
  doc.setFillColor(255, 255, 255); doc.roundedRect(M, 12, 18, 18, 2.5, 2.5, "F"); doc.addImage(pics.logo, "JPEG", M + 1.2, 13.2, 15.6, 15.6, "logo", "FAST");
  font(20, true, [255, 255, 255]); doc.text("Personal Interview Report", M + 24, 21);
  font(9.5, false, [214, 224, 244]); doc.text(ascii(name ? `${name}  |  ${title}` : title).slice(0, 80), M + 24, 28);
  font(8, false, [160, 178, 212]); doc.text(`SSB Made Simple  |  ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}  |  ${g.questions.length} questions`, M, 44);
  y = 66;

  const heading = (t: string) => {
    need(16); y += 2;
    font(12.5, true, NAVY); doc.text(ascii(t), M, y);
    fill(GOLD); doc.rect(M, y + 2, 14, 0.8, "F"); y += 8;
  };

  // Summary
  if (g.summary) {
    const r = lines(g.summary, CW - 10, 10);
    const h = r.length * lh(10) + 13;
    doc.setFillColor(238, 243, 255); doc.roundedRect(M, y, CW, h, 3, 3, "F"); fill(BLUE); doc.rect(M, y, 1.4, h, "F");
    font(7.5, true, BLUE); doc.text("YOUR PROFILE IN SHORT", M + 5, y + 6); y += 11; write(r, M + 5, 10, false, INK); y += 5;
  }

  // SWOT 2x2
  if (g.swot && Object.values(g.swot).some((v) => v.length)) {
    const boxes: [keyof Swot, string, RGB, RGB][] = [["strengths", "STRENGTHS", [22, 128, 61], [236, 253, 243]], ["weaknesses", "WEAKNESSES", [185, 28, 28], [254, 242, 242]], ["opportunities", "OPPORTUNITIES", [3, 105, 161], [240, 249, 255]], ["threats", "THREATS", [180, 83, 9], [255, 251, 235]]];
    const bw = (CW - 4) / 2;
    const body = boxes.map(([k]) => g.swot![k].flatMap((p) => lines(`- ${p}`, bw - 8, 8.5)));
    heading("SWOT from your PIQ");
    for (let row = 0; row < 2; row++) {
      const h = Math.max(...[0, 1].map((c) => body[row * 2 + c].length)) * lh(8.5) + 12;
      need(h + 4);
      [0, 1].forEach((c) => {
        const [, label, col, bg] = boxes[row * 2 + c];
        const x = M + c * (bw + 4);
        doc.setFillColor(...bg); doc.roundedRect(x, y, bw, h, 2.5, 2.5, "F"); doc.setFillColor(...col); doc.rect(x, y + 2.5, 1.2, h - 5, "F");
        font(7.5, true, col); doc.text(label, x + 4, y + 6);
        const save = y; y += 10.5; write(body[row * 2 + c], x + 4, 8.5, false, INK); y = save;
      });
      y += h + 4;
    }
  }

  // Weak spots
  if (g.weakSpots.length) {
    const r = g.weakSpots.map((w) => lines(w, CW - 14, 9));
    const h = r.reduce((n, x) => n + x.length * lh(9) + 1.5, 0) + 12;
    need(h + 4);
    doc.setFillColor(255, 248, 225); doc.roundedRect(M, y, CW, h, 3, 3, "F");
    font(7.5, true, [146, 102, 0]); doc.text("FIX OR BE READY TO EXPLAIN", M + 5, y + 6.5); y += 11.5;
    r.forEach((x) => { fill([217, 119, 6]); doc.circle(M + 6.5, y - 1.1, 0.8, "F"); write(x, M + 10, 9, false, INK); y += 1.5; });
    y += 5;
  }

  // Questions by section
  let section = "";
  g.questions.forEach((q, i) => {
    const num = `${i + 1}.`;
    const qRows = lines(q.q, CW - 9, 10.5, true);
    const meta = [q.olq && `OLQ: ${q.olq}`, q.why].filter(Boolean).join("  |  ");
    const metaRows = meta ? lines(meta, CW - 9, 8.5) : [];
    const fu = (q.followUps ?? []).flatMap((f) => lines(`Then: ${f}`, CW - 9, 9));
    const tipRows = q.tip ? lines(`Prepare: ${q.tip}`, CW - 9, 9) : [];
    const h = qRows.length * lh(10.5) + metaRows.length * lh(8.5) + fu.length * lh(9) + tipRows.length * lh(9) + 8;
    if (q.section !== section) { section = q.section; need(18 + h); heading(section); } else need(h);
    font(10.5, true, BLUE); doc.text(num, M, y);
    write(qRows, M + 9, 10.5, true, INK); y += 0.8;
    write(metaRows, M + 9, 8.5, false, MUTED);
    if (fu.length) { y += 0.8; write(fu, M + 9, 9, false, INK); }
    if (tipRows.length) { y += 0.8; write(tipRows, M + 9, 9, false, [22, 110, 55]); }
    y += 4;
  });

  // Direction checklist
  if (g.direction.length) {
    heading("Your direction before the SSB");
    g.direction.forEach((d) => {
      const r = lines(d, CW - 9, 9.5); need(r.length * lh(9.5) + 3);
      doc.setDrawColor(...NAVY); doc.setLineWidth(0.3); doc.rect(M, y - 3, 3.5, 3.5, "S");
      write(r, M + 8, 9.5, false, INK); y += 2;
    });
  }

  // Standard IO question bank
  if (bank?.length) {
    page();
    heading("IO question bank");
    const intro = lines("The common questions IOs ask every candidate. Prepare an honest answer for each.", CW, 9.5); write(intro, M, 9.5, false, MUTED); y += 3;
    bank.forEach(([cat, qs]) => {
      need(14); font(10.5, true, BLUE); doc.text(ascii(cat), M, y); y += 5.5;
      qs.forEach((q, i) => { const r = lines(`${i + 1}.  ${q}`, CW - 4, 9); need(r.length * lh(9) + 1); write(r, M + 3, 9, false, INK); y += 0.8; });
      y += 3;
    });
  }

  // Notes page area
  need(60); y += 4; heading("My notes"); y -= 4;
  doc.setDrawColor(203, 213, 225); doc.setLineWidth(0.2);
  for (let k = 0; k < 8 && y + 8 < BOTTOM; k++) { y += 8; doc.line(M, y, W - M, y); }

  // Footer on every page
  const n = doc.getNumberOfPages();
  for (let p = 1; p <= n; p++) {
    doc.setPage(p);
    watermark();
    doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.3); doc.line(M, H - 13, W - M, H - 13);
    font(7.5, false, MUTED); doc.text("Practice guidance made by AI from your PIQ. Answer the board honestly, in your own words.", M, H - 7.5);
    font(7.5, true, NAVY); doc.text(`ssbmadesimple.com  |  ${p} / ${n}`, W - M, H - 7.5, { align: "right" });
  }
  doc.save(`SSBMadeSimple-Interview-Report${title ? "-" + ascii(title).replace(/[^A-Za-z0-9]+/g, "-").slice(0, 40) : ""}.pdf`);
}
