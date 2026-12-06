// Run with the bundled Artifact Tool runtime; see docs/ARTIFACT_BUILD.md.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Presentation, PresentationFile, registerPdfFontFace } from '@oai/artifact-tool';
import { addBatch } from './presentation_slides.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const skill=process.env.PRESENTATIONS_SKILL_DIR;
const python=process.env.ARTIFACT_PYTHON;
if(!skill || !python) throw Error('Set PRESENTATIONS_SKILL_DIR and ARTIFACT_PYTHON');
const {finalizePresentation,makeSpeakerNotesParagraphs}=await import(`${skill}/container_tools/artifact_tool_utils.mjs`);
const staging=path.join(root,'tmp/slides');
const output=path.join(root,'submission');
await fs.mkdir(staging,{recursive:true});await fs.mkdir(output,{recursive:true});
for (const [weight,file] of [[400,'Arial.ttf'],[700,'Arial Bold.ttf']]) registerPdfFontFace({family:'Arial',weight,style:'normal',source:new Uint8Array(await fs.readFile(path.join(process.env.PRESENTATION_FONT_DIR,file)))});
const presentation=Presentation.create({slideSize:{width:1280,height:720}});
const cover=presentation.slides.add();cover.background.fill='#faf9f5';
function text(value,x,y,w,h,size,bold=false,name='Text') {
 const s=cover.shapes.add({geometry:'textbox',name,position:{left:x,top:y,width:w,height:h},fill:'none',line:{fill:'none',width:0}});
 s.text=value;s.text.style={fontFamily:'Arial',fontSize:`${size}pt`,bold,color:'#303931'};
}
text('PEDON-09',72,90,1120,100,52,true,'Title');
text('Explainable Estimation of Topsoil Carbon Concentration in Sri Lankan Paddy Ecosystems Using Explainable Boosting Machines',72,235,1110,195,30,false,'Subtitle');
text('CM3720 – Machine Learning\nFaculty of Information Technology, University of Moratuwa',72,505,1110,90,20);
text('6 December 2026',72,635,1100,35,16);
cover.speakerNotes.text=makeSpeakerNotesParagraphs({cues:['Ask whether transparent environmental estimates can be competitive. Describe the work as an application of an established EBM algorithm.'],sources:['https://github.com/Denuwan392/pedon-09','https://doi.org/10.17632/dnw2v82r8y.3']});
for(const batch of [1,2,3]) await addBatch({presentation,input:{batch}});
for(const [i,s] of presentation.slides.items.entries()) {
 const png=await presentation.export({slide:s,format:'png',scale:1});
 await fs.writeFile(path.join(staging,`slide-${i+1}.png`),new Uint8Array(await png.arrayBuffer()));
}
const pdf=await presentation.export({format:'pdf'});
await fs.writeFile(path.join(output,'PEDON09_Presentation.pdf'),new Uint8Array(await pdf.arrayBuffer()));
const candidate=path.join(staging,'candidate.pptx');
await(await PresentationFile.exportPptx(presentation)).save(candidate);
const final=path.join(output,'PEDON09_Presentation.pptx');
const validation=await finalizePresentation({
 workspaceDir:root,candidatePath:candidate,finalPath:final,pythonExecutable:python,
 integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),
 layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),
 layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--cover-role','cover'],
 explicitTotalSlideCount:7,requiredNativeChartOwnerSlides:[4,5],requiredNativeTableOwnerSlides:[],
 fontPolicy:{basis:'design',families:['Arial']},materializeLiteralChartWorkbooks:true,
 chartSources:{'ppt/slides/charts/chart1.xml':'PEDON-09 reports/independent_metrics.csv; RMSE in percentage points; n=99.',
               'ppt/slides/charts/chart2.xml':'PEDON-09 reports/global_importance.csv; native mean absolute term contribution in percentage points.'},
 verifyArtifactToolImport:true,receiptPath:path.join(staging,'validation.json')
});
console.log(JSON.stringify(validation));
