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
  let original = content;
  
  let result = '';
  let i = 0;
  while(i < content.length) {
    let match = content.indexOf('console.log', i);
    let matchE = content.indexOf('console.error', i);
    let matchW = content.indexOf('console.warn', i);
    
    let nextMatch = Math.min(
      match === -1 ? Infinity : match,
      matchE === -1 ? Infinity : matchE,
      matchW === -1 ? Infinity : matchW
    );
    
    if (nextMatch === Infinity) {
      result += content.slice(i);
      break;
    }
    
    result += content.slice(i, nextMatch);
    
    let typeLen = content.startsWith('console.log', nextMatch) ? 11 : 
                  content.startsWith('console.error', nextMatch) ? 13 : 12;
                  
    let pIter = nextMatch + typeLen;
    while(pIter < content.length && /\s/.test(content[pIter])) pIter++;
    
    if (content[pIter] === '(') {
       let parens = 1;
       pIter++;
       let inString = false;
       let stringChar = null;
       while(pIter < content.length && parens > 0) {
           let c = content[pIter];
           if (inString) {
               if (c === '\\') pIter++; // escape
               else if (c === stringChar) inString = false;
           } else {
               if (c === '"' || c === "'" || c === '`') {
                   inString = true;
                   stringChar = c;
               } else if (c === '(') {
                   parens++;
               } else if (c === ')') {
                   parens--;
               }
           }
           pIter++;
       }
       
       let lookahead = pIter;
       while(lookahead < content.length && (content[lookahead] === ' ' || content[lookahead] === '\t')) lookahead++;
       if (content[lookahead] === ';') {
           pIter = lookahead + 1;
       }
       
       result += `// TODO: S28 — replace with structured logger`;
       count++;
       i = pIter;
    } else {
       result += content.slice(nextMatch, nextMatch + typeLen);
       i = nextMatch + typeLen;
    }
  }
  
  if (result !== original) {
    fs.writeFileSync(filePath, result, 'utf8');
  }
});

console.log(`Total occurrences replaced: ${count}`);
