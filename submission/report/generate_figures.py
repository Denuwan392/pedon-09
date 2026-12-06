"""Render vector exhibits from frozen numerical artifacts; never fit a model."""
from pathlib import Path
import json
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
ROOT=Path(__file__).resolve().parents[2]
OUT=Path(__file__).resolve().parent/'figures'
OUT.mkdir(exist_ok=True)
plt.rcParams.update({'font.family':'serif','font.size':10,'axes.titlesize':11,'axes.labelsize':10,'pdf.fonttype':42,'svg.fonttype':'none','axes.spines.top':False,'axes.spines.right':False,'savefig.bbox':'tight'})
G='#28553f';B='#a56b49'; GREY='#77857e'
def save(fig,name):
 fig.savefig(OUT/(name+'.pdf'));fig.savefig(OUT/(name+'.png'),dpi=190);plt.close(fig)
cal=pd.read_csv(ROOT/'data/processed/calibration.csv')
fig,ax=plt.subplots(1,2,figsize=(7,2.65),layout='constrained')
ax[0].hist(cal.TC1,bins=np.arange(0,19,.75),color=G,edgecolor='white',linewidth=.5)
ax[0].set(xlabel='Topsoil total carbon (%)',ylabel='Calibration observations',title='(a) Right-skewed carbon concentration')
names=['Temp_N','Temp_Min_N','Temp_Max_N'];corr=cal[names].corr()
im=ax[1].imshow(corr,vmin=0,vmax=1,cmap='Greens')
ax[1].set(xticks=range(3),yticks=range(3),xticklabels=['Mean','Min.','Max.'],yticklabels=['Mean','Minimum','Maximum'],title='(b) Temperature Pearson correlations')
for i in range(3):
 for j in range(3):ax[1].text(j,i,f'{corr.iloc[i,j]:.3f}',ha='center',va='center',color='white' if corr.iloc[i,j]>.65 else '#222')
save(fig,'eda')
m=pd.read_csv(ROOT/'reports/model_comparison.csv'); names=['Dummy','Linear','Random Forest','Initial EBM','Additive EBM','Selected EBM']
fig,ax=plt.subplots(1,2,figsize=(7,2.75),layout='constrained')
for a,col,title in [(ax[0],'cv_rmse_mean','(a) Calibration: mean five-fold RMSE'),(ax[1],'rmse','(b) Independent evaluation: n = 99')]:
 a.barh(names[::-1],m[col].values[::-1],color=[G]+[GREY]*5)
 a.set(xlim=(0,2.65),xlabel='RMSE (percentage points)',title=title)
 for i,v in enumerate(m[col].values[::-1]):a.text(v+.035,i,f'{v:.3f}',va='center',fontsize=9)
save(fig,'comparison')
p=pd.read_csv(ROOT/'reports/independent_predictions.csv');print('Prediction columns',list(p.columns))
if 'model' in p:p=p[p.model=='ebm_interactions_3']
y=p['TC1']; yh=p['predicted'];res=yh-y
fig,ax=plt.subplots(1,2,figsize=(7,2.8),layout='constrained')
ax[0].scatter(y,yh,s=18,alpha=.7,color=G);ax[0].plot([0,18],[0,18],ls='--',c=GREY,lw=1)
ax[0].set(xlim=(0,18),ylim=(0,18),xlabel='Observed total carbon (%)',ylabel='Predicted total carbon (%)',title='(a) Independent predictions')
ax[1].scatter(yh,res,s=18,alpha=.7,color=G);ax[1].axhline(0,ls='--',c=GREY,lw=1)
ax[1].set(xlabel='Predicted total carbon (%)',ylabel='Prediction − observation (pp)',title='(b) Residual structure')
save(fig,'diagnostics')
effects=json.loads((ROOT/'reports/global_effects.json').read_text());print('Effect keys',effects[0].keys(),effects[-1].keys())
imp=pd.read_csv(ROOT/'reports/global_importance.csv');print('Importance columns',list(imp.columns))
labels={'Rainfal_N':'Rainfall','DEM_N':'Elevation','Temp_N':'Mean temperature','Temp_Max_N':'Maximum temperature','Temp_Min_N':'Minimum temperature','VPD_N':'VPD','Modis_N':'EVI','Slope_d_N':'Slope','SAGA_WI_N':'Wetness'}
def label(s):return ' × '.join(labels.get(v,v) for v in s.split(' & '))
fig,ax=plt.subplots(figsize=(7,3.25),layout='constrained')
vals=imp.sort_values('importance'); ax.barh([label(v) for v in vals.term],vals.importance,color=[B if ' & ' in v else G for v in vals.term]);ax.set(xlabel='Mean absolute native term contribution (percentage points)');save(fig,'importance')
fig,ax=plt.subplots(1,2,figsize=(7,2.6),layout='constrained')
for a,term,unit in [(ax[0],'Rainfal_N','mm/year'),(ax[1],'DEM_N','m')]:
 e=next(v for v in effects if v['term']==term);a.stairs(e['scores'],e['edges'],baseline=None,color=G,lw=1.2);a.axhline(0,color=GREY,lw=.7);a.set(xlabel=f'{label(term)} ({unit})',ylabel='Contribution (pp)',title='Learned '+label(term).lower()+' effect')
save(fig,'effects')
local=json.loads((ROOT/'reports/local_example.json').read_text());cs=local['contributions'];base=local['intercept'];pred=local['prediction'];assert abs(base+sum(x['contribution'] for x in cs)-pred)<1e-10
fig,ax=plt.subplots(figsize=(7,3.45),layout='constrained');curr=base
labs=['Intercept']+[label(x['term']) for x in cs]+['Prediction'];vals=[base]+[x['contribution'] for x in cs]+[pred]
ax.barh(0,base,color=GREY)
for i,c in enumerate(cs,1):
 v=c['contribution'];ax.barh(i,abs(v),left=min(curr,curr+v),color=G if v>=0 else B);ax.text(max(curr,curr+v)+.035,i,f'{v:+.3f}',va='center',fontsize=8);curr+=v
ax.barh(len(labs)-1,pred,color=G);ax.set(yticks=range(len(labs)),yticklabels=labs,xlabel='Additive carbon scale (%)',xlim=(0,4.2));ax.invert_yaxis();ax.text(base+.035,0,f'{base:.4f}',va='center',fontsize=8);ax.text(pred+.035,len(labs)-1,f'{pred:.4f}',va='center',fontsize=8);save(fig,'local')
