const fs = require('fs');
const path = require('path');

const componentsDir = path.join(__dirname, 'src', 'components');
const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('.jsx'));

const replacements = {
  "borderRadius: '20px'": "borderRadius: '8px'",
  "borderRadius: '16px'": "borderRadius: '6px'",
  "borderRadius: '12px'": "borderRadius: '4px'",
  "borderRadius: '10px'": "borderRadius: '4px'",
  "borderRadius: '8px'": "borderRadius: '4px'",
  "borderRadius: '6px'": "borderRadius: '2px'",
  "borderRadius: '4px'": "borderRadius: '2px'",
  "borderRadius: '30px'": "borderRadius: '8px'"
};

let totalChanges = 0;

files.forEach(file => {
  const filePath = path.join(componentsDir, file);
  let content = fs.readFileSync(filePath, 'utf-8');
  let changed = false;
  
  for (const [oldStr, newStr] of Object.entries(replacements)) {
    if (content.includes(oldStr)) {
      content = content.split(oldStr).join(newStr);
      changed = true;
    }
  }
  
  if (changed) {
    fs.writeFileSync(filePath, content, 'utf-8');
    console.log(`Updated ${file}`);
    totalChanges++;
  }
});

console.log(`Total files updated: ${totalChanges}`);
