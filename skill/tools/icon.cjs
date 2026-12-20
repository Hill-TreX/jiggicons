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
const normalize = s => s.replace(/([a-z])([A-Z])/g,'$1-$2').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')

let _descCache = null
function loadDescriptions() {
  if (_descCache) return _descCache
  const readFirst = rel => {
    for (const r of roots) {
      const file = path.join(r, rel)
      if (fs.existsSync(file)) {
        try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch {}
      }
    }
    return {}
  }
  _descCache = {
    animation: readFirst(path.join('animation', 'descriptions.json')),
    sound: readFirst(path.join('sound', 'descriptions.json')),
  }
  return _descCache
}

function describe(slug) {
  const { animation, sound } = loadDescriptions()
  const anim = animation[slug] || {}
  const snd = sound[slug] || {}
  return {
    category: anim.category || snd.category || null,
    moves: anim.moves || null,
    sounds: snd.sounds || null,
    material: snd.material || null,
    material_phrase: snd.material_phrase || null,
  }
}

let _refCache = null
function refSlugs() {
  if (_refCache) return _refCache
  _refCache = new Set(
    packages.flatMap(r => files(path.join(r, 'icons'), '.js'))
      .map(f => normalize(name(f)))
      .filter(s => s && s !== 'index')
  )
  return _refCache
}

function formatMeta(slug, indent = '  ') {
  const d = describe(slug)
  const lines = []
  if (d.moves) lines.push(`${indent}How it moves: ${d.moves}`)
  if (d.sounds) lines.push(`${indent}How it sounds: ${d.sounds}${d.material ? ` [${d.material}]` : ''}`)
  if (refSlugs().has(slug)) lines.push(`${indent}Live motion/sound ref: yes (run: node skill/tools/motion.mjs ref ${slug})`)
  return lines
}

function search(style) {
  if (!styles.includes(style)) throw Error('Choose ' + styles.join(', '))
  const key = normalize(query)
  const words = key.split('-').filter(Boolean)
  const matches = items => unique(items).filter(f => words.every(w => normalize(name(f)).includes(w)))
    .sort((a,b) => Number(normalize(name(b))===key)-Number(normalize(name(a))===key) || name(a).length-name(b).length)
  const assets = inventory()
  const svg = matches(roots.flatMap(r => files(path.join(r,'icons',style),'.svg')))
  const printed = new Set()
  if (svg.length) {
    console.log('SVG candidates')
    for (const f of svg.slice(0,20)) {
      const slug = normalize(name(f))
      const have = Object.keys(assets.get(slug) || {})
      console.log(`${f} [${have.join(',')}]`)
      if (!printed.has(slug)) {
        printed.add(slug)
        for (const line of formatMeta(slug)) console.log(line)
      }
    }
  } else {
    console.log(`No ${style} SVG found for "${query}" — preview only (show preview and ask user whether to build all 5 styles).`)
  }
  const exactSvg = svg.some(f => normalize(name(f))===key)
  if (!exactSvg) {
    const js = matches(packages.flatMap(r => files(path.join(r,'icons'),'.js')))
    if (js.length) console.log('Package components\n'+js.slice(0,20).join('\n'))
    const previews = matches(previewFiles())
    if (previews.length) {
      console.log('Preview candidates')
      for (const f of previews.slice(0,20)) {
        const slug = normalize(name(f))
        const have = Object.keys(assets.get(slug) || {})
        const status = have.length ? `SVGs: ${have.join(',')}` : 'no SVG yet — preview only'
        console.log(`${f} (${status})`)
        if (!printed.has(slug)) {
          printed.add(slug)
          for (const line of formatMeta(slug)) console.log(line)
        }
      }
    } else if (!svg.length) {
      console.log('No preview found. Try a related term.')
    }
  }
}

function info() {
  const assets = inventory()
  const cards = new Map()
  for (const file of previewFiles()) {
    const key = normalize(name(file))
    if (!cards.has(key)) cards.set(key, file)
  }
  for (const raw of query.split(',')) {
    const slug = normalize(raw.replace(/^=/,''))
    if (!slug) continue
    const svg = assets.get(slug) || {}
    const have = Object.keys(svg)
    const missing = styles.filter(s => !svg[s])
    const card = cards.get(slug) || null
    const d = describe(slug)
    const category = card ? path.basename(path.dirname(card)) : (d.category || 'unknown')
    console.log(`Icon: ${slug} (${category})`)
    console.log(`  Preview: ${card || 'none'}`)
    console.log(`  SVGs: ${have.length ? have.join(', ') : 'none — preview only (ask user to build all 5 styles)'}`)
    if (missing.length && have.length) console.log(`  Missing styles: ${missing.join(', ')}`)
    console.log(`  How it moves: ${d.moves || 'unavailable'}`)
    console.log(`  How it sounds: ${d.sounds || 'unavailable'}${d.material ? ` [${d.material}]` : ''}`)
    if (refSlugs().has(slug)) console.log(`  Live motion/sound ref: yes (run: node skill/tools/motion.mjs ref ${slug})`)
  }
}

function previewFiles() {
  return unique([...packages,project,root]).flatMap(r => {
    const dir = path.join(r,'preview')
    return [...files(dir,'.png'), ...list(dir).flatMap(c => fs.statSync(path.join(dir,c)).isDirectory()
      ? files(path.join(dir,c),'.png') : [])]
  })
}

function inventory() {
  const index = new Map()
  for (const style of styles) {
    for (const dir of roots) {
      for (const file of files(path.join(dir,'icons',style),'.svg')) {
        const key = normalize(name(file))
        if (!index.has(key)) index.set(key,{})
        index.get(key)[style] ??= file
      }
    }
  }
  return index
}

function browse(style='glass', output) {
  const concepts = require('./concepts.json')
  const assets = inventory()
  const cards = new Map()
  for (const file of previewFiles()) {
    const key = normalize(name(file))
    if (!cards.has(key)) cards.set(key,file)
  }
  const keys = unique([...cards.keys(), ...assets.keys()])
  const selected = new Set()
  for (const term of query.split(',')) {
    const exact = term.trim().startsWith('=')
    const key = normalize(term.trim().replace(/^=/,''))
    if (!key) continue
    const related = !exact && Object.hasOwn(concepts,key) ? concepts[key].split(' ') : []
    const patterns = exact ? ['='+key] : related.length ? related.map(t=>t.startsWith('=')?t:'='+t) : [key]
    const hits = new Set()
    for (const pattern of patterns) {
      const base = pattern.replace(/^=/,'')
      keys.filter(k=>k===base || (!pattern.startsWith('=') && k.startsWith(base+'-')))
        .sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).forEach(k=>hits.add(k))
    }
    if (!hits.size && !exact) {
      const words = key.split('-')
      for (const k of keys) if (words.every(w=>k.split('-').includes(w))) hits.add(k)
    }
    if (!hits.size && !exact) {
      const words = key.split('-')
      for (const k of keys) if (words.every(w=>k.includes(w))) hits.add(k)
    }
    if (!hits.size) console.warn('No catalog match for '+term)
    for (const k of hits) selected.add(k)
  }
  if (!selected.size) throw Error('Try a related action or a shorter family name')
  const previews = []
  const results = [...selected].map(key=>{
    const svg = assets.get(key) || {}
    const have = Object.keys(svg)
    const missing = styles.filter(s=>!svg[s])
    const card = cards.get(key) || null
    const d = describe(key)
    const category = card ? path.basename(path.dirname(card)) : (d.category || 'no card')
    if (card) previews.push(key)
    const number = card ? previews.length : null
    const svgStatus = have.length ? have.join(',') : 'preview only (no SVG yet)'
    console.log(number || '-', key, category, '|', svgStatus)
    for (const line of formatMeta(key, '    ')) console.log(line)
    return {
      number,
      key,
      category,
      card,
      svg,
      hasSvg: have.length > 0,
      hasRef: refSlugs().has(key),
      missing,
      moves: d.moves,
      sounds: d.sounds,
      material: d.material,
      material_phrase: d.material_phrase,
    }
  })
  if (!output) {
    const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'jiggicons-'))
    output = path.join(dir,'preview.png')
  }
  if (!styles.includes(style) || !output.endsWith('.png')) throw Error('Use browse <terms> [style] [output.png]')
  const pages = previews.length ? grid(style,output,previews,cards) : []
  const manifest = output.slice(0,-4)+'.json'
  fs.writeFileSync(manifest,JSON.stringify({query,style,pages,results},null,2),{flag:'wx'})
  const noSvgCount = results.filter(r => !r.hasSvg).length
  console.log(`${results.length} matches (${noSvgCount} preview-only without SVG), ${previews.length} previews. Local index: ${manifest}`)
}

function grid(style, output, selection, catalog) {
  const { PNG } = require('pngjs')
  const { Resvg } = require('@resvg/resvg-js')
  if (!styles.includes(style) || !output?.endsWith('.png'))
    throw Error('Use grid <terms> <'+styles.join('|')+'> <output.png>')
  const pages = []
  const cards = catalog || new Map()
  if (!catalog || !selection) for (const file of previewFiles()) {
    const key = normalize(name(file))
    if (!cards.has(key)) cards.set(key,file)
  }
  const selected = new Set(selection)
  if (!selection) for (const term of query.split(',')) {
    const key = normalize(term.trim().replace(/^=/,''))
    if (!/[a-z0-9]/.test(key)) throw Error('Specify a preview name')
    const hits = [...cards.keys()].filter(k => k===key || (!term.trim().startsWith('=') && k.startsWith(key+'-')))
    if (!hits.length) throw Error('No preview found for '+term)
    hits.sort((a,b)=>a.localeCompare(b,'en',{numeric:true})).forEach(k=>selected.add(k))
  }
  const keys = [...selected]
  for (let start=0; start<keys.length; start+=36) {
    const page = keys.slice(start,start+36)
    const dest = start ? output.slice(0,-4)+'-'+(start/36+1)+'.png' : output
    const cols = Math.min(page.length,6)
    const width = cols*180, height = Math.ceil(page.length/cols)*140
    const labels = page.map((key,i)=>{
      const title = (selection ? (start+i+1)+'. ' : '') + key[0].toUpperCase()+key.slice(1).replaceAll('-',' ')
      const size = Math.min(14,270/title.length)
      return '<text x="'+(90+180*(i%cols))+'" y="'+(124+140*Math.floor(i/cols))+'" font-size="'+size+'">'+title+'</text>'
    })
    const markup = '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><g font-family="sans-serif" text-anchor="middle" fill="#202438">'+labels.join('')+'</g></svg>'
    const sheet = PNG.sync.read(new Resvg(markup,{background:'white'}).render().asPng())
    if (!sheet.data.some(v=>v!==255)) throw Error('Install a system font for grid labels')
    page.forEach((key,i)=>{
      const card = PNG.sync.read(fs.readFileSync(cards.get(key)))
      if (card.width!==1200 || card.height!==630) throw Error('Unexpected card size for '+key)
      PNG.bitblt(card,sheet,116+216*styles.indexOf(style),376,104,103,38+180*(i%cols),140*Math.floor(i/cols))
    })
    fs.writeFileSync(dest,PNG.sync.write(sheet),{flag:'wx'})
    pages.push(path.resolve(dest))
    console.log(dest,page.length,style)
  }
  return pages
}

function verify(style='all', output, directory=path.join(root,'icons')) {
  const slug = normalize(query)
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw Error('Specify an exact icon name')
  if (style!=='all' && !styles.includes(style)) throw Error('Choose all or '+styles.join(', '))
  const card = previewFiles().find(file=>name(file)===slug)
  if (!card) throw Error('No exact preview for '+slug+'. Use browse to select a catalog name.')
  const paths = (style==='all' ? styles : [style]).map(s=>path.resolve(directory,s,slug+'.svg'))
  const missing = paths.filter(file=>!fs.existsSync(file))
  if (missing.length) throw Error('Missing requested SVGs: '+missing.join(', '))
  if (!output) output = path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(),'jiggicons-')),slug+'.png')
  if (!output.endsWith('.png')) throw Error('Choose a PNG output path')
  console.log('Reference',card)
  compare(card,output,paths,true)
}

function compare(reference, output, paths, labeled=false) {
  const { Resvg } = require('@resvg/resvg-js')
  const { PNG } = require('pngjs')
  const read = f => PNG.sync.read(fs.readFileSync(f))
  const card = read(reference)
  const rows = []
  if (card.width!==1200 || card.height!==630 || !paths.length) throw Error('Expected a standard card and at least one SVG')
  const sheet = new PNG({width:220,height:111*paths.length})
  sheet.data.fill(245)
  paths.forEach((file,row) => {
    const style = path.basename(path.dirname(file))
    const index = styles.indexOf(style)
    if (index<0 || name(file)!==name(reference)) throw Error('Expected <style>/'+name(reference)+'.svg')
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
    rows.push({style,score:(Math.floor(score*100)/100).toFixed(2),pass})
    if (!pass) process.exitCode=1
  })
  if (!labeled) return fs.writeFileSync(output,PNG.sync.write(sheet))
  // Add labels after scoring so text never affects the pixel comparison.
  const height = sheet.height+64
  const labels = rows.map(({style,score,pass},i)=>
    `<text x="14" y="${112+111*i}">${style}</text>
     <text x="14" y="${134+111*i}" fill="${pass?'#03654a':'#a12c24'}">${score}%</text>`).join('')
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="${height}">
    <g font-family="sans-serif" font-size="14" fill="#202438">
    <text x="14" y="23" font-weight="bold">${name(reference)}</text>
    <text x="14" y="51">Style</text><text x="139" y="51">Original</text>
    <text x="263" y="51">SVG</text>${labels}</g></svg>`
  const report = PNG.sync.read(new Resvg(markup,{background:'white'}).render().asPng())
  if (!report.data.some(v=>v!==255)) throw Error('Install a system font for comparison labels')
  PNG.bitblt(sheet,report,0,0,sheet.width,sheet.height,110,60)
  fs.writeFileSync(output,PNG.sync.write(report),{flag:'wx'})
  console.log(path.resolve(output))
}
try {
  if (!query || action==='--help') {
    console.log('browse "terms" [style] [output.png] | find "term" [style] | info "slug[,slug]" | grid "terms" style output.png | verify slug [all|style] [output.png] [icons-dir] | compare card.png output.png <style/name.svg>...')
    if (action && action!=='--help') process.exitCode=1
  } else if (action==='browse') browse(...args)
  else if (action==='find') search(args[0] || 'glass')
  else if (action==='info') info()
  else if (action==='verify') verify(...args)
  else if (action==='compare') compare(query,args[0],args.slice(1))
  else if (action==='grid') grid(args[0],args[1])
  else throw Error('Use browse, find, info, grid, verify or compare')
} catch (error) {
  console.error(error.message)
  process.exitCode=1
}
