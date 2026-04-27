const fs = require('fs');
const path = require('path');

function walkDir(dir, cb) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file !== '__tests__') {
        walkDir(fullPath, cb);
      }
    } else {
      if ((fullPath.endsWith('.ts') || fullPath.endsWith('.tsx')) && !fullPath.includes('.test.') && !fullPath.includes('.spec.')) {
        cb(fullPath);
      }
    }
  }
}

let count = 0;

walkDir(path.join(__dirname, 'PLACE/src'), (filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes('// TODO: S28 — replace with structured logger')) {
    let replaced = content.split('// TODO: S28 — replace with structured logger').join('/* TODO: S28 — replace with structured logger */');
    if (replaced !== content) {
      fs.writeFileSync(filePath, replaced, 'utf8');
      count++;
    }
  }
});

console.log(`Files fixed: ${count}`);
