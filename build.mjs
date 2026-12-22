// Generate docs/index.html from src/. Audio lives in docs/media and is fetched on demand.
import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const root=dirname(fileURLToPath(import.meta.url));
const read=f=>readFileSync(resolve(root,f),'utf8');
const config={entryPoints:['src/main.mjs'],absWorkingDir:root,write:false,platform:'browser',minify:true,bundle:true,
 target:['chrome96','safari16','firefox109'],legalComments:'none',define:{DEBUG_BUILD:'false'}};
const compiled=(await build(config)).outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const body=read('src/index.html')
 .replace('</head>',()=>'<!-- fonts --><style>'+read('src/fonts.css')+'</style><!-- /fonts --><style>'+read('src/style.css')+'</style></head>')
 .replace('</body>',()=>read('src/startup.html')+'<script>'+compiled+'</script></body>');
writeFileSync(resolve(root,'docs/index.html'),body);
console.log('Web build',Buffer.byteLength(body),'bytes');
