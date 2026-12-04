const puppeteer = require("puppeteer");
const { buildStudentReport } = require("../services/reportServices");
const reportCardTemplate = require("../templates/reportCardTemplates");

const generateStudentReportPDF = async (req, res) => {
  try {
    const { studentId, sessionId, termId } = req.query;
    // 🔑 Pass schoolId to the service
    const report = await buildStudentReport(
      studentId,
      sessionId,
      termId,
      req.user.schoolId,
    );

    const html = reportCardTemplate(report);
    const browser = await puppeteer.launch({
      headless: "new",
      executablePath: process.env.CHROME_PATH || undefined,
      protocolTimeout: 120000,
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
      ],
    });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdf = await page.pdf({ format: "A4", printBackground: true });
    await browser.close();

    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename=${report.student.admissionNumber}-report-card.pdf`,
    });
    return res.send(pdf);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
module.exports = { generateStudentReportPDF };
