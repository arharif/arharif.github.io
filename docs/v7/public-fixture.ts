import {test as base} from "@playwright/test"
import {execFile} from "node:child_process"
import {promisify} from "node:util"
export type {Locator,Page} from "@playwright/test"
export {expect} from "@playwright/test"
const cache=new Map<string,ReturnType<typeof get>>()
async function get(url:string){
 const {stdout}=await promisify(execFile)("curl",["-sS","--compressed","--max-time","55","--retry","2","--write-out","\\n%{http_code} %{content_type}\\n%{redirect_url}",url],{encoding:"buffer",maxBuffer:25000000})
 const end=stdout.lastIndexOf(10)
 const split=stdout.lastIndexOf(10,end-1)
 const meta=stdout.subarray(split+1,end).toString()
 const status=Number(meta.slice(0,3))
 if(status>=300&&status<400)return {status,headers:{location:stdout.subarray(end+1).toString()}}
 if(status!==200)throw new Error("HTTP "+status+" for "+url)
 return {status,contentType:meta.slice(4),body:stdout.subarray(0,split)}
}
export async function connect(page:import("@playwright/test").Page){
 if(process.env.SHA||process.env.RELAY){
  await page.route("**/*",async route=>{
   const url=new URL(route.request().url())
   if(url.origin!==(process.env.SHA?"https://arharif.github.io":"http://127.0.0.1:4174")||route.request().method()!=="GET")return route.abort()
   const key=url.href
   if(!cache.has(key))cache.set(key,get(key))
   try{await route.fulfill(await cache.get(key)!)}
   catch(e){cache.delete(key);console.error(String(e).slice(0,180));await route.abort()}
  })
 }
}
export const test=base.extend({
 page:async({page},use)=>{
 await connect(page)
 await use(page)
 }
})
