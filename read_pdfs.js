const fs = require('fs');
const path = require('path');
const pdf = require('pdf-parse');

const workspaceDir = __dirname;
const pdfs = [
  { name: 'Problem Statement (TEAM -VENGEANCE ) PHASE 1.pdf', out: 'problem_statement.txt' },
  { name: 'Problem Statement (TEAM -VENGEANCE ) PHASE 1 SRS.pdf', out: 'srs.txt' },
  { name: 'Project Task to be submitted.pdf', out: 'project_task.txt' }
];

async function extractText() {
  for (const file of pdfs) {
    const pdfPath = path.join(workspaceDir, file.name);
    const outPath = path.join(workspaceDir, file.out);
    
    if (fs.existsSync(pdfPath)) {
      console.log(`Extracting text from ${file.name}...`);
      try {
        const dataBuffer = fs.readFileSync(pdfPath);
        const data = await pdf(dataBuffer);
        fs.writeFileSync(outPath, data.text, 'utf8');
        console.log(`Saved text to ${file.out} (${data.text.length} characters)`);
      } catch (err) {
        console.error(`Error processing ${file.name}:`, err);
      }
    } else {
      console.warn(`File not found: ${pdfPath}`);
    }
  }
}

extractText();
