// A tab can stay open through a deployment. Its lazy imports and Python worker
// still point at the previous build. Publish exactly one generation of those
// hashed files alongside the new ones, without changing any of the new URLs.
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
  // Always written before retaining old files so they expire on the next deploy.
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

async function download(file) {
  for(let attempt=0;attempt<3;attempt++){
    try {
      const response=await fetch(site+file,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)})
      if(response.status===404&&file==='site-assets.json')return null
      if(!response.ok)throw Error('HTTP '+response.status+' for '+file)
      const bytes=Buffer.from(await response.arrayBuffer())
      if(bytes.length>(file==='site-assets.json'?32_000:3_000_000))throw Error('Unexpected size for '+file)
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
    // Release 36870d3 was deployed before the manifest was introduced.
    const previous=JSON.parse(manifest??await readFile(new URL('./pages-36870d3.json',import.meta.url)))
    const count=await keepPrevious(dir,current,previous,download)
    console.log('Kept '+count+' previous assets for open tabs.')
  }
}
