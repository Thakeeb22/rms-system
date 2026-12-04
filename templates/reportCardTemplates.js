const reportCardTemplate = (report) => {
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

  const affectiveRows = report.assessment?.affective
    ? Object.entries(report.assessment.affective)
        .map(([key, value]) => `
          <tr>
            <td style="padding: 6px 12px; border: 1px solid #e5e7eb; text-transform: capitalize;">${escape(key)}</td>
            <td style="padding: 6px 12px; border: 1px solid #e5e7eb; text-align: center; font-weight: 600; color: #2563eb;">${value}/5</td>
          </tr>
        `)
        .join("")
    : "";

  const psychomotorRows = report.assessment?.psychomotor
    ? Object.entries(report.assessment.psychomotor)
        .map(([key, value]) => `
          <tr>
            <td style="padding: 6px 12px; border: 1px solid #e5e7eb; text-transform: capitalize;">${escape(key.replace(/([A-Z])/g, " $1").trim())}</td>
            <td style="padding: 6px 12px; border: 1px solid #e5e7eb; text-align: center; font-weight: 600; color: #2563eb;">${value}/5</td>
          </tr>
        `)
        .join("")
    : "";

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Student Report Card</title>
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
    table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
    th { background: #2563eb; color: white; padding: 8px 12px; text-align: left; font-size: 11px; font-weight: 600; }
    td { padding: 6px 12px; border: 1px solid #e5e7eb; font-size: 11px; }
    tr:nth-child(even) { background: #f9fafb; }
    .grade-badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 11px; }
    .grade-A { background: #dcfce7; color: #16a34a; }
    .grade-B { background: #dbeafe; color: #2563eb; }
    .grade-C { background: #fef9c3; color: #ca8a04; }
    .grade-D { background: #ffedd5; color: #ea580c; }
    .grade-E { background: #fee2e2; color: #dc2626; }
    .grade-F { background: #fecaca; color: #991b1b; }
    .summary-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 15px; }
    .summary-box { background: #eff6ff; padding: 10px; border-radius: 6px; text-align: center; border: 1px solid #bfdbfe; }
    .summary-box .label { font-size: 10px; color: #6b7280; text-transform: uppercase; }
    .summary-box .value { font-size: 18px; font-weight: 700; color: #2563eb; }
    .comment-box { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 10px; margin-bottom: 10px; border-radius: 4px; }
    .comment-box.principal { background: #f5f3ff; border-left-color: #8b5cf6; }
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
    <h1>STUDENT REPORT CARD</h1>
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
    <div class="info-item"><span class="info-label">Term:</span><span class="info-value">${escape(report.term.termName)}</span></div>
    <div class="info-item"><span class="info-label">Class Teacher:</span><span class="info-value">${escape(report.summary.classTeacher)}</span></div>
  </div>

  <!-- Academic Performance -->
  <div class="section-title">Academic Performance</div>
  <table>
    <thead>
      <tr>
        <th>Subject</th>
        <th style="text-align: center;">Test 1 (20)</th>
        <th style="text-align: center;">Test 2 (20)</th>
        <th style="text-align: center;">Exam (60)</th>
        <th style="text-align: center;">Total</th>
        <th style="text-align: center;">Grade</th>
        <th>Remark</th>
      </tr>
    </thead>
    <tbody>
      ${report.results.map((result) => `
        <tr>
          <td style="font-weight: 600;">${escape(result.subject.subjectName)}</td>
          <td style="text-align: center;">${result.test1}</td>
          <td style="text-align: center;">${result.test2}</td>
          <td style="text-align: center;">${result.exam}</td>
          <td style="text-align: center; font-weight: 700;">${result.total}</td>
          <td style="text-align: center;"><span class="grade-badge grade-${result.grade}">${result.grade}</span></td>
          <td>${escape(result.remark)}</td>
        </tr>
      `).join("")}
    </tbody>
  </table>

  <!-- Summary -->
  <div class="summary-grid">
    <div class="summary-box"><div class="label">Total Subjects</div><div class="value">${report.summary.totalSubjects}</div></div>
    <div class="summary-box"><div class="label">Grand Total</div><div class="value">${report.summary.grandTotal}</div></div>
    <div class="summary-box"><div class="label">Average</div><div class="value">${report.summary.average}</div></div>
    <div class="summary-box"><div class="label">Position</div><div class="value" style="font-size: 14px;">${escape(report.summary.positionDisplay)}</div></div>
    <div class="summary-box"><div class="label">Overall Grade</div><div class="value"><span class="grade-badge grade-${report.summary.overallGrade}" style="font-size: 16px;">${report.summary.overallGrade}</span></div></div>
    <div class="summary-box"><div class="label">Overall Remark</div><div class="value" style="font-size: 13px;">${escape(report.summary.overallRemark)}</div></div>
  </div>

  ${report.assessment ? `
    <!-- Assessment -->
    <div class="section-title">Assessment</div>
    
    <!-- Attendance -->
    <table style="margin-bottom: 15px;">
      <thead>
        <tr>
          <th style="text-align: center;">School Opened</th>
          <th style="text-align: center; background: #16a34a;">Present</th>
          <th style="text-align: center; background: #dc2626;">Absent</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="text-align: center; font-size: 16px; font-weight: 700;">${report.assessment.attendance?.schoolOpened || 0}</td>
          <td style="text-align: center; font-size: 16px; font-weight: 700; color: #16a34a;">${report.assessment.attendance?.present || 0}</td>
          <td style="text-align: center; font-size: 16px; font-weight: 700; color: #dc2626;">${report.assessment.attendance?.absent || 0}</td>
        </tr>
      </tbody>
    </table>

    <!-- Affective & Psychomotor Side by Side -->
    <table style="margin-bottom: 15px;">
      <tr>
        <td style="vertical-align: top; width: 50%; padding-right: 10px;">
          <strong style="color: #2563eb; font-size: 12px;">Affective Traits</strong>
          <table style="margin-top: 5px;">
            <thead><tr><th>Trait</th><th style="text-align: center;">Rating</th></tr></thead>
            <tbody>${affectiveRows}</tbody>
          </table>
        </td>
        <td style="vertical-align: top; width: 50%; padding-left: 10px;">
          <strong style="color: #2563eb; font-size: 12px;">Psychomotor Skills</strong>
          <table style="margin-top: 5px;">
            <thead><tr><th>Skill</th><th style="text-align: center;">Rating</th></tr></thead>
            <tbody>${psychomotorRows}</tbody>
          </table>
        </td>
      </tr>
    </table>

    ${report.assessment.classTeacherComment ? `
      <div class="comment-box">
        <div class="comment-label">Class Teacher's Comment</div>
        <div class="comment-text">${escape(report.assessment.classTeacherComment)}</div>
      </div>
    ` : ""}
    ${report.assessment.principalComment ? `
      <div class="comment-box principal">
        <div class="comment-label">Principal's Comment</div>
        <div class="comment-text">${escape(report.assessment.principalComment)}</div>
      </div>
    ` : ""}
  ` : ""}

  <!-- Remarks -->
  <div class="comment-box">
    <div class="comment-label">Teacher's Remark</div>
    <div class="comment-text">${escape(report.summary.teacherRemark)}</div>
  </div>
  <div class="comment-box principal">
    <div class="comment-label">Principal's Remark</div>
    <div class="comment-text">${escape(report.summary.principalRemark)}</div>
  </div>

  <!-- Signatures -->
  <div class="footer">
    <div class="signature-line">
      <div class="line">Class Teacher's Signature</div>
    </div>
    <div class="signature-line">
      <div class="line">Principal's Signature</div>
    </div>
  </div>
</body>
</html>
  `;
};

module.exports = reportCardTemplate;