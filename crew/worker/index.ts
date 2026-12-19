import {api} from '../game/api.js';
import screen from '../game/screen.html?raw';
import view from '../game/view.js?raw';
import engine from '../game/engine.js?raw';
import source from '../game/source.txt?raw';
import solo from '../../index.html?raw';
// Serve the same solo game without permitting inline JavaScript.
const scripts:string[]=[];
const practice=solo.replace(/<script>([\s\S]*?)<\/script>/g,(_,js)=>'<script src="/solo-'+scripts.push(js)+'.js"></script>');
const security={
 'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
 'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
 'Permissions-Policy':'camera=(),microphone=(),geolocation=(),payment=()',
 'Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin'
};
export default {
 async fetch(req:Request,env:Cloudflare.Env){
   const url=new URL(req.url);
   if(url.pathname==='/crew'){
     try{return await api(req,env.DB)}
     catch{return Response.json({error:'Service unavailable. Please retry.'},{status:503,headers:security})}
   }
   const files:Record<string,[string,string]>={'/solo':[practice,'text/html'],'/solo-1.js':[scripts[0],'text/javascript'],'/solo-2.js':[scripts[1],'text/javascript'],'/':[screen,'text/html'],'/play.js':[view,'text/javascript'],'/engine.js':[engine,'text/javascript'],'/source':[source,'text/plain']};
   const file=files[url.pathname];
   if(!file||!['GET','HEAD'].includes(req.method))return new Response('Not found',{status:404,headers:security});
   return new Response(req.method==='HEAD'?null:file[0],{headers:{...security,'Content-Type':file[1]+'; charset=utf-8'}})
 }
}
