const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'../../..');
const modules=require('../../../modules.json').modules;
const source=(number,name)=>path.join(root,modules.find(value=>value.split('/')[1].startsWith(number+'-')),'src',name+'.js');
const optional={cg:[16,'cinema'],music:[18,'music'],sfx:[19,'audio'],ui:[20,'review'],input:[21,'controls']};
// The names of the printed pictures, and a stamp that changes with them, so that no cache serves an old one.
function art(){
 const folder=path.join(root,modules.find(value=>value.split('/')[1].startsWith('20-')),'assets/art'),hash=crypto.createHash('sha256');
 const list=name=>fs.existsSync(path.join(folder,name))?fs.readdirSync(path.join(folder,name)).filter(file=>file.endsWith('.webp')).sort():[];
 for(const name of ['icons','cards'])for(const file of list(name))hash.update(file).update(fs.readFileSync(path.join(folder,name,file)));
 return {stamp:hash.digest('hex').slice(0,8),icons:list('icons').map(file=>file.slice(0,-5))};
}
async function compile(flags,output){
 const alias={'@gt/indicators':flags.ui?source(20,'indicators'):source('01','absent'),'@gt/menu':flags.input?source(21,'menu'):source('01','absent'),'@gt/theatre':flags.cg?source(20,'review-theatre'):source('01','absent')};
 for(const [key,entry] of Object.entries(optional))alias['@gt/'+key]=flags[key]?source(...entry):source('01','absent');
 const result=await esbuild.build({absWorkingDir:root,entryPoints:[source('01','core')],bundle:true,platform:'browser',format:'iife',target:'es2022',loader:{'.bin':'base64'},alias,legalComments:'none',charset:'utf8',define:{GT_BUILD:JSON.stringify(flags),GT_ART:JSON.stringify(art())},minify:true,metafile:true,write:false});
 const inputs=Object.keys(result.metafile.inputs).map(file=>path.resolve(root,file));
 for(const [key,entry] of Object.entries(optional))if(inputs.includes(source(...entry))!==flags[key])throw Error(key+' inclusion');
 if(output)fs.writeFileSync(output,result.outputFiles[0].contents)
}
async function main(){
 if(process.argv[2]!=='--matrix')return compile(require('../../../profiles.json').preview,process.argv[2]);
 const keys=Object.keys(optional),limit=2**keys.length;
 for(let mask=0;mask<limit;mask++)await compile(Object.fromEntries(keys.map((key,index)=>[key,Boolean(mask&(1<<index))])));
 console.log('PASS',limit+'/'+limit,'combinations')
}
main().catch(error=>{console.error(error);process.exitCode=1});
