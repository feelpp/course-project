import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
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

// The Pages mount and the course component are both named course-project.
// Resolve the index relative to the generated page, including the CSMI component.
const mount = new URL('https://feelpp.github.io/course-project/')
for (const page of ['course-project/index.html', 'course-project/cicd/gitlab_handson.html', 'csmi/index.html']) {
  const html = readFileSync(join(site, page), 'utf8')
  assert.equal(html.match(/id="search-query"/g)?.length, 1, `Expected a single search field on ${page}`)
  assert.match(html, /data-search="pagefind"/, `Pagefind is disabled on ${page}`)
  const root = html.match(/data-site-root-path="([^"]+)"/)?.[1]
  assert.equal(root, relative(dirname(join(site, page)), site), `Wrong site root on ${page}`)
  const entry = new URL(root + '/pagefind/pagefind-entry.json', new URL(page, mount))
  assert.equal(entry.href, mount.href + 'pagefind/pagefind-entry.json', `Wrong index URL on ${page}`)
}
console.log(`Verified Pagefind search for ${english.page_count} course and CSMI pages`)
