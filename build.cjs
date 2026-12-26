const fs = require('node:fs')
const page = fs.readFileSync('index.html','utf8')
const standalone = page.replace(/<script src="([^"]+)"><\/script>/g,
  (_,file)=>'<script>\n'+fs.readFileSync(file,'utf8')+'\n</script>')
fs.writeFileSync(process.argv[2] || 'knol-chronicles.html', standalone)
