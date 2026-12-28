/* 圖解及互動教具。用 node assets/lesson.js 可在同一目錄更新 SVG 靜態圖。 */
(()=>{
'use strict'
const navy='#113956',teal='#00797c',blue='#2665ad',gold='#ffbf4a',rust='#b24f25',pale='#e7f5f5',gray='#567187',white='#fff',grid='#d4e4ea'
const palette=[teal,blue,rust,'#8c5396']
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)), join=(a,f)=>a.map(f).join(''), mean=a=>a.reduce((x,y)=>x+y,0)/a.length
const graph=(contents,w=600,h=460)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" fill="none" stroke-linecap="round" stroke-linejoin="round" width="'+w+'" height="'+h+'">'+contents+'</svg>'
const label=(x,y,s,size=22,c=navy,a='middle',wt=600)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+a+'" font-family="PingFang TC,Microsoft JhengHei,sans-serif" font-weight="'+wt+'" fill="'+c+'" font-size="'+size+'">'+s+'</text>'
const line=(x,y,X,Y,c=navy,w=3,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>'
const path=(pts,c=teal,w=4,dash='')=>'<polyline points="'+pts.map(p=>p.join(',')).join(' ')+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+dash+'"/>'
const dot=(x,y,r=7,c=teal,b=white,sw=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+b+'" stroke-width="'+sw+'"/>'
const rect=(x,y,w,h,c,b='none',r=6)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+b+'" stroke-width="2"/>'
const stage=(i,body)=>'<g class="stage" data-show="'+i+'">'+body+'</g>'
const houses=[[20,800],[25,1050],[30,1200],[35,1300],[40,1650],[45,1750]]
const groups=[[1.5,1.9],[2.3,2.4],[1.1,3.6],[2.9,3.5],[3.5,2.1],[2.1,1.3],[1.8,4.1],[2.2,7.9],[1.3,7.2],[2.9,8.4],[2.7,6.6],[4,7.3],[3.8,8.9],[1,8.6],[6.7,2.6],[8.2,2.1],[7.9,3.3],[8.9,4.1],[8.5,1.1],[6.8,4.3],[7.5,1.4]]
function axes(x0,x1,y0,y1,xTicks,yTicks,xTitle,yTitle){
 const X=x=>80+488*(x-x0)/(x1-x0),Y=y=>346-284*(y-y0)/(y1-y0)
 let base=label(80,35,yTitle,20,gray,'start')+label(567,409,xTitle,20,gray,'end')
 base+=join(yTicks,t=>line(80,Y(t),568,Y(t),grid,1.5)+label(67,Y(t)+7,t,18,gray,'end'))
 base+=join(xTicks,t=>label(X(t),375,t,18,gray))+path([[80,55],[80,346],[568,346]],gray,2)
 return {X,Y,base}
}
function housing(mode,w=40,b=0){
 const {X,Y,base}=axes(17,48,0,2600,[20,25,30,35,40,45],[0,500,1000,1500,2000,2500],'坪數（坪）','房價（萬元）')
 const points=join(houses,([x,y])=>dot(X(x),Y(y),7,navy))
 const fit=line(X(17),Y(w*17+b),X(48),Y(w*48+b),teal,4)
 const residuals=join(houses,([x,y])=>line(X(x),Y(y),X(x),Y(w*x+b),rust,5))
 const price=w*32+b,pt=path([[X(32),346],[X(32),Y(price)],[80,Y(price)]],rust,2,'6 6')+dot(X(32),Y(price),9,gold,navy)+label(X(32)-10,Y(price)-26,price+' 萬',22,rust,'end')
 if(mode==='loss')return graph(base+fit+points+stage(1,residuals+dot(X(35),Y(1400),5,white,rust)+line(X(35)+6,Y(1350),465,265,rust,2)+label(471,291,'高估 100 萬',22,rust))+stage(2,label(300,436,'MAE ＝ 250 ÷ 6 ≈ 41.7 萬元',21,teal))+stage(3,label(300,469,'MSE ＝ 17,500 ÷ 6 ≈ 2,916.7（萬元）²',21,teal)),600,482)
 if(mode==='trend')return graph(base+stage(2,fit)+points+stage(3,pt))
 return graph(base+fit+residuals+points+pt,600,420)
}
function scatter(centers=[],ids=[],mode=false,prev=[]){
 const {X,Y,base}=axes(0,10,0,10,[],[],'消費頻率（已縮放）','平均金額（已縮放）')
 let a=base
 if(mode){
   a+=join(groups,([x,y])=>dot(X(x),Y(y),8,gray))
   a+=stage(2,join(groups,([x,y],i)=>dot(X(x),Y(y),9,palette[Math.floor(i/7)])))
   a+=stage(3,label(449,181,'頻繁小額',22,rust)+label(329,89,'低頻大額',22,blue)+label(308,326,'低頻小額',22,teal))
 }else{
   if(ids.length)a+=join(groups,([x,y],i)=>line(X(x),Y(y),X(centers[ids[i]][0]),Y(centers[ids[i]][1]),grid,2))
   a+=join(groups,([x,y],i)=>dot(X(x),Y(y),8,palette[ids[i]]||gray))
   a+=join(centers,([x,y],i)=>{
     let cx=X(x),cy=Y(y)
     return (prev[i]?line(X(prev[i][0]),Y(prev[i][1]),cx,cy,navy,2,'5 5'):'')+dot(cx,cy,14,white,palette[i],3)+line(cx-6,cy-6,cx+6,cy+6,navy,4)+line(cx-6,cy+6,cx+6,cy-6,navy,4)
   })
 }
 return graph(a,600,420)
}
const pictures={
 sets:()=>graph(dot(300,232,222,'#dcebf6',blue,2)+label(300,75,'人工智慧 AI',28)+stage(2,dot(300,274,164,'#aee2dc',teal,2)+label(300,175,'機器學習 ML',26))+stage(3,dot(300,314,104,navy,navy)+label(300,310,'深度學習',25,white)+label(300,346,'DL',25,white))),
 trend:()=>housing('trend'),loss:()=>housing('loss'),
 params:()=>{const {X,Y,base}=axes(0,45,0,2000,[0,10,20,30,40],[0,500,1000,1500,2000],'坪數（坪）','房價（萬元）')
 return graph(base+label(322,32,'ŷ = wx + b',26)+line(X(0),Y(200),X(45),Y(1325),blue,4)+label(446,262,'w = 25，b = 200',21,blue)+stage(1,line(X(0),Y(0),X(45),Y(1800),teal,4)+label(306,125,'w = 40，b = 0',21,teal))+stage(2,label(300,445,'學習率決定每次調整的步幅',22,gray)))},
 supervised:()=>graph(join([20,30,40],(v,i)=>rect(20+i*193,28,174,92,pale)+label(107+i*193,64,v+' 坪',24)+label(107+i*193,98,[800,1200,1650][i]+' 萬元',22,teal)+line(107+i*193,124,300,197,gray,2))+rect(185,190,230,73,navy)+label(300,236,'房價模型',27,white)+stage(2,path([[420,228],[499,228],[499,167],[395,167]],rust,3)+path([[405,157],[394,167],[405,177]],rust,3)+label(510,264,'修正參數',21,rust))+stage(3,label(105,367,'新屋 32 坪',23)+line(186,355,246,355,teal)+path([[236,345],[247,355],[236,365]],teal)+rect(250,322,102,65,pale,teal)+label(301,363,'模型',23)+line(358,355,418,355,teal)+path([[408,345],[419,355],[408,365]],teal)+label(501,366,'預測價格',23))),
 groups:()=>scatter([],[],true),
 maze:()=>{
   const tile=(x,y)=>[140+x*80,65+y*80]
   const route=[[0,0],[1,0],[1,1],[2,1],[3,1],[3,2],[3,3],[4,3],[4,4]].map(a=>tile(...a))
   return graph(seq(25,i=>rect(102+i%5*80,27+Math.floor(i/5)*80,76,76,[2,4,5,9,11,12,15,17,22].includes(i)?navy:pale,'none',2)).join('')+
    stage(2,path(route,teal,6,'10 9')+join(route.slice(1,-1),([x,y])=>dot(x,y,8,teal)))+
    rect(116,46,48,36,blue)+dot(130,62,4,white)+dot(150,62,4,white)+line(140,45,140,36,blue)+dot(140,35,4,blue)+rect(424,350,72,71,gold)+label(460,393,'出口',22)+stage(3,label(300,454,'8 步走到出口，總分 −8 ＋ 10 ＝ 2',21,teal)))
 },
 decision:()=>{
   const node=(x,y,t,c=navy)=>rect(x-120,y-32,240,64,c)+label(x,y+8,t,23,white)
   return graph(path([[300,89],[300,130],[133,130],[133,181]],gray)+path([[300,130],[437,130],[437,181]],gray)+path([[437,244],[437,303],[300,303],[300,363]],gray)+path([[437,303],[525,303],[525,363]],gray)+
   stage(1,path([[300,89],[300,130],[437,130],[437,181]],teal,7))+stage(2,path([[437,244],[437,303],[300,303],[300,363]],teal,7))+
   node(300,57,'坪數 ≥ 30？')+node(133,214,'950 萬元',gray)+node(437,214,'屋齡 > 10 年？',teal)+label(203,114,'否',20)+label(364,114,'是',20)+label(362,289,'否',20)+label(484,289,'是',20)+label(521,397,'1,120 萬',22,gray)+label(300,397,'1,360 萬',23)+stage(3,rect(208,354,184,70,gold)+label(300,397,'1,360 萬',24)))
 },
 network:()=>{
   const ins=[128,226,324],hid=[86,179,272,365]
   return graph(join([126,302,503],(x,i)=>label(x,31,['輸入層','隱藏層','輸出層'][i],23))+
    stage(2,join(ins,y=>join(hid,t=>line(126,y,302,t,'#92b6ce',2))))+
    stage(3,join(hid,y=>line(302,y,503,226,teal,3)))+
    join(ins,(y,i)=>label(53,y+8,['坪數','屋齡','樓層'][i],21)+dot(126,y,26,blue))+
    join(hid,y=>dot(302,y,26,teal))+dot(503,226,35,gold,navy)+label(503,300,'預估房價',23)+stage(3,label(300,444,'連線上的權重會隨訓練調整',21,gray)))
 },
 split:()=>graph(rect(0,15,775,105,navy)+rect(781,15,164,105,teal)+rect(951,15,165,105,gold)+label(385,77,'訓練集　70 筆',27,white)+label(863,63,'驗證集',23,white)+label(863,95,'15 筆',21,white)+label(1033,63,'測試集',23)+label(1033,95,'15 筆',21),1116,140)
}
function descent(hist){
 const radius=Math.max(3.6,...hist.map(x=>Math.abs(x-3)*1.08))
 const {X,Y,base}=axes(3-radius,3+radius,0,radius*radius,[3-Math.floor(radius),3,3+Math.floor(radius)],[0,Math.round(radius*radius/2),Math.floor(radius*radius)],'參數 w','損失 L(w)')
 const pt=x=>[X(x),Y((x-3)**2)]
 return graph(base+path(seq(101,i=>pt(3+radius*(i/50-1))),teal,4)+path(hist.map(pt),rust,2,'6 4')+join(hist,x=>dot(...pt(x),4,rust))+dot(...pt(hist.at(-1)),10,gold,navy)+label(334,32,'最低點在 w = 3',20,gray),600,420)
}
// 用離散正交多項式做最小平方法擬合。每次將新的一次項投影到前面各基底的正交補空間。
const training=seq(9,i=>[i,6-0.26*(i-4)**2+[0.1,-0.55,0.64,-0.5,0.44,-0.3,0.58,-0.55,0.18][i]])
const testing=seq(8,i=>[i+0.5,6-0.26*(i-3.5)**2+[0.05,-0.13,0.13,0.1,-0.1,0.08,-0.16,0.07][i]])
function fitModel(n){
 const polys=[],inner=(a,b)=>mean(training.map(([x,y])=>a(x,y)*b(x,y)))
 for(let i=0;i<=n;i++){
   let f=x=>((x-4)/4)**i
   for(const q of polys){const coeff=inner(f,q),old=f;f=x=>old(x)-coeff*q(x)}
   const norm=Math.sqrt(inner(f,f)); polys.push(x=>f(x)/norm)
 }
 const c=polys.map(q=>inner(q,(_,y)=>y))
 const predict=x=>polys.reduce((s,q,i)=>s+c[i]*q(x),0)
 const err=data=>mean(data.map(([x,y])=>Math.abs(predict(x)-y))).toFixed(2)
 return {predict,train:err(training),test:err(testing)}
}
const models=[1,2,8].map(fitModel)
function fitting(i,reveal){
 const {X,Y,base}=axes(0,8,-6,9,[0,2,4,6,8],[-6,-3,0,3,6,9],'輸入 x','輸出 y')
 let curve=seq(201,k=>[X(k/25),Y(models[i].predict(k/25))])
 return graph(base+path(curve,teal,4)+join(training,([x,y])=>dot(X(x),Y(y),7,navy))+(reveal?join(testing,([x,y])=>rect(X(x)-6,Y(y)-6,12,12,gold,rust,1)):'')+dot(300,26,6,navy)+label(345,33,'訓練',19)+rect(406,20,12,12,gold,rust,1)+label(454,33,'測試',19),600,420)
}
const questions=[
 ['想估出一間 32 坪房子的成交金額，適合哪種任務？',['分類','迴歸','分群'],1,'成交金額是連續數值。若改問是否超過 1,500 萬元，就變成分類。'],
 ['會員沒有預設類別，商店想依消費習慣找出相似客群。',['分群','迴歸','強化學習'],0,'分群依特徵的相似程度把會員分組，無須先提供客群標籤。'],
 ['以垃圾郵件為正類。正常的入學通知被過濾掉，屬於哪一格？',['偽陰性 FN','真陽性 TP','偽陽性 FP'],2,'實際是正常信件，模型卻判成正類，這就是偽陽性。'],
 ['成交前要預估房價。哪一個欄位會造成資料洩漏？',['房屋樓層','本次每坪成交價','建築屋齡'],1,'本次每坪成交價來自交易結果，估價當下還無法取得。'],
 ['比較兩種決策樹深度、決定採用哪一種時，應使用哪份資料？',['訓練集','測試集','驗證集'],2,'驗證集用來選擇設定。測試集應保留到最後，獨立評估選定的模型。']
]
const staticText=lines=>graph(join(lines,(s,i)=>label(540,65+i*68,s,28,i?navy:teal)),1080,380)
if(typeof document==='undefined'){
 const fs=require('fs')
 const snapshots={line:housing('line',35,100),gradient:descent([0,1.8,2.52]),kmeans:scatter([[2,2],[3,8],[8,3]],groups.map((_,i)=>Math.floor(i/7))),fit:fitting(1,false),matrix:staticText(['實際類別　／　預測為垃圾　／　預測為正常','垃圾郵件　　　 TP 35　　　　 FN 5','正常郵件　　　 FP 10　　　　 TN 50','準確率 85%　精確率 77.8%　召回率 87.5%']),quiz:staticText([questions[0][0],...questions[0][1]])}
 for(const [id,draw] of Object.entries({...pictures,...snapshots}))fs.writeFileSync(__dirname+'/'+id+'.svg',typeof draw==='function'?draw():draw)
 console.log(models.map(m=>[m.train,m.test,Math.min(...seq(201,i=>m.predict(i/25))),Math.max(...seq(201,i=>m.predict(i/25)))]))
 return
}
const style=document.createElement('style')
style.textContent=`
section .widget {font:24px/1.38 "PingFang TC","Microsoft JhengHei",sans-serif;color:#113956;user-select:text;position:relative;z-index:2}
.widget * {box-sizing:border-box}
.widget .workspace {display:grid;grid-template-columns:600px 1fr;gap:42px;align-items:center;height:390px}
.widget .canvas svg {display:block;width:600px;height:390px}
.widget .controls {display:flex;flex-direction:column;gap:14px}
.widget .row {display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.widget button,.widget input {font:inherit;line-height:1.32;pointer-events:auto;touch-action:manipulation}
.widget button {border:2px solid #00797c;border-radius:7px;color:#00676a;background:white;font-weight:600;padding:9px 17px;cursor:pointer;font-size:22px}
.widget button:hover {background:#e0f3f1}
.widget button[aria-pressed=true],.widget button.primary {background:#006f73;color:white}
.widget button:disabled {cursor:default;opacity:.6}
.widget button:focus-visible,.widget input:focus-visible {outline:3px solid #d18224;outline-offset:3px}
.widget label {display:block;font-size:23px;font-weight:600}
.widget input[type=range] {display:block;margin:8px 0;width:100%;height:25px;accent-color:#00797c;cursor:pointer;touch-action:none}
.widget output {display:block;font-size:24px;line-height:1.6;font-variant-numeric:tabular-nums}
.widget .result {color:#006e70;font-size:30px;font-weight:700}
.widget .meta {font-size:21px;color:#506a7a}
.widget .confusion {display:grid;grid-template-columns:575px 1fr;gap:52px;align-items:center;height:385px}
.widget .cells {display:grid;grid-template-columns:1.05fr 1fr 1fr;gap:5px;text-align:center;align-items:stretch}
.widget .cells>div,.widget .cells label {padding:12px 6px;background:#e8f5f5;font-size:21px}
.widget .cells>div {display:flex;align-items:center;justify-content:center;background:#113956;color:white}
.widget .cells label.miss {background:#fff0de;color:#974414}
.widget input[type=number] {width:124px;font-size:25px;display:block;margin:4px auto 0!important;text-align:center;color:#113956;background:white;border:1px solid #87a8b4;border-radius:4px}
.widget .summary {display:flex;align-items:center;justify-content:space-between;margin:14px 0}
.widget .metric {font-size:22px;padding:10px 0;border-bottom:1px solid #c3d5dd}
.widget .metric b {float:right;color:#007277;font-size:26px}
.widget .metric small {display:block;font-size:20px;color:#456278;margin-top:6px}
.widget .quizbox {padding:14px 0}
.widget .question {font-size:29px;font-weight:600;margin:24px 0}
.widget .answers {display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
.widget .answers button {padding:19px 10px;font-size:24px}
.widget .answers button:disabled {opacity:1}
.widget .answers .right {background:#087478;color:white}
.widget .answers .wrong {background:#fff0de;color:#974414;border-color:#974414}
.widget .reason {font-size:23px;min-height:90px;padding:22px 0 8px}
.widget .quizbox .row {justify-content:space-between}
.bespoke-marp-parent .bespoke-marp-osc {pointer-events:auto}
@media print {section .stage {opacity:1!important}}
`
document.head.append(style)
const button=(id,t,cls='')=>'<button type="button" data-action="'+id+'" class="'+cls+'">'+t+'</button>'
const row=s=>'<div class="row">'+s+'</div>'
function mount(el,content){
 el.innerHTML='<div class="workspace"><div class="canvas"></div><div class="controls">'+content+'<output aria-live="polite"></output></div></div>'
 const $=q=>el.querySelector(q),act=id=>$('[data-action="'+id+'"]')
 return {$,act,draw:(g,out)=>{$('.canvas').innerHTML=g;$('output').innerHTML=out}}
}
function slider(id,t,min,max,step,v){
 return '<label>'+t+'　<span data-value="'+id+'">'+v+'</span><input aria-label="'+t+'" type="range" name="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></label>'
}
const widgets={
 line(el){
 const {$,act,draw}=mount(el,slider('w','斜率 w',20,50,1,35)+slider('b','截距 b（萬元）',-200,200,10,100)+row(button('example','每坪 40 萬','primary')+button('reset','重設')))
 const w=$('[name=w]'),b=$('[name=b]')
 function update(){
  const a=+w.value,d=+b.value
  $('[data-value=w]').textContent=a;$('[data-value=b]').textContent=d
  const e=mean(houses.map(([x,y])=>Math.abs(a*x+d-y)))
  draw(housing('line',a,d),'<div class="result">32 坪估價　'+(32*a+d).toLocaleString('en-US')+' 萬元</div>六筆 MAE　'+e.toFixed(1)+' 萬元')
 }
 el.oninput=update;act('example').onclick=()=>{w.value=40;b.value=0;update()};act('reset').onclick=()=>{w.value=35;b.value=100;update()};update()
 },
 gradient(el){
 const {$,act,draw}=mount(el,slider('rate','學習率',.05,1.1,.05,.3)+row(button('step','走一步')+button('run','連續執行','primary')+button('reset','重設'))+'<div class="meta">每次更新量 ＝ −學習率 × 2(w − 3)</div>')
 const rate=$('input');let hist=[0],timer
 function stop(){clearInterval(timer);timer=null;act('run').textContent='連續執行'}
 function update(){
 const x=hist.at(-1),loss=(x-3)**2,done=hist.length>=21||loss<1e-8
 if(done)stop()
 act('step').disabled=act('run').disabled=done
 $('[data-value=rate]').textContent=(+rate.value).toFixed(2)
 draw(descent(hist),'第 '+(hist.length-1)+' 步　w = '+x.toFixed(3)+'<div class="result">損失　'+loss.toFixed(4)+'</div><div class="meta">'+(loss<1e-8?'已接近最低點。':+rate.value>1?'步幅過大，損失會逐步增加。':+rate.value===1?'在兩側震盪，損失不變。':done?'已完成 20 步。':'換學習率時會重新出發。')+'</div>')
 }
 function step(){let x=hist.at(-1);hist.push(x-2*(+rate.value)*(x-3));update()}
 act('step').onclick=()=>{stop();step()}
 act('run').onclick=()=>{if(timer)return stop();act('run').textContent='暫停';timer=setInterval(step,450)}
 rate.oninput=act('reset').onclick=()=>{stop();hist=[0];update()};update()
 },
 kmeans(el){
 let k=3,centers,ids,prev,status,phase,round,timer,seed=0
 const {$,act,draw}=mount(el,row('群數 K　'+[2,3,4].map(k=>button('k'+k,k)).join(''))+row(button('step','分配','primary')+button('run','自動執行')+button('new','換起點'))+row(button('reset','重設')))
 function stop(){clearInterval(timer);timer=null;act('run').textContent='自動執行'}
 function update(){
  for(let i=2;i<=4;i++)act('k'+i).setAttribute('aria-pressed',k===i)
  act('step').textContent=phase===1?'更新中心':'分配'
  act('step').disabled=act('run').disabled=phase===2
  draw(scatter(centers,ids,false,prev),'<div class="result">第 '+round+' 輪</div>'+status+'<div class="meta">'+(ids.length?'各群筆數　'+centers.map((_,i)=>ids.filter(j=>i===j).length).join('、'):'21 筆顧客紀錄')+'</div>')
 }
 const distance=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2
 function init(){
  stop();ids=[];prev=[];phase=round=0
  centers=[[0,4,11,18],[7,14,1,9],[10,9,8,6],[4,15,13,5]][seed].slice(0,k).map(i=>groups[i])
  status='選定起點，等待第一次分配。';update()
 }
 function step(){
  if(!phase){
   round++;prev=[]
   const next=groups.map(g=>{const d=centers.map(c=>distance(g,c));return d.indexOf(Math.min(...d))})
   if(ids.length&&ids.every((x,i)=>x===next[i])){phase=2;stop();status='分組已穩定，中心不再移動。'}
   else{phase=1;status='每個點已分給最近的中心。'}
   ids=next
  }else if(phase===1){
   prev=centers
   centers=centers.map((c,i)=>{
     const a=groups.filter((_,j)=>ids[j]===i)
     if(!a.length){const d=groups.map(g=>Math.min(...centers.map(c=>distance(g,c))));return groups[d.indexOf(Math.max(...d))]}
     return [0,1].map(n=>mean(a.map(g=>g[n])))
   });phase=0;status='中心已移到各群的平均位置。'
  }
  update()
 }
 for(let i=2;i<=4;i++)act('k'+i).onclick=()=>{k=i;init()}
 act('new').onclick=()=>{seed=(seed+1)%4;init()};act('reset').onclick=()=>{seed=0;init()}
 act('step').onclick=()=>{stop();step()};act('run').onclick=()=>{if(timer)return stop();act('run').textContent='暫停';timer=setInterval(step,700)}
 init()
 },
 fit(el){
 const {$,act,draw}=mount(el,'<div>模型複雜度</div>'+row(['直線','二次','八次'].map((t,i)=>button(i,t)).join(''))+row(button('show','顯示測試點','primary')+button('reset','重設')))
 let i=0,reveal=false
 function update(){
 for(let j=0;j<3;j++)act(j).setAttribute('aria-pressed',j===i)
 act('show').textContent=reveal?'隱藏測試點':'顯示測試點'
 draw(fitting(i,reveal),'訓練 MAE　'+models[i].train+'<div class="result">測試 MAE　'+(reveal?models[i].test:'？')+'</div><div class="meta">'+(reveal?['直線漏掉了彎曲的趨勢。','二次曲線能跟上整體趨勢。','曲線通過訓練點，卻偏離部分新點。'][i]:'先預測哪一種模型在新資料上最好。')+'</div>')
 }
 for(let j=0;j<3;j++)act(j).onclick=()=>{i=j;update()}
 act('show').onclick=()=>{reveal=!reveal;update()};act('reset').onclick=()=>{i=0;reveal=false;update()};update()
 },
 matrix(el){
 const cell=(t,v,miss=false)=>'<label class="'+(miss?'miss':'')+'">'+t+'<input aria-label="'+t+'" type="number" min="0" max="9999" step="1" value="'+v+'"></label>'
 el.innerHTML='<div class="confusion"><div><div class="cells"><div>實際 ＼ 預測</div><div>垃圾</div><div>正常</div><div>垃圾</div>'+cell('真陽性 TP',35)+cell('偽陰性 FN',5,true)+'<div>正常</div>'+cell('偽陽性 FP',10,true)+cell('真陰性 TN',50)+'</div><div class="summary"><span></span>'+button('reset','重設')+'</div></div><div aria-live="polite" class="metrics"></div></div>'
 const cells=[...el.querySelectorAll('input')]
 function update(){
 let [tp,fn,fp,tn]=cells.map(e=>+e.value),total=tp+fn+fp+tn
 const m=(title,s,n,d)=>'<div class="metric">'+title+'<b>'+(d?(100*n/d).toFixed(1)+'%':'未定義')+'</b><small>'+s+'　'+n+' / '+d+'</small></div>'
 el.querySelector('span').textContent='共 '+total+' 封信'
 el.querySelector('.metrics').innerHTML=m('準確率 Accuracy','全部信件中判對的比例',tp+tn,total)+m('精確率 Precision','攔下的信中有多少是垃圾郵件',tp,tp+fp)+m('召回率 Recall','垃圾郵件中有多少被攔下',tp,tp+fn)
 }
 cells.forEach(c=>{c.oninput=()=>{if(c.value!=='')c.value=Math.max(0,Math.min(9999,Math.floor(+c.value)));update()};c.onblur=()=>{if(!c.value)c.value=0;update()}})
 el.querySelector('button').onclick=()=>{cells.forEach(c=>c.value=c.defaultValue);update()};update()
 },
 quiz(el){
 let i=0,score=0
 function ask(){
 const [q,options,correct,explain]=questions[i]
 el.innerHTML='<div class="quizbox"><div class="row"><strong>第 '+(i+1)+' 題，共 5 題</strong><span>答對 '+score+' 題</span></div><div class="question">'+q+'</div><div class="answers">'+options.map((x,j)=>button(j,x)).join('')+'</div><div class="reason" aria-live="polite">請選擇一個答案。</div><div class="row">'+button('reset','重新練習')+button('next',i===4?'再來一次':'下一題','primary')+'</div></div>'
 const next=el.querySelector('[data-action=next]'),answers=[...el.querySelectorAll('.answers button')]
 next.disabled=true
 answers.forEach((b,j)=>b.onclick=()=>{
  answers.forEach(x=>x.disabled=true);answers[correct].classList.add('right')
  if(j===correct)score++;else b.classList.add('wrong')
  el.querySelector('.reason').textContent=(j===correct?'答對了。':'正確答案是「'+options[correct]+'」。')+explain
  el.querySelector('span').textContent=(i===4?'完成練習，共':'目前')+'答對 '+score+' 題'
  next.disabled=false
 })
 const reset=()=>{i=0;score=0;ask()}
 el.querySelector('[data-action=reset]').onclick=reset;next.onclick=()=>{if(i===4)return reset();i++;ask()}
 }
 ask()
 }
}
function boot(){
 for(const el of document.querySelectorAll('.widget[data-lab]')){
  widgets[el.dataset.lab](el)
  for(const event of ['click','pointerdown','touchstart','touchmove','touchend','wheel','keydown','keyup'])el.addEventListener(event,e=>{
    if(event.startsWith('key')&&!['INPUT','BUTTON'].includes(e.target.tagName))return
    if(event.startsWith('key')&&e.target.tagName==='BUTTON'&&![' ','Enter'].includes(e.key))return
    if(event.startsWith('key')&&e.target.tagName==='INPUT'&&e.key==='Escape')e.target.blur()
    e.stopPropagation()
  })
 }
 for(const s of document.querySelectorAll('section')){
  const img=s.querySelector('p>img[src]'),key=img?.getAttribute('data-figure')||img?.getAttribute('src').split('/').pop().split('.')[0]
  if(pictures[key]&&key!=='split'){
   const alt=img.alt;img.outerHTML=pictures[key]()
   const svg=s.querySelector('p>svg');svg.setAttribute('role','img');svg.setAttribute('aria-label',alt)
  }
  const items=[...s.querySelectorAll('li[data-marpit-fragment]')]
  if(!items.length)continue
  const update=()=>{
    const n=items.filter(e=>e.dataset.bespokeMarpFragment!=='inactive').length
    s.dataset.step=n
    for(const node of s.querySelectorAll('[data-show]'))node.classList.toggle('muted',+node.dataset.show>n)
    if(s.classList.contains('dataset'))items.forEach((li,i)=>li.classList.toggle('current',i===n-1))
  }
  const observer=new MutationObserver(update)
  items.forEach(li=>observer.observe(li,{attributes:true,attributeFilter:['data-bespoke-marp-fragment']}));update()
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot()
})()
