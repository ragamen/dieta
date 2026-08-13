const fs = require('fs');

let html = fs.readFileSync('index.html', 'utf8');
let css = fs.readFileSync('src/ui/styles.css', 'utf8');

// The scripts to embed in order
const scripts = [
  'src/data/config.js',
  'src/data/foods.js',
  'src/data/regions.js',
  'src/db/sqlite.js',
  'src/core/analyzer.js',
  'src/core/recipes.js',
  'src/ui/app.js'
];

let jsContent = '';
for (let s of scripts) {
  let content = fs.readFileSync(s, 'utf8');
  jsContent += `\n/* --- ${s} --- */\n` + content + '\n';
}

// Replace the <link rel="stylesheet"> with <style>
html = html.replace(/<link rel="stylesheet" href="src\/ui\/styles\.css">/, `<style>\n${css}\n</style>`);

// Replace the script tags at the bottom
let scriptTagsRegex = /<script src="src\/data\/config\.js"><\/script>[\s\S]*?<script src="src\/ui\/app\.js"><\/script>/;
html = html.replace(scriptTagsRegex, `<script>\n${jsContent}\n</script>`);

fs.writeFileSync('nutriia_prototipo_v5.html', html);
console.log('Built nutriia_prototipo_v5.html');
