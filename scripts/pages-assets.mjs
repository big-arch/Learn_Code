// A tab can stay open through a deployment. Its lazy imports and Python worker
// still point at an earlier build. Keep two previous builds to cover two
// releases in quick succession without changing any of the new URLs.
import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const site='https://big-arch.github.io/Learn_Code/'
const validName=/^[A-Za-z0-9_.-]{1,100}-[A-Za-z0-9_-]{8}\.(js|css)$/
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')

export async function writeManifest(dir) {
  const files={}
  for(const name of (await readdir(join(dir,'assets'))).sort()){
    if(validName.test(name))files[name]=digest(await readFile(join(dir,'assets',name)))
  }
  // Publish the current files only. Never merge the histories into this set.
  await writeFile(join(dir,'site-assets.json'),JSON.stringify(files,null,2)+'\n')
  return files
}

export async function keepPrevious(dir,current,previous,load) {
  const entries=Object.entries(previous)
  if(entries.length>100||entries.some(([name,hash])=>!validName.test(name)||!/^[a-f0-9]{64}$/.test(hash))){
    throw Error('Invalid asset manifest')
  }
  const missing=entries.filter(([name])=>!Object.hasOwn(current,name))
  for(let i=0;i<missing.length;i+=4){
    await Promise.all(missing.slice(i,i+4).map(async ([name,hash])=>{
      const bytes=await load('assets/'+name)
      if(!bytes||digest(bytes)!==hash)throw Error('Missing or mismatched file: '+name)
      await writeFile(join(dir,'assets',name),bytes,{flag:'wx'})
    }))
  }
  return missing.length
}

export async function bridgeReleases(dir,current,previous,older,load,bootstrap={}) {
  const last=await keepPrevious(dir,current,previous,load)
  const penultimate=await keepPrevious(dir,{...current,...previous},older,load)
  // Three releases landed during the migration to manifests. Keep tabs opened
  // before the first one working for that transition, then retire the snapshot.
  const legacy=Object.hasOwn(older,'index-XZTBv-C4.js')
    ?await keepPrevious(dir,{...current,...previous,...older},bootstrap,load):0
  await writeFile(join(dir,'site-previous.json'),JSON.stringify(previous,null,2)+'\n')
  return last+penultimate+legacy
}

async function download(file) {
  const manifest=file==='site-assets.json'||file==='site-previous.json'
  for(let attempt=0;attempt<3;attempt++){
    try {
      const response=await fetch(site+file,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)})
      if(response.status===404&&manifest)return null
      if(!response.ok)throw Error('HTTP '+response.status+' for '+file)
      const bytes=Buffer.from(await response.arrayBuffer())
      if(bytes.length>(manifest?32_000:3_000_000))throw Error('Unexpected size for '+file)
      return bytes
    } catch(error){
      if(attempt===2)throw error
      await delay(1000*(attempt+1))
    }
  }
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const dir=resolve('dist-pages')
  const current=await writeManifest(dir)
  if(process.env.GITHUB_ACTIONS==='true'&&process.env.GITHUB_REPOSITORY==='big-arch/Learn_Code'&&
    process.env.GITHUB_REF==='refs/heads/main'&&process.env.GITHUB_WORKFLOW==='Publish website'){
    const manifest=await download('site-assets.json')
    // The initial release predates both manifests. Its successor published
    // site-assets.json and kept the initial files, but did not list them.
    const bootstrap=JSON.parse(await readFile(new URL('./pages-36870d3.json',import.meta.url)))
    const previous=manifest?JSON.parse(manifest):bootstrap
    const history=manifest?await download('site-previous.json'):null
    const older=history?JSON.parse(history):Object.hasOwn(previous,'index-XZTBv-C4.js')?bootstrap:{}
    const count=await bridgeReleases(dir,current,previous,older,download,bootstrap)
    console.log('Kept '+count+' previous assets for open tabs.')
  }
}
