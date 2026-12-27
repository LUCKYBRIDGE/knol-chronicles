const fs=require('fs')
const page=fs.readFileSync('viewer.tpl','utf8').replace('GEOMETRY',fs.readFileSync('../skeleton.json','utf8')).replace('METADATA',fs.readFileSync('../motion.json','utf8')).replace('SPRITEDATA',fs.readFileSync('../viewer-atlas.png').toString('base64'))
new Function(page.split('<script>')[1].split('</script>')[0])
fs.writeFileSync('../woochi-rig.html',page)
