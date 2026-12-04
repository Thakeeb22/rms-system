const annualReportTemplate = (report) => {
  const escape = (value) => {
    if (value === null || value === undefined) return "";
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  const schoolName = escape(report.school?.name || "School Name");
  const schoolAddress = escape(report.school?.address || "");
  const schoolPhone = escape(report.school?.phone || "");

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Annual Report Card</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1f2937; padding: 20px; font-size: 12px; }
    .header { text-align: center; border-bottom: 3px solid #2563eb; padding-bottom: 15px; margin-bottom: 20px; }
    .header h1 { font-size: 24px; color: #2563eb; margin-bottom: 5px; }
    .header h2 { font-size: 18px; color: #374151; margin-bottom: 3px; }
    .header p { font-size: 11px; color: #6b7280; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 20px; background: #f9fafb; padding: 12px; border-radius: 6px; }
    .info-item { display: flex; justify-content: space-between; padding: 4px 0; }
    .info-label { font-weight: 600; color: #6b7280; font-size: 11px; }
    .info-value { font-weight: 600; color: #1f2937; }
    .section-title { font-size: 14px; font-weight: 700; color: #2563eb; margin: 15px 0 8px 0; border-left: 4px solid #2563eb; padding-left: 8px; }
    .term-title { font-size: 13px; font-weight: 700; color: #374151; margin: 12px 0 6px 0; background: #eff6ff; padding: 6px 10px; border-radius: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th { background: #2563eb; color: white; padding: 6px 10px; text-align: left; font-size: 10px; font-weight: 600; }
    td { padding: 5px 10px; border: 1px solid #e5e7eb; font-size: 10px; }
    tr:nth-child(even) { background: #f9fafb; }
    .grade-badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-weight: 700; font-size: 10px; }
    .grade-A { background: #dcfce7; color: #16a34a; }
    .grade-B { background: #dbeafe; color: #2563eb; }
    .grade-C { background: #fef9c3; color: #ca8a04; }
    .grade-D { background: #ffedd5; color: #ea580c; }
    .grade-E { background: #fee2e2; color: #dc2626; }
    .grade-F { background: #fecaca; color: #991b1b; }
    .term-summary { background: #f0fdf4; padding: 8px; border-radius: 4px; margin-bottom: 12px; font-size: 11px; display: flex; gap: 15px; flex-wrap: wrap; }
    .term-summary span { font-weight: 600; }
    .annual-summary { background: linear-gradient(135deg, #eff6ff, #f0fdf4); padding: 15px; border-radius: 8px; border: 2px solid #2563eb; margin: 15px 0; }
    .annual-summary h3 { color: #2563eb; margin-bottom: 10px; font-size: 14px; }
    .annual-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
    .annual-box { background: white; padding: 10px; border-radius: 6px; text-align: center; border: 1px solid #bfdbfe; }
    .annual-box .label { font-size: 10px; color: #6b7280; text-transform: uppercase; }
    .annual-box .value { font-size: 16px; font-weight: 700; color: #2563eb; }
    .comment-box { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 10px; margin-bottom: 10px; border-radius: 4px; }
    .comment-box.principal { background: #f5f3ff; border-left-color: #8b5cf6; }
    .comment-box.promotion { background: #f0fdf4; border-left-color: #16a34a; }
    .comment-label { font-size: 10px; font-weight: 700; color: #6b7280; text-transform: uppercase; margin-bottom: 4px; }
    .comment-text { font-style: italic; color: #374151; font-size: 12px; }
    .footer { margin-top: 30px; padding-top: 15px; border-top: 2px solid #e5e7eb; display: flex; justify-content: space-between; }
    .signature-line { text-align: center; width: 45%; }
    .signature-line .line { border-top: 1px solid #374151; margin-top: 40px; padding-top: 5px; font-size: 11px; font-weight: 600; }
  </style>
</head>
<body>
  <!-- Header -->
  <div class="header">
    <h1>ANNUAL REPORT CARD</h1>
    <h2>${schoolName}</h2>
    ${schoolAddress ? `<p>${schoolAddress}</p>` : ""}
    ${schoolPhone ? `<p>Tel: ${schoolPhone}</p>` : ""}
  </div>

  <!-- Student Info -->
  <div class="info-grid">
    <div class="info-item"><span class="info-label">Student Name:</span><span class="info-value">${escape(report.student.fullname)}</span></div>
    <div class="info-item"><span class="info-label">Admission No:</span><span class="info-value">${escape(report.student.admissionNumber)}</span></div>
    <div class="info-item"><span class="info-label">Class:</span><span class="info-value">${escape(report.student.class)}</span></div>
    <div class="info-item"><span class="info-label">Session:</span><span class="info-value">${escape(report.session.sessionName)}</span></div>
  </div>

  <!-- Term-by-Term Performance -->
  <div class="section-title">Term-by-Term Performance</div>
  
  ${report.termReports.map((term) => `
    <div class="term-title">${escape(term.term)}</div>
    <table>
      <thead>
        <tr>
          <th>Subject</th>
          <th style="text-align: center;">Test 1</th>
          <th style="text-align: center;">Test 2</th>
          <th style="text-align: center;">Exam</th>
          <th style="text-align: center;">Total</th>
          <th style="text-align: center;">Grade</th>
        </tr>
      </thead>
      <tbody>
        ${term.results.map((result) => `
          <tr>
            <td style="font-weight: 600;">${escape(result.subject.subjectName)}</td>
            <td style="text-align: center;">${result.test1}</td>
            <td style="text-align: center;">${result.test2}</td>
            <td style="text-align: center;">${result.exam}</td>
            <td style="text-align: center; font-weight: 700;">${result.total}</td>
            <td style="text-align: center;"><span class="grade-badge grade-${result.grade}">${result.grade}</span></td>
          </tr>
        `).join("")}
      </tbody>
    </table>
    <div class="term-summary">
      <div>Total: <span>${term.grandTotal}</span></div>
      <div>Average: <span>${term.average}</span></div>
      <div>Grade: <span class="grade-badge grade-${term.grade}">${term.grade}</span></div>
      <div>Remark: <span>${escape(term.remark)}</span></div>
    </div>
  `).join("")}

  <!-- Annual Summary -->
  <div class="annual-summary">
    <h3>📊 Annual Summary</h3>
    <div class="annual-grid">
      <div class="annual-box"><div class="label">Annual Average</div><div class="value">${report.annualSummary.annualAverage}</div></div>
      <div class="annual-box"><div class="label">Annual Position</div><div class="value" style="font-size: 13px;">${escape(report.annualSummary.positionDisplay)}</div></div>
      <div class="annual-box"><div class="label">Overall Grade</div><div class="value"><span class="grade-badge grade-${report.annualSummary.annualGrade}" style="font-size: 14px;">${report.annualSummary.annualGrade}</span></div></div>
      <div class="annual-box"><div class="label">Total Subjects</div><div class="value">${report.annualSummary.annualSubjects}</div></div>
      <div class="annual-box"><div class="label">Terms Completed</div><div class="value">${report.termReports.length}</div></div>
      <div class="annual-box"><div class="label">Promotion</div><div class="value" style="font-size: 12px;">${escape(report.annualSummary.promotionStatus)}</div></div>
    </div>
  </div>

  <!-- Remarks -->
  <div class="comment-box">
    <div class="comment-label">Teacher's Remark</div>
    <div class="comment-text">${escape(report.annualSummary.teacherRemark)}</div>
  </div>
  <div class="comment-box principal">
    <div class="comment-label">Principal's Remark</div>
    <div class="comment-text">${escape(report.annualSummary.principalRemark)}</div>
  </div>
  <div class="comment-box promotion">
    <div class="comment-label">Promotion Status</div>
    <div class="comment-text" style="font-weight: 700; font-style: normal;">${escape(report.annualSummary.promotionStatus)}</div>
  </div>

  <!-- Signatures -->
  <div class="footer">
    <div class="signature-line"><div class="line">Class Teacher's Signature</div></div>
    <div class="signature-line"><div class="line">Principal's Signature</div></div>
  </div>
</body>
</html>
  `;
};

module.exports = annualReportTemplate;