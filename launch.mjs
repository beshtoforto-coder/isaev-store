import {makeServer} from './server.mjs'
import {mkdirSync} from 'node:fs'
import {spawn} from 'node:child_process'
const url='http://127.0.0.1:4173'
function open(){console.log(url);spawn('explorer.exe',[url],{windowsHide:true,stdio:'ignore'}).unref()}
try{
 const res=await fetch(url+'/api/config',{signal:AbortSignal.timeout(1200)})
 if((await res.json()).mode==='demo'){open();process.exit(0)}
}catch{}
mkdirSync('data',{recursive:true})
makeServer('data/demo.sqlite').listen(4173,'127.0.0.1',open)
