import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdir, mkdtemp, writeFile, rm, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import { bridgeReleases,keepPrevious,writeManifest } from '../scripts/pages-assets.mjs'

test('a deployment serves previous lazy modules and worker separately from the current manifest',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'arena-deploy-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const assets=join(dir,'assets')
  await mkdir(assets)
  await writeFile(join(assets,'index-ThisOne1.js'),'current')
  await writeFile(join(assets,'index-ThisOne2.css'),'current css')
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
  const old={'index-ThisOne1.js':hash('other'),'VoyageView-abcdefgh.js':hash('old view'),'python.worker-abcdefgh.js':hash('worker')}
  const current=await writeManifest(dir)
  const copied=await keepPrevious(dir,current,old,async f=>Buffer.from(f.includes('worker')?'worker':'old view'))
  assert.equal(copied,2)
  assert.equal(await readFile(join(assets,'index-ThisOne1.js'),'utf8'),'current')
  assert.equal(await readFile(join(assets,'python.worker-abcdefgh.js'),'utf8'),'worker')
  assert.deepEqual(JSON.parse(await readFile(join(dir,'site-assets.json'))),{
    'index-ThisOne1.js':hash('current'),'index-ThisOne2.css':hash('current css')
  })
  await assert.rejects(keepPrevious(dir,current,{'index-abcdefgh.js':hash('real')},async()=>Buffer.from('wrong')),/mismatched/)
  await assert.rejects(keepPrevious(dir,current,{'../index-abcdefgh.js':hash('real')},async()=>Buffer.from('real')),/Invalid/)
  assert.equal((await readdir(assets)).length,4)
})

test('two quick releases preserve the previous two tabs without extending the oldest manifest',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'arena-bridge-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  await mkdir(join(dir,'assets'))
  const hash=s=>createHash('sha256').update(s).digest('hex')
  const older={'index-OldBuild.js':hash('old'),'three-Identica.js':hash('shared')}
  const previous={'index-PrevSite.js':hash('previous'),'three-Identica.js':hash('shared')}
  await writeFile(join(dir,'assets','index-ThisSite.js'),'current')
  const current=await writeManifest(dir)
  const downloaded=[]
  const copies=await bridgeReleases(dir,current,previous,older,async name=>{
    downloaded.push(name)
    return Buffer.from(name.includes('three')?'shared':name.includes('PrevSite')?'previous':'old')
  })
  assert.equal(copies,3)
  assert.equal(new Set(downloaded).size,3)
  assert.equal(await readFile(join(dir,'assets','index-OldBuild.js'),'utf8'),'old')
  assert.deepEqual(JSON.parse(await readFile(join(dir,'site-previous.json'))),previous)
  assert.deepEqual(JSON.parse(await readFile(join(dir,'site-assets.json'))),current)
})
