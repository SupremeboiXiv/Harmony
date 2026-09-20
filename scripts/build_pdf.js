const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const htmlFile = path.join(__dirname, 'readme_doc.html');
const pdfFile = path.join(rootDir, 'README.pdf');

console.log('Generating Harmony project documentation PDF...');

if (!fs.existsSync(htmlFile)) {
  console.error('Error: Source HTML template not found at', htmlFile);
  process.exit(1);
}

// Locate Chrome or Edge executable on Windows
const candidateBrowsers = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
];

let browserPath = candidateBrowsers.find(p => fs.existsSync(p));

if (!browserPath) {
  console.error('Error: Could not locate Chrome or Edge executable on this machine.');
  process.exit(1);
}

console.log('Using browser:', browserPath);
console.log('Target PDF:', pdfFile);

const cmd = `"${browserPath}" --headless=new --no-sandbox --disable-gpu --no-pdf-header-footer --print-to-pdf="${pdfFile}" "file:///${htmlFile.replace(/\\/g, '/')}"`;

try {
  execSync(cmd, { stdio: 'inherit' });
  if (fs.existsSync(pdfFile)) {
    const stats = fs.statSync(pdfFile);
    console.log(`\nSuccess! PDF documentation compiled:`);
    console.log(`Path: ${pdfFile}`);
    console.log(`Size: ${(stats.size / 1024).toFixed(1)} KB`);
  } else {
    console.error('Error: PDF file was not created.');
    process.exit(1);
  }
} catch (err) {
  console.error('Failed to compile PDF:', err.message);
  process.exit(1);
}
