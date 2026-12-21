import diner from '../game/order.html?raw';
import {api} from '../game/api.js';
import screen from '../game/screen.html?raw';
import view from '../game/view.js?raw';
import engine from '../game/engine.js?raw';
import source from '../game/source.txt?raw';
import solo from '../../index.html?raw';
// Keep the HTML, station controls and relative co-op engine import on one release.
const build=solo.match(/DEVELOPMENT BUILD \/ ([0-9.]+)/)?.[1];
if(!build)throw new Error('Missing game release');
const assetRoot='/game-v'+build;
const lobby=screen.replace('src="/play.js"', 'src="'+assetRoot+'/play.js"');
// Serve the same solo game without permitting inline JavaScript.
const scripts:string[]=[];
const practice=solo.replace(/<script>([\s\S]*?)<\/script>/g,(_,js)=>'<script src="'+assetRoot+'/solo-'+scripts.push(js)+'.js"></script>');
const orderScript=/<script>([\s\S]*?)<\/script>/;
const orderClient=diner.match(orderScript)?.[1];
if(!orderClient)throw new Error('Missing customer controls');
const ordering=diner.replace(orderScript,'<script src="'+assetRoot+'/order.js"></script>');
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
   const files:Record<string,[string,string]>={'/order':[ordering,'text/html'],'/order.js':[orderClient,'text/javascript'],'/solo':[practice,'text/html'],'/solo-1.js':[scripts[0],'text/javascript'],'/solo-2.js':[scripts[1],'text/javascript'],'/':[lobby,'text/html'],'/play.js':[view,'text/javascript'],'/engine.js':[engine,'text/javascript'],'/source':[source,'text/plain']};
   const path=url.pathname;
   const file=files[path.startsWith(assetRoot+'/')&&path.endsWith('.js')?path.slice(assetRoot.length):path];
   if(!file||!['GET','HEAD'].includes(req.method))return new Response('Not found',{status:404,headers:security});
   return new Response(req.method==='HEAD'?null:file[0],{headers:{...security,'Content-Type':file[1]+'; charset=utf-8'}})
 }
}
