// Run from the target project. Keep the catalog and project roots independent.
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname, '../..')
const styles = ['outline','solid','duotone','tonal','glass']
const [action, query, ...args] = process.argv.slice(2)
const list = dir => fs.existsSync(dir) ? fs.readdirSync(dir) : []
const unique = items => [...new Set(items)]
const project = process.cwd()
const packages = unique([process.env.JIGGICONS_PACKAGE, ...require.resolve.paths('jiggicons')
  .map(dir => path.join(dir,'jiggicons'))].filter(dir => dir && fs.existsSync(dir)))
const roots = unique([project, root, ...packages])
const files = (dir, ext) => list(dir).filter(n => n.endsWith(ext)).map(n => path.join(dir,n))
const name = file => path.parse(file).name
const normalize = s => s.replace(/([a-z])([A-Z])/g,'$1-$2').toLowerCase().replace(/[^a-z0-9]+/g,'-')
function search(style) {
  if (!styles.includes(style)) throw Error('Choose ' + styles.join(', '))
  const key = normalize(query)
  const matches = items => unique(items).filter(f => key.split('-').every(w => normalize(name(f)).includes(w)))
    .sort((a,b) => Number(normalize(name(b))===key)-Number(normalize(name(a))===key) || name(a).length-name(b).length)
  const svg = matches(roots.flatMap(r => files(path.join(r,'icons',style),'.svg')))
  if (svg.length) console.log('SVG candidates\n'+svg.slice(0,20).join('\n'))
  if (svg.some(f => normalize(name(f))===key)) return
  const js = matches(packages.flatMap(r => files(path.join(r,'icons'),'.js')))
  if (js.length) console.log('Package components\n'+js.slice(0,20).join('\n'))
  const previews = matches(unique([...packages,project,root]).flatMap(r => {
    const dir = path.join(r,'preview')
    return [...files(dir,'.png'), ...list(dir).flatMap(c => fs.statSync(path.join(dir,c)).isDirectory()
      ? files(path.join(dir,c),'.png') : [])]
  }))
  if (previews.length) console.log('Preview candidates\n'+previews.slice(0,20).join('\n'))
  else console.log('No preview found. Try a related term.')
}

function compare(output, ...paths) {
  const { Resvg } = require('@resvg/resvg-js')
  const { PNG } = require('pngjs')
  const read = f => PNG.sync.read(fs.readFileSync(f))
  const card = read(query)
  if (card.width!==1200 || card.height!==630 || !paths.length) throw Error('Expected a standard card and at least one SVG')
  const sheet = new PNG({width:220,height:111*paths.length})
  sheet.data.fill(245)
  paths.forEach((file,row) => {
    const style = path.basename(path.dirname(file))
    const index = styles.indexOf(style)
    if (index<0 || name(file)!==name(query)) throw Error('Expected <style>/'+name(query)+'.svg')
    const src = fs.readFileSync(file,'utf8')
    if (!/viewBox=["']0 0 24 24["']/.test(src) || /<(image|script|foreignObject)\b/i.test(src)) throw Error('Expected a static 24×24 vector')
    const svg = src.replace(/<svg\b[^>]*>/, tag => tag.replace(/\s(width|height)=["'][^"']*["']/g,'').replace(/(\/?>)$/, ' width="104" height="103"$1'))
    const rendered = PNG.sync.read(new Resvg(svg,{background:'white'}).render().asPng())
    const tile = new PNG({width:104,height:103})
    PNG.bitblt(card,tile,116+216*index,376,104,103,0,0)
    PNG.bitblt(tile,sheet,0,0,104,103,4,4+111*row)
    PNG.bitblt(rendered,sheet,0,0,104,103,112,4+111*row)
    let overlap=0, union=0, diff=0
    for (let i=0;i<tile.data.length;i++) {
      if (i%4===3) continue
      const a=255-tile.data[i], b=255-rendered.data[i]
      overlap+=Math.min(a,b)
      union+=Math.max(a,b)
      if (a!==b) diff++
    }
    const score = union ? 100*overlap/union : 0
    const pass = score>=96 && union>0
    console.log(style, Math.floor(score*100)/100+'%', pass?'PASS':'FAIL', diff===0 && union?'exact RGB':'')
    if (!pass) process.exitCode=1
  })
  fs.writeFileSync(output,PNG.sync.write(sheet))
}
if (!query) throw Error('Specify a search term or card')
if (action==='find') search(args[0])
else if (action==='compare') compare(...args)
else throw Error('Use find or compare')
