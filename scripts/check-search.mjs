import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { dirname, join, relative } from 'node:path'

const site = process.argv[2] || 'public'
const index = join(site, 'pagefind')
const { languages } = JSON.parse(readFileSync(join(index, 'pagefind-entry.json'), 'utf8'))
const english = languages.en
assert(english?.page_count > 0, 'No searchable course pages')

for (const name of ['pagefind.js', 'pagefind-worker.js', `pagefind.${english.hash}.pf_meta`, `wasm.${english.wasm}.pagefind`]) {
  assert(statSync(join(index, name)).size > 0, `Empty Pagefind asset: ${name}`)
}
for (const folder of ['filter', 'index']) {
  assert(readdirSync(join(index, folder)).length > 0, `Empty Pagefind directory: ${folder}`)
}
const fragments = readdirSync(join(index, 'fragment')).filter(name => name.endsWith('.pf_fragment'))
assert.equal(fragments.length, english.page_count, 'Incomplete Pagefind page fragments')
for (const name of ['search-index.json', '_/js/vendor/lunr.js', '_/js/vendor/docsearch.js', '_/css/vendor/docsearch.css']) {
  assert(!existsSync(join(site, name)), `Unexpected search asset: ${name}`)
}

// Check actual indexed content as well as the search box. Pagefind stores
// one gzip-compressed JSON record per page after its format marker.
const indexed = new Map()
for (const name of fragments) {
  const raw = gunzipSync(readFileSync(join(index, 'fragment', name))).toString('utf8')
  const { url, content } = JSON.parse(raw.replace(/^pagefind_dcd/, ''))
  assert(!indexed.has(url), `Duplicate search result: ${url}`)
  assert(url !== '/404.html' && existsSync(join(site, url)), `Invalid search result: ${url}`)
  indexed.set(url, content)
}
const courses = {
  'course-project/m1/index.html': /computational foundations/i,
  'course-project/m1/project.html': /quadrature/i,
  'course-project/m2/index.html': /MLOps/i,
  'course-project/m2/mlops/project.html': /surrogate/i,
  'course-project/m2/semester-project.html': /optimisation/i,
}
for (const [page, term] of Object.entries(courses)) {
  assert.match(indexed.get('/' + page) || '', term, `Missing course content in Pagefind: ${page}`)
}

// The Pages mount and the course component are both named course-project.
// Resolve the index relative to the generated page, including the CSMI component.
const mount = new URL('https://feelpp.github.io/course-project/')
for (const page of [...Object.keys(courses), 'course-project/index.html', 'course-project/cicd/gitlab_handson.html', 'csmi/index.html']) {
  const html = readFileSync(join(site, page), 'utf8')
  assert.equal(html.match(/id="search-query"/g)?.length, 1, `Expected a single search field on ${page}`)
  assert.match(html, /data-search="pagefind"/, `Pagefind is disabled on ${page}`)
  const root = html.match(/data-site-root-path="([^"]+)"/)?.[1]
  assert.equal(root, relative(dirname(join(site, page)), site), `Wrong site root on ${page}`)
  const entry = new URL(root + '/pagefind/pagefind-entry.json', new URL(page, mount))
  assert.equal(entry.href, mount.href + 'pagefind/pagefind-entry.json', `Wrong index URL on ${page}`)
}
console.log(`Verified Pagefind search for ${english.page_count} course and CSMI pages`)
