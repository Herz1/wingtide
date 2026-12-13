// Regenerate the web runtime while preserving the credited embedded media.
// Only scene stills and the runtime change. Audio is part of the game build.
import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const root=dirname(fileURLToPath(import.meta.url));
const read=f=>readFileSync(resolve(root,f),'utf8');
const previous=read('docs/index.html');
function block(name){
 const left='<!-- '+name+' -->',right='<!-- /'+name+' -->';
 const a=previous.indexOf(left),b=previous.indexOf(right,a);
 if(a<0||b<0)throw Error('Missing embedded block '+name);
 return previous.slice(a,b+right.length);
}
const config={entryPoints:['src/main.mjs'],absWorkingDir:root,write:false,platform:'browser',minify:true,bundle:true,
 target:['chrome96','safari16','firefox109'],legalComments:'none',define:{DEBUG_BUILD:'false'}};
const compiled=(await build(config)).outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const body=read('src/index.html').replace('</head>',()=>'<link rel="preload" as="image" href="./scene/hero.webp"><meta property="og:image" content="https://herz1.github.io/wingtide/scene/hero.webp">'+block('fonts')+'<style>'+read('src/style.css')+'</style></head>').replace('</body>',()=>block('startup')+'<script>'+compiled+'</script>'+block('soundtrack')+'</body>');
writeFileSync(resolve(root,'docs/index.html'),body);
console.log('Web build',Buffer.byteLength(body),'bytes');
