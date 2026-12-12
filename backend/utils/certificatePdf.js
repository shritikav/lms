const pdfText = value => String(value ?? "")
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/[\\()]/g, "\\$&")

export const buildCertificatePdf = ({ studentName, courseTitle, issueDate }) => {
    const lines = [
        "q",
        "0.12 0.20 0.32 RG 3 w 30 30 732 552 re S",
        "0.78 0.59 0.20 RG 1.5 w 42 42 708 528 re S",
        "Q",
        "BT /F1 15 Tf 1 0 0 1 312 518 Tm (LEARNING CERTIFICATE) Tj ET",
        "BT /F1 34 Tf 1 0 0 1 204 442 Tm (Certificate of Completion) Tj ET",
        "BT /F1 17 Tf 1 0 0 1 254 372 Tm (This certificate is proudly presented to) Tj ET",
        `BT /F2 30 Tf 1 0 0 1 180 315 Tm (${pdfText(studentName)}) Tj ET`,
        "BT /F1 17 Tf 1 0 0 1 304 257 Tm (for successfully completing) Tj ET",
        `BT /F2 24 Tf 1 0 0 1 150 210 Tm (${pdfText(courseTitle)}) Tj ET`,
        `BT /F1 13 Tf 1 0 0 1 312 115 Tm (Issued ${pdfText(issueDate)}) Tj ET`,
        "BT /F1 11 Tf 1 0 0 1 289 78 Tm (Verified by the course learning platform) Tj ET"
    ].join("\n")

    const streamLength = Buffer.byteLength(lines, "ascii")
    const objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
        `<< /Length ${streamLength} >>\nstream\n${lines}\nendstream`
    ]

    let pdf = "%PDF-1.4\n"
    const offsets = [0]
    objects.forEach((object, index) => {
        offsets.push(Buffer.byteLength(pdf, "ascii"))
        pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
    })
    const xrefOffset = Buffer.byteLength(pdf, "ascii")
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
    offsets.slice(1).forEach(offset => { pdf += `${String(offset).padStart(10, "0")} 00000 n \n` })
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
    return Buffer.from(pdf, "ascii")
}

