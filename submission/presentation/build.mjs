// Document-only builder. Reads frozen evidence and never trains or calls the API.
import fs from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {Presentation,PresentationFile,registerPdfFontFace} from '@oai/artifact-tool';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
const skill=process.env.PRESENTATIONS_SKILL_DIR,python=process.env.ARTIFACT_PYTHON,fontdir=process.env.PRESENTATION_FONT_DIR;
if(!skill||!python||!fontdir)throw Error('Set PRESENTATIONS_SKILL_DIR, ARTIFACT_PYTHON, PRESENTATION_FONT_DIR and RUNTIME_NODE_MODULES.');
const {makeSpeakerNotesParagraphs,finalizePresentation}=await import(`${skill}/container_tools/artifact_tool_utils.mjs`);
const {defineLayoutSlot,fillLayoutSlot,addSlideNumber}=await import(`${skill}/container_tools/native_layout_slots.mjs`);
for(const [weight,file]of [[400,'Arial.ttf'],[700,'Arial Bold.ttf']])registerPdfFontFace({family:'Arial',weight,style:'normal',source:new Uint8Array(await fs.readFile(path.join(fontdir,file)))});
const d=JSON.parse(await fs.readFile(path.join(here,'evidence.json'),'utf8'));
const out=path.join(root,'tmp/academic/deck-'+Date.now());await fs.mkdir(out,{recursive:true});
const p=Presentation.create({slideSize:{width:1280,height:720}});
const C={bg:'#FCFBF7',ink:'#243D30',green:'#28553F',muted:'#58685E',rust:'#A56B49',pale:'#E8EDE6'};
function t(s,str,x,y,w,h,size=22,bold=false,color=C.ink,name='Text'){
 const a=s.shapes.add({name,geometry:'textbox',position:{left:x,top:y,width:w,height:h},fill:'none',line:{fill:'none',width:0}});a.text=str;a.text.style={fontFamily:'Arial',fontSize:`${size}pt`,bold,color,insets:0};return a;
}
function box(s,str,x,y,w,h,size=21){const a=s.shapes.add({geometry:'rect',position:{left:x,top:y,width:w,height:h},fill:C.pale,line:{fill:C.green,width:1}});a.text=str;a.text.style={fontFamily:'Arial',fontSize:`${size}pt`,color:C.ink,alignment:'center',verticalAlignment:'middle'};return a;}
function arrow(s,x,y,w=30){t(s,'→',x,y,w,45,25,false,C.green);}
const master=p.masters.add('Academic body');
addSlideNumber(master,{position:{left:1180,top:674,width:40,height:23},style:{fontFamily:'Arial',fontSize:'11pt',color:C.muted}});
const layout=p.layouts.add('Academic research');layout.setParentLayoutId(master.id);
const titleSlot=defineLayoutSlot(layout,{name:'Title',type:'title',index:0,position:{left:64,top:45,width:1152,height:64},style:{fontFamily:'Arial',fontSize:'32pt',bold:true,color:C.ink}});
const subSlot=defineLayoutSlot(layout,{name:'Subtitle',type:'subtitle',index:1,position:{left:64,top:120,width:1152,height:54},style:{fontFamily:'Arial',fontSize:'18pt',color:C.muted}});
const footerSlot=defineLayoutSlot(layout,{name:'Source',type:'body',index:2,position:{left:64,top:674,width:1080,height:26},style:{fontFamily:'Arial',fontSize:'10pt',color:C.muted}});
const notes=[];
function note(s,seconds,cues,sources){s.speakerNotes.text=makeSpeakerNotesParagraphs({cues:[`Timing: ${seconds} seconds.`,...cues],sources});notes.push({slide:p.slides.items.length,seconds,cues,sources});}
function page(title,sub,source){const s=p.slides.add({layoutId:layout.id});s.background.fill=C.bg;fillLayoutSlot(s,titleSlot,title);fillLayoutSlot(s,subSlot,sub);fillLayoutSlot(s,footerSlot,source);return s;}
function bars(s,cats,vals,x,y,w,h,label,color=C.green){return s.charts.add('bar',{position:{left:x,top:y,width:w,height:h},categories:cats,series:[{name:label,values:vals.map(v=>Number(v.toFixed(6))),fill:color,valuesFormatCode:'0.000'}],barOptions:{direction:'bar',gapWidth:65},hasLegend:false,xAxis:{numberFormatCode:'0.0',majorUnit:Math.max(...vals)<1?.1:.5,textStyle:{typeface:'Arial',fontSize:'14pt'}},yAxis:{numberFormatCode:'0.0',majorUnit:Math.max(...vals)<1?.1:.5,textStyle:{typeface:'Arial',fontSize:'14pt'}},dataLabels:{showValue:true,showCategoryName:false,showSeriesName:false,position:'outEnd',numberFormatCode:'0.000',textStyle:{typeface:'Arial',fontSize:'14pt'}},chartFill:C.bg,plotAreaFill:C.bg});}
let s=p.slides.add();s.background.fill=C.bg;
t(s,'PEDON-09',64,48,1100,70,44,true);
t(s,'Explainable Estimation of Topsoil Carbon Concentration\nin Sri Lankan Paddy Ecosystems\nUsing Explainable Boosting Machines',64,164,1152,205,30,true,C.ink,'Title');
t(s,'Can an interpretable model provide competitive estimates\nand explain the environmental contributions?',64,414,1120,100,24,false,C.green);
t(s,'Denuwan Wijesinghe\nCM3720 – Machine Learning\nFaculty of Information Technology, University of Moratuwa',64,557,1100,95,17);
t(s,'6 December 2026',64,680,1050,25,11,false,C.muted);t(s,'1',1180,674,40,23,11,false,C.muted);
note(s,25,['Introduce the research question: accuracy matters, but so does knowing how an environmental model reaches its estimate. This is an application of EBM, not a new algorithm.'],['Research report, introduction; https://github.com/Denuwan392/pedon-09']);
s=page('987 observations from Sri Lankan paddy soils','Laboratory total carbon concentration (%) in 0–15 cm topsoil','Source: Paranavithana et al., Mendeley Data V3 (2023), CC BY 4.0');
t(s,'888',64,214,430,88,48,true,C.green);t(s,'Calibration observations',64,306,450,45,23,true);t(s,'Conditioned Latin hypercube design\nwith nearby additional locations',64,369,480,90,21);
t(s,'99',700,214,430,88,48,true,C.rust);t(s,'Independent evaluation',700,306,510,65,23,true);t(s,'Original stratified random sample\nRetained for final evaluation',700,369,500,85,21);
t(s,'Nine predictors',64,514,330,40,22,true);t(s,'Climate: rainfall, mean/min/max temperature, VPD\nTerrain: elevation, slope, wetness     Vegetation: MODIS EVI',64,568,1140,75,21);
note(s,35,['Explain that total carbon is a concentration, distinct from organic carbon or carbon stock. The source already provides all nine covariates. The original dataset supplies the 888/99 split; our cross-validation does not create it.'],['DATA_CARD.md; https://doi.org/10.17632/dnw2v82r8y.3']);
s=page('Model selection uses calibration data only','Five coordinate-block folds share the same preprocessing and comparison protocol','Source: PEDON-09 frozen selection, CV assignments and training manifest');
box(s,'888 calibration\nobservations',64,230,240,105);arrow(s,318,260);box(s,'108 coordinate blocks\nFive shared CV folds',362,230,300,105);arrow(s,677,260);box(s,'Compare candidates\nSelect by mean RMSE',722,230,360,105);
t(s,'Inside every fold',64,402,500,45,24,true);t(s,'Fit imputation on training rows\nStandardize only Linear Regression\nFit each candidate, score held-out blocks',64,465,610,130,22);
t(s,'After selection is frozen',752,402,460,45,24,true);t(s,'Fit finalists on all 888 rows\nEvaluate the original 99 once',752,465,460,120,22);
t(s,'CRS is unverified. Blocks use source-coordinate units and no spatial buffer.',64,615,1152,35,17,false,C.rust);
note(s,40,['The same folds make model comparisons fairer. Coordinates define groups but never enter the predictor set. Explain why imputation must fit inside each training fold. Selection is not nested, and the unknown CRS limits spatial claims.'],['src/pedon09/preprocessing.py; models/selection.json; reports/cv_assignments.csv']);
s=page('EBM learns an inspectable additive model','Identity-link regression with nonlinear main effects and three pairwise terms','Sources: Lou et al. (2013); Nori et al. (2019); fitted InterpretML 0.6.10 parameters');
t(s,'Prediction = intercept + main effects + pairwise effects',64,218,1152,65,28,true,C.green);
box(s,'Binned environmental\ninputs',64,340,300,96);arrow(s,381,365);box(s,'Small boosted updates\nFour outer bags',437,340,330,96);arrow(s,783,365);box(s,'Learned functions\nExact decomposition',838,340,365,96);
t(s,'Seven EBM configurations',64,490,570,45,24,true);t(s,'Additive, interaction and temperature-reduction trials\nSelected: 128 bins, learning rate 0.04, three leaves',64,551,1110,95,22);
note(s,40,['For squared error, boosting updates follow residual errors. Binning controls resolution and bagging stabilizes fits. The installed version combines greedy updates with cyclic gain calculations and smoothing. The reduced-temperature trial did not improve CV enough to replace the selected model.'],['reports/ebm_interactions_3_parameters.json; reports/cv_results.csv','https://interpret.ml/docs/python/api/ExplainableBoostingRegressor.html']);
s=page('The EBM advantage over Random Forest is modest','Independent evaluation: n = 99; RMSE and MAE in percentage points','Source: PEDON-09 frozen independent evaluation; Random Forest was not tuned');
const order=['ebm_interactions_3','ebm_initial','random_forest','ebm_additive_1','linear','dummy'];
bars(s,['Selected EBM','Initial EBM','Random Forest','Additive EBM','Linear regression','Dummy'],order.map(n=>d.metrics.find(v=>v.model===n).rmse),55,222,810,382,'Independent RMSE (pp)');
t(s,'3.30%',918,226,270,80,42,true,C.green);t(s,'Lower RMSE than the\nfixed Random Forest',918,321,290,80,21);t(s,'Selected EBM\nMAE 0.8523 pp\nR² 0.6106',918,437,290,125,21);
t(s,'Initial EBM has slightly lower MAE. These results do not establish statistical superiority.',64,622,1150,38,17,false,C.rust);
note(s,45,['State the independent RMSE, then explain the modest relative reduction against the tested forest. Do not conflate these test results with calibration CV. The selected and initial EBM are nearly tied, and unequal tuning budgets limit the comparison. Bootstrap intervals are broad and are not a paired significance test.'],['reports/model_comparison.csv; reports/independent_metrics.csv; selection frozen before final evaluation']);
s=page('Native terms explain each prediction','Global magnitude and local signed effects answer different questions','Source: PEDON-09 native EBM explanations; example SL-0001');
bars(s,['Mean temperature','Maximum temperature','Elevation','Rainfall'],['Temp_N','Temp_Max_N','DEM_N','Rainfal_N'].map(n=>d.importance.find(v=>v.term===n).importance),55,235,680,345,'Mean absolute term contribution (pp)');
t(s,'Global importance (pp)',64,189,600,37,20,true);
t(s,'One actual prediction',788,209,410,45,23,true);
t(s,'Intercept                  2.4132%\nMain effects           +0.4863 pp\nInteractions            +0.2882 pp',788,298,420,146,21);
t(s,'Prediction               3.1876%',788,482,420,55,24,true,C.green);
t(s,'Full precision reconstructs\nthe model output within 1e-10.',788,559,420,65,18);
t(s,'Strong temperature collinearity complicates attribution. Associations are not causal effects.',64,631,1150,30,16,false,C.rust);
note(s,40,['Global importance averages absolute contribution magnitude; it is not a signed environmental effect. For this real row, the intercept plus nine main effects plus three interactions gives the displayed prediction. The report includes all individual contributions. This is native EBM arithmetic, not SHAP.'],['reports/global_importance.csv; reports/local_example.json; reports/explanation_validation.json']);
s=page('The frozen model now serves through Azure','Offline research remains separate from online inference','Source: Successful Azure workflow 47645109214 and verified public API smoke test');
const xx=[64,310,556,802,1048];const words=['GitHub\nsource','CI tests\n25 checks','Docker\nGHCR','Azure\nContainer Apps','FastAPI\ninference'];
for(let i=0;i<5;i++){box(s,words[i],xx[i],235,168,105,20);if(i<4)arrow(s,xx[i]+184,268,43);}
box(s,'GitHub OIDC\nEntra ID + RBAC',775,399,335,83,20);
t(s,'↑',871,349,50,45,27,false,C.green);
t(s,'Deployment authentication',775,493,360,35,17,false,C.muted);
t(s,'Artifact integrity',64,403,620,45,23,true);t(s,'Model v1.0.0 with SHA-256 validation\nSmoke tests verify prediction and explanation\nStructured JSON logs feed operational inspection',64,465,660,140,21);
t(s,'East Asia: Consumption hosting, model ebm_interactions_3',64,621,1150,33,18,false,C.green);
note(s,45,['Explain that a Docker image packages the saved model and dependencies. CI validates it before CD publishes to GHCR and deploys. GitHub uses short-lived OIDC tokens to obtain Azure deployment access. This does not mean end users must authenticate to the public API. Logs track operations; production accuracy still needs new laboratory observations. The React frontend on Vercel proxies /api/* requests to this Azure API.'],['.github/workflows/deploy-azure.yml; models/release.json; src/pedon09/api.py','https://github.com/Denuwan392/pedon-09/actions/runs/47645109214',d.api+'/docs',d.frontend_url]);
s=page('Competitive estimates with clear scientific limits','A transparent research model with verified public serving','PEDON-09, CM3720. Native explanations describe model associations');
t(s,'Interpret results within the sampled domain',64,215,1150,48,25,true);
t(s,'High-carbon underestimation and a right-skewed target\nSevere temperature multicollinearity and unverified CRS\nOnly 99 independent sites and unequal tuning budgets',64,293,1150,140,23);
t(s,'Next: fresh laboratory evaluation and equally tuned comparisons',64,455,1150,48,22,true,C.green);
t(s,'Live API and Swagger',64,526,1150,32,17,true);t(s,d.api+'/docs',64,566,1150,33,14.5,false,C.green).hyperlink={uri:d.api+'/docs',isExternal:true};
t(s,'github.com/Denuwan392/pedon-09',64,607,1150,30,17,false,C.green).hyperlink={uri:'https://github.com/Denuwan392/pedon-09',isExternal:true};
if(d.frontend_url){t(s,`Frontend: ${d.frontend_url}`,64,644,1120,24,14,false,C.green).hyperlink={uri:d.frontend_url,isExternal:true};}else{t(s,'Frontend: in development; Vercel deployment not yet verified',64,644,1120,24,14,false,C.muted);}
note(s,30,['Close on both findings: the EBM is competitive and decomposes each prediction, but its limitations remain material. High-carbon samples can be substantially underestimated. Open the live Vercel frontend or Swagger API for demonstration if time permits.'],['Report limitations; reports/independent_predictions.csv',d.frontend_url,d.api+'/docs','https://github.com/Denuwan392/pedon-09']);
for(const [i,s]of p.slides.items.entries()){const b=await p.export({slide:s,format:'png',scale:1});await fs.writeFile(path.join(out,`slide-${i+1}.png`),new Uint8Array(await b.arrayBuffer()));}
const pdf=await p.export({format:'pdf'});await fs.writeFile(path.join(out,'PEDON09_Presentation.pdf'),new Uint8Array(await pdf.arrayBuffer()));
execFileSync(python,[path.join(here,'link_pdf.py'),path.join(out,'PEDON09_Presentation.pdf')]);
const candidate=path.join(out,'candidate.pptx');await(await PresentationFile.exportPptx(p)).save(candidate);
const result=await finalizePresentation({workspaceDir:root,candidatePath:candidate,finalPath:path.join(out,'PEDON09_Presentation.pptx'),pythonExecutable:python,integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry','--cover-role','cover'],explicitTotalSlideCount:8,requiredNativeChartOwnerSlides:[5,6],requiredNativeTableOwnerSlides:[],fontPolicy:{basis:'design',families:['Arial']},materializeLiteralChartWorkbooks:true,chartSources:{'ppt/slides/charts/chart1.xml':'reports/independent_metrics.csv, all six finalists; RMSE in percentage points; original n=99 evaluation set.','ppt/slides/charts/chart2.xml':'reports/global_importance.csv; four highest main terms, mean absolute native contribution in percentage points.'},verifyArtifactToolImport:true,receiptPath:path.join(root,'tmp/academic',path.basename(out)+'-validation.json')});
await fs.writeFile(path.join(here,'speaker_notes.md'),'# PEDON-09 five-minute speaker notes\n\nTotal: '+notes.reduce((a,n)=>a+n.seconds,0)+' seconds.\n\n'+notes.map(n=>`## Slide ${n.slide} (${n.seconds} seconds)\n\n${n.cues.join('\n\n')}\n\nSources: ${n.sources.join('; ')}\n`).join('\n'));
await fs.writeFile(path.join(root,'tmp/academic/latest-deck.txt'),out);console.log(JSON.stringify({out,slides:8,validation:result.finalSha256}));
