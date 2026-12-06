// Reusable callback for the connected editable presentation. Does not train models.
const { makeSpeakerNotesParagraphs } = await import(`${process.env.PRESENTATIONS_SKILL_DIR}/container_tools/artifact_tool_utils.mjs`);

function text(slide, value, x, y, width, height, size=22, bold=false, color='#303931') {
  const shape=slide.shapes.add({geometry:'textbox',position:{left:x,top:y,width,height},fill:'none',line:{fill:'none',width:0}});
  shape.text=value;
  shape.text.style={fontFamily:'Arial',fontSize:`${size}pt`,bold,color};
  return shape;
}
function page(presentation,title,subtitle) {
  const s=presentation.slides.add({width:1280,height:720});
  s.background.fill='#faf9f5';
  text(s,title,64,48,1150,72,32,true);
  text(s,subtitle,64,132,1140,65,18,false,'#5a675e');
  return s;
}
function notes(s,cues,sources) {s.speakerNotes.text=makeSpeakerNotesParagraphs({cues,sources});}
function chart(s,categories,values,label) {
  return s.charts.add('bar',{
    position:{left:60,top:225,width:790,height:390},categories,
    series:[{name:label,values,fill:'#426b50',valuesFormatCode:'0.000'}],
    barOptions:{direction:'bar'},hasLegend:false,
    xAxis:{textStyle:{typeface:'Arial',fontSize:16}},
    yAxis:{textStyle:{typeface:'Arial',fontSize:16}},
    dataLabels:{showValue:true,numberFormatCode:'0.000',position:'outEnd',textStyle:{typeface:'Arial',fontSize:16}},
    chartFill:'#faf9f5',plotAreaFill:'#faf9f5'
  });
}

export async function addBatch({presentation,input}) {
  if (input.batch===1) {
    if(presentation.slides.items.length===2 && presentation.slides.getItem(0).shapes.items.length===0) presentation.slides.keep([1]);
    if(presentation.slides.items.length!==1) throw Error('Unexpected deck state before batch 1');
    let s=page(presentation,'987 observations from Sri Lankan paddy soils','Laboratory total carbon concentration in 0–15 cm topsoil');
    text(s,'888',70,240,480,95,54,true,'#426b50');
    text(s,'Calibration observations\nConditioned Latin hypercube sampling\nIncludes nearby additional sites',70,350,530,180,21);
    text(s,'99',710,240,450,95,54,true,'#a76b46');
    text(s,'Independent evaluation observations\nStratified random sampling\nHeld out until selection was frozen',710,350,500,180,21);
    text(s,'Nine tabulated environmental covariates. All source observations retained. CC BY 4.0.',70,595,1130,60,18);
    notes(s,['Explain climate, terrain and EVI as environmental proxies. Distinguish total carbon from organic carbon and carbon stock.'],['Paranavithana et al. (2023), https://doi.org/10.17632/dnw2v82r8y.3','DATA_CARD.md and data/processed/metadata.json']);
    s=page(presentation,'EBM explains predictions through additive effects','Seven EBM candidates share five coordinate-block validation folds');
    text(s,'Prediction = base + feature effects + pairwise effects',70,225,1140,85,28,true,'#426b50');
    text(s,'Learning\nBinned features\nSmall boosted trees\nFour outer bags\nSquared-error regression objective',70,350,530,240,22);
    text(s,'Model selection\n888 calibration observations only\n108 coordinate blocks, five folds\nLowest mean validation RMSE\nThree selected pairwise terms',700,350,510,240,22);
    text(s,'Coordinates define groups only. Physical CRS and block distance remain unverified.',70,625,1120,40,16);
    notes(s,['Boosting corrects residual errors. Binning controls resolution and bagging stabilizes effects. Explain fold-local preprocessing.'],['Nori et al. (2019), https://arxiv.org/abs/1909.09223','https://interpret.ml/docs/ebm.html','reports/cv_assignments.csv and models/selection.json']);
  } else if(input.batch===2) {
    if(presentation.slides.items.length!==3) throw Error('Unexpected deck state before batch 2');
    let s=page(presentation,'The EBM improvement over Random Forest is modest','Independent RMSE in percentage points of carbon concentration, n = 99');
    chart(s,['Selected EBM','Initial EBM','Random Forest','Additive EBM','Linear regression','Dummy'],[1.373278,1.374061,1.420125,1.478657,1.480700,2.213799],'Independent RMSE (pp)');
    text(s,'3.30%',900,240,300,90,44,true,'#426b50');
    text(s,'Lower RMSE than the fixed Random Forest configuration',900,335,300,135,21);
    text(s,'Selected EBM\nMAE 0.8523 pp\nR² 0.6106',900,485,300,125,21);
    text(s,'Unequal tuning budgets and overlapping uncertainty intervals limit superiority claims.',70,640,1130,40,16);
    notes(s,['Distinguish calibration selection from the independent test. The initial EBM has slightly lower MAE. The RF received no tuning. Do not claim statistical significance.'],['reports/model_comparison.csv and reports/independent_metrics.csv','Relative RMSE reduction = (1.420125 - 1.373278) / 1.420125']);
    s=page(presentation,'Rainfall has the largest native term importance','Mean absolute contribution, in percentage points, across calibration observations');
    chart(s,['Rainfall','Elevation','Maximum temperature','Mean temperature','Minimum temperature'],[.474693,.303582,.237758,.234266,.142835],'Mean absolute contribution (pp)');
    text(s,'One actual example',900,240,310,60,23,true);
    text(s,'Base 2.4132%\nNet effects +0.7745 pp\nPrediction 3.1876%',900,330,310,170,21);
    text(s,'Native terms reconstruct the prediction exactly',900,525,310,95,20);
    text(s,'Correlated predictors share attribution. Learned effects do not establish causality.',70,640,1120,40,16);
    notes(s,['Magnitude is not direction. Temperature collinearity makes attribution less unique. Show the live waterfall if time permits.'],['reports/global_importance.csv','reports/local_example.json, SL-0001','reports/explanation_validation.json']);
  } else {
    if(presentation.slides.items.length!==5) throw Error('Unexpected deck state before batch 3');
    let s=page(presentation,'Saved artifacts keep inference separate from training','Reproducible commands, MLflow tracking and automated validation');
    text(s,'Research workflow',70,230,520,55,24,true,'#426b50');
    text(s,'Source workbook and checksums\nFold-local preprocessing and CV\nFrozen selection and independent test\nSaved model and recorded explanations',70,320,550,230,22);
    text(s,'Application workflow',710,230,500,55,24,true,'#426b50');
    text(s,'Validate environmental inputs\nLoad checksum-verified EBM\nPredict and explain native terms\nDisplay actual evaluation results',710,320,500,230,22);
    text(s,'19 tests pass locally and on Linux CI. Public deployment remains unverified.',70,610,1130,65,18);
    notes(s,['For a 30-second demo select SL-0001, estimate carbon, then show the contribution sum. Use the local app if the public URL is not yet verified. No model fitting occurs during app startup.'],['tests/test_app.py and .github/workflows/tests.yml','https://github.com/Denuwan392/pedon-09','docs/DEPLOYMENT.md']);
    s=page(presentation,'Competitive estimates with important limitations','Transparent prediction supports environmental research within the sampled domain');
    text(s,'What the study establishes',70,235,550,55,24,true,'#426b50');
    text(s,'EBM is competitive with the tested baselines\nNative explanations expose each prediction\nThe original evaluation split remains intact',70,330,550,235,22);
    text(s,'What limits the conclusion',710,235,500,55,24,true,'#a76b46');
    text(s,'High-carbon observations are underestimated\nTemperature variables are strongly collinear\nCRS and physical block distance are unknown\nRandom Forest was not tuned',710,330,500,245,21);
    text(s,'Next: verify spatial metadata, balance tuning budgets and collect fresh external evaluation data',70,625,1120,55,17);
    notes(s,['The eight evaluation observations at or above 5% carbon have mean signed error -2.3074 pp. Avoid interpreting near-zero average bias as accuracy for high-carbon sites. End with the scope: total concentration, not carbon stock or laboratory replacement.'],['docs/RESEARCH_REPORT.md','reports/independent_predictions.csv','reports/tables/variance_inflation_factors.csv']);
  }
  return {slides:presentation.slides.items.length};
}
