// 單元 5：從機器學習到深度學習。一個神經元 → 疊成網路 → 用梯度下降訓練。
(()=>{
const NB=16,N=NB*4,G=28,SN=60,LS=30,EP=4000;let D={};
const sig=z=>1/(1+Math.exp(-z)),U=q=>[(q[0]-5)/2.5,(q[1]-5)/2.5];
function gen(r,n,E){const X=[],Y=[],bl=[[3,7,0],[7,3,0],[3,3,1],[7,7,1]];for(let i=0;i<n;i++){const b=bl[i%4];X.push([E.clamp(b[0]+r.g()*1.1,.3,9.7),E.clamp(b[1]+r.g()*1.1,.3,9.7)]);Y.push(b[2])}return{X,Y}}
function fwd(n,u){let z=n.b2;const h=[];for(let k=0;k<n.W1.length;k++){const a=Math.tanh(n.W1[k][0]*u[0]+n.W1[k][1]*u[1]+n.b1[k]);h.push(a);z+=n.W2[k]*a}return{h,p:sig(z)}}
const clone=n=>({W1:n.W1.map(w=>w.slice()),b1:n.b1.slice(),W2:n.W2.slice(),b2:n.b2});
const ce=(p,y)=>-Math.log(Math.max(1e-9,y?p:1-p));
function trainNet(n,Us,Y,lr){
  const at=new Set(),snaps=[],H=n.W1.length,m=Us.length;
  for(let j=0,last=-1;j<=SN;j++){last=Math.max(last+1,j<=20?j*3:Math.round(60*Math.pow(EP/60,(j-20)/(SN-20))));at.add(last)}
  for(let t=0;t<=EP;t++){
    const gW1=n.W1.map(()=>[0,0]),gb1=n.b1.map(()=>0),gW2=n.W2.map(()=>0);let gb2=0,loss=0;
    for(let i=0;i<m;i++){const f=fwd(n,Us[i]),d=f.p-Y[i];loss+=ce(f.p,Y[i]);gb2+=d;for(let k=0;k<H;k++){gW2[k]+=d*f.h[k];const dh=d*n.W2[k]*(1-f.h[k]*f.h[k]);gW1[k][0]+=dh*Us[i][0];gW1[k][1]+=dh*Us[i][1];gb1[k]+=dh}}
    if(at.has(t)){const s=clone(n);s.loss=loss/m;snaps.push(s)}
    for(let k=0;k<H;k++){n.W1[k][0]-=lr*gW1[k][0]/m;n.W1[k][1]-=lr*gW1[k][1]/m;n.b1[k]-=lr*gb1[k]/m;n.W2[k]-=lr*gW2[k]/m}n.b2-=lr*gb2/m;
  }
  return snaps;
}
function trainOne(Us,Y){let w=[.6,-.4],b=.3;const snaps=[],m=Us.length;
  for(let t=0;t<=LS*10;t++){let g0=0,g1=0,gb=0,loss=0;for(let i=0;i<m;i++){const p=sig(w[0]*Us[i][0]+w[1]*Us[i][1]+b),d=p-Y[i];loss+=ce(p,Y[i]);g0+=d*Us[i][0];g1+=d*Us[i][1];gb+=d}
    if(t%10===0)snaps.push({w:w.slice(),b,loss:loss/m});w=[w[0]-.5*g0/m,w[1]-.5*g1/m];b-=.5*gb/m}
  return snaps}
function mix(E,a,b,t){return{W1:a.W1.map((w,k)=>[E.lerp(w[0],b.W1[k][0],t),E.lerp(w[1],b.W1[k][1],t)]),b1:a.b1.map((v,k)=>E.lerp(v,b.b1[k],t)),W2:a.W2.map((v,k)=>E.lerp(v,b.W2[k],t)),b2:E.lerp(a.b2,b.b2,t),loss:E.lerp(a.loss,b.loss,t)}}
function netAt(E,s,p){if(s<3)return null;if(s>3)return D.snaps[SN];const q=p*SN,j=Math.min(SN-1,Math.floor(q));return mix(E,D.snaps[j],D.snaps[j+1],q-j)}
function oneAt(E,p){const q=E.clamp(p*1.25)*LS,j=Math.min(LS-1,Math.floor(q)),t=q-j,a=D.one[j],b=D.one[j+1];return{w:[E.lerp(a.w[0],b.w[0],t),E.lerp(a.w[1],b.w[1],t)],b:E.lerp(a.b,b.b,t),loss:E.lerp(a.loss,b.loss,t)}}
const acc=(f,S)=>S.X.filter((q,i)=>(f(U(q))>.5?1:0)===S.Y[i]).length/S.X.length;
// 標準化座標上的直線 w·u+b=0，換回原座標後裁到方框外的兩個端點
function seg(w,b){const a=w[0]/2.5,c=w[1]/2.5,k=-(b-2*(w[0]+w[1]));return Math.abs(c)>Math.abs(a)?[[-2,(k+2*a)/c],[12,(k-12*a)/c]]:[[(k+2*c)/a,-2],[(k-12*c)/a,12]]}
function diagram(g,w,h,H,net,hi,C){
  const xi=w*.14,xh=w*.5,xo=w*.86,top=26,bot=h-48,yIn=[top+(bot-top)*.3,top+(bot-top)*.7],yo=(top+bot)/2,yH=k=>H===1?yo:top+(bot-top)*k/(H-1),r=H>6?10:13;
  const edge=(x0,y0,x1,y1,v,on)=>{g.strokeStyle=v===null?C.resid:v>=0?C.point:C.line;g.lineWidth=v===null?1.2:.6+Math.min(3.6,Math.abs(v)*1.2);g.globalAlpha=on?1:.22;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();g.globalAlpha=1};
  const node=(x,y,t,ring)=>{g.fillStyle=C.panel;g.strokeStyle=ring?C.ink:C.muted;g.lineWidth=ring?2.5:1.4;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke();g.fillStyle=C.ink;g.font='12px "IBM Plex Mono", monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y+.5)};
  if(H===0){yIn.forEach(y=>edge(xi,y,xo,yo,null,true))}
  else for(let k=0;k<H;k++){const on=hi<0||hi===k;yIn.forEach((y,j)=>edge(xi,y,xh,yH(k),net?net.W1[k][j]:null,on));edge(xh,yH(k),xo,yo,net?net.W2[k]:null,on)}
  node(xi,yIn[0],'x₁');node(xi,yIn[1],'x₂');for(let k=0;k<H;k++)node(xh,yH(k),String(k+1),hi===k);node(xo,yo,'ŷ');
  g.font='13px "Noto Sans TC", sans-serif';g.fillStyle=C.muted;g.textAlign='center';g.textBaseline='alphabetic';g.fillText('輸入層',xi,h-22);if(H)g.fillText('隱藏層',xh,h-22);g.fillText('輸出層',xo,h-22);
  if(net){g.font='12px "Noto Sans TC", sans-serif';g.fillText('線越粗表示權重越大；青色為正、紅色為負',w/2,h-5)}
}
const curN=(p,H)=>Math.min(H-1,Math.floor(p*H));

ML.register({
id:'deep-learning',title:'從機器學習到深度學習：神經網路',
lede:'一個神經元就是線性迴歸加上一個開關。把很多神經元疊成好幾層，再用同樣的梯度下降去訓練，就是深度學習的基本樣子。',
chapters:['1 一個神經元','2 疊成網路','3 訓練','4 每個神經元學到什麼','5 從淺到深'],
tiles:['隱藏層神經元數','訓練進度','損失','測試正確率'],
legend:'<span><i class="sw dot" style="background:var(--point)"></i>A 類</span><span><i class="sw" style="background:var(--gd)"></i>B 類</span><span>底色：模型目前的判斷，越深越有把握</span><span><i class="sw ln" style="background:var(--ink)"></i>單一神經元畫的線</span>',
auxLegend:'',
params:[{id:'h',label:'隱藏層神經元數',def:4,jump:2,options:[[2,'2 個'],[4,'4 個'],[8,'8 個']]}],
build(E){
  const H=E.param('h'),tr=gen(E.rng(E.seed*9+41),N,E),te=gen(E.rng(E.seed*9+977),200,E),Us=tr.X.map(U);
  const r=E.rng(E.seed*13+H*7+5),net={W1:[],b1:[],W2:[],b2:0};for(let k=0;k<H;k++){net.W1.push([r.g()*.9,r.g()*.9]);net.b1.push(r.g()*.3);net.W2.push(r.g()*.6)}
  const snaps=trainNet(net,Us,tr.Y,.5),one=trainOne(Us,tr.Y),fin=snaps[SN],o=one[LS];
  D={H,tr,te,snaps,one,nAcc:acc(u=>fwd(fin,u).p,te),nTrain:acc(u=>fwd(fin,u).p,tr),oAcc:acc(u=>sig(o.w[0]*u[0]+o.w[1]*u[1]+o.b),te),params:4*H+1};
  return[{ch:0,dur:5500},{ch:0,dur:9000},{ch:1,dur:8000},{ch:2,dur:15000},{ch:3,dur:Math.max(7000,H*2400)},{ch:4,dur:7000}];
},
aux:s=>s>=1,
draw(s,p,E){
  const{C,fmt,clamp}=E,{H,tr}=D,net=netAt(E,s,p),one=s===1?oneAt(E,p):null,k=s===4?curN(p,H):-1;
  const{g,w,h}=E.P,F=E.axes(g,w,h,[0,10],[0,10],2,2,'特徵 x₁','特徵 x₂',C),{px,py}=F;
  const f=net?u=>fwd(net,u).p:one?u=>sig(one.w[0]*u[0]+one.w[1]*u[1]+one.b):null;
  F.clip();
  if(f){const cw=(px(10)-px(0))/G,chh=(py(0)-py(10))/G;for(let j=0;j<G;j++)for(let i=0;i<G;i++){const pr=f(U([(i+.5)*10/G,(j+.5)*10/G])),st=Math.abs(pr-.5)*2;g.fillStyle=C.ab[pr>.5?1:0];g.globalAlpha=.05+st*.33;g.fillRect(px(0)+i*cw,py(10)+(G-1-j)*chh,cw+.6,chh+.6)}g.globalAlpha=1}
  const ln=(wv,b,strong)=>{const e=seg(wv,b);g.strokeStyle=C.ink;g.lineWidth=strong?2.6:1.3;g.globalAlpha=strong?1:.4;g.beginPath();g.moveTo(px(e[0][0]),py(e[0][1]));g.lineTo(px(e[1][0]),py(e[1][1]));g.stroke();g.globalAlpha=1};
  if(one)ln(one.w,one.b,true);
  if(s===4)for(let i=0;i<=k;i++)ln(net.W1[i],net.b1[i],i===k);
  const cnt=s===0?Math.ceil(p*1.15*N-1e-9):N;
  tr.X.forEach((q,i)=>{if(i<cnt)E.mark(g,tr.Y[i],px(q[0]),py(q[1]),5,C.ab[tr.Y[i]],C)});
  g.restore();
  if(E.A){const{g,w,h:ah}=E.A;
    if(s===1)diagram(g,w,ah,0,null,-1,C);
    else if(s===2)diagram(g,w,ah,H,null,-1,C);
    else if(s===4)diagram(g,w,ah,H,net,k,C);
    else{const top=Math.max(.8,Math.ceil(D.snaps[0].loss*5)/5),F2=E.axes(g,w,ah,[0,SN],[0,top],10,.2,'訓練進度（越右邊訓練越久）','損失',C,{noXLabels:true}),X=F2.px,Y=F2.py,upto=s===3?p*SN:SN;
      F2.clip();g.strokeStyle=C.line;g.lineWidth=2.5;g.lineJoin='round';g.beginPath();for(let j=0;j<=Math.floor(upto);j++){const v=D.snaps[j].loss;j?g.lineTo(X(j),Y(v)):g.moveTo(X(j),Y(v))}g.lineTo(X(upto),Y(net.loss));g.stroke();
      E.mark(g,0,X(upto),Y(net.loss),6,C.line,C);g.restore()}}
  const tacc=f?fmt(acc(f,D.te)*100,1)+'%':'—';
  return{tiles:[s<=1?'0':String(H),s===1?Math.round(clamp(p*1.25)*100)+'%':s===3?Math.round(p*100)+'%':s>3?'100%':'—',net?fmt(net.loss,3):one?fmt(one.loss,3):'—',tacc],
    key:[s===4?k:'',s===0?0:1].join('|'),
    aria:'散佈圖，A 類與 B 類各 '+N/2+' 個模擬資料點，交錯分布在四個角落'+(s>=3?'，底色為神經網路的判斷，最後測試正確率 '+fmt(D.nAcc*100,1)+'%':''),
    auxAria:s===3||s===5?'訓練損失折線圖，從 '+fmt(D.snaps[0].loss,3)+' 降到 '+fmt(D.snaps[SN].loss,3):'神經網路結構圖：2 個輸入、'+(s===1?'沒有隱藏層':H+' 個隱藏層神經元')+'、1 個輸出'};
},
caption(s,p,E){
  const{fmt}=E,{H}=D,na=D.nAcc*100,oa=D.oAcc*100;
  switch(s){
  case 0:return['第 1 章　一條線分不開的資料','<p>這份資料和隨機森林單元預設的一樣：A 類在左上和右下，B 類在左下和右上。先看看最簡單的模型，也就是一個神經元，能做到什麼程度。</p>'];
  case 1:return['第 1 章　一個神經元 = 線性迴歸 + 開關','<p>一個神經元做的事和線性迴歸幾乎一樣：把每個輸入乘上一個權重、加起來、再加上偏差（就是 a·x + b 的多輸入版）。最後通過一個開關函數，把結果壓到 0 和 1 之間，當成「是 B 類的機率」。它的分界仍然是一條直線，所以在這份資料上測試正確率只有 <span class="hl num">'+fmt(oa,1)+'%</span>，和亂猜差不多。</p><div class="formula">輸出 = 開關( w₁·x₁ + w₂·x₂ + b )</div>'];
  case 2:return['第 2 章　把神經元疊起來','<p>一條線不夠，就多用幾個神經元，各畫各的線，再用另一個神經元把它們的結果組合起來。中間這一排叫做隱藏層，整個結構叫做神經網路。隱藏層有很多層的時候，就叫做深度學習。這個網路有 '+H+' 個隱藏神經元，共 <span class="hl">'+D.params+'</span> 個可以調整的數字（權重和偏差）。</p>'];
  case 3:return['第 3 章　訓練：還是梯度下降','<p>方法和線性迴歸找 b 時一樣：先算損失，看目前猜得多不準；再看每個權重往哪邊調能讓損失變小，各調一小步；重複幾千次。差別只是要調的數字從 1 個變成 '+D.params+' 個。一次算出所有權重該往哪邊調的方法，叫做反向傳播。底色是網路目前的判斷，一開始是亂猜，慢慢彎成符合資料的形狀。</p><div class="formula">每個權重：<span class="hg">w ← w − η × 梯度</span>　　（共 '+EP+' 回合）</div>'];
  case 4:{const k=curN(p,H),n=D.snaps[SN];return['第 4 章　每個隱藏神經元學到什麼','<p>拆開來看，每個隱藏神經元各自還是只畫了一條直線。輸出層把「這個點在每條線的哪一側」組合起來，就拼出一條線做不到的邊界。沒有人告訴它該畫哪幾條線，這些都是訓練自己找出來的。</p><div class="formula">第 '+(k+1)+' 個神經元：'+fmt(n.W1[k][0])+'·x₁ '+(n.W1[k][1]<0?'− ':'+ ')+fmt(Math.abs(n.W1[k][1]))+'·x₂ '+(n.b1[k]<0?'− ':'+ ')+fmt(Math.abs(n.b1[k]))+'　（座標已標準化）</div>']}
  default:{const t=na>=80?'多了一層隱藏層，就能處理一條直線分不開的資料。':'這次沒有學得很好。可能是神經元太少，或一開始隨機設定的權重運氣不好，卡在不理想的位置。試著增加神經元數量，或重新產生資料。';
    return['第 5 章　從淺到深','<p>'+H+' 個隱藏神經元的網路，測試正確率是 <span class="hl num">'+fmt(na,1)+'%</span>；單一神經元是 <span class="num">'+fmt(oa,1)+'%</span>。'+t+'這個網路只有一層隱藏層，算是很「淺」。層數越多，後面的層可以拿前面層的結果繼續組合，表達越複雜的規律，這就是深度學習的「深」。</p>']}
  }
},
side(s,p,E){E.side.hidden=true},
article:`
<h2>從機器學習到深度學習</h2>
<div class="plain"><p><b class="t">白話說</b>　前面四個單元有一個共同點：要用哪些特徵，是人先決定好的（坪數、消費金額、感測器讀數），模型只負責從特徵學出規則。深度學習更進一步：連「該看哪些特徵」都讓模型自己從原始資料裡學出來。</p><p>例如辨識貓的照片。傳統做法要先由人設計「耳朵是不是尖的」「有沒有鬍鬚」這類特徵；深度學習直接把像素丟進去，前幾層自己學會看邊緣和紋理，中間幾層組合出眼睛和耳朵，最後幾層判斷是不是貓。</p></div>
<p>三個名詞的關係是一層包一層：人工智慧是最大的範圍，機器學習是其中「從資料學規則」的做法，深度學習是機器學習裡使用多層神經網路的那一支。</p>

<h2>神經元：線性迴歸加上一個開關</h2>
<div class="eq">輸出 = 啟動函數( w₁·x₁ + w₂·x₂ + … + b )</div>
<ul>
  <li><b>權重 w</b>：每個輸入有多重要，相當於線性迴歸的斜率 a。</li>
  <li><b>偏差 b</b>：相當於線性迴歸的截距 b。</li>
  <li><b>啟動函數</b>：加總之後再通過的「開關」，把結果做一次彎折。常見的有 Sigmoid（壓到 0 和 1 之間）、tanh（壓到 −1 和 1 之間）、ReLU（負的變 0，正的不變）。</li>
</ul>
<p>啟動函數很關鍵。如果沒有它，每個神經元都只是直線運算，疊再多層合起來還是一條直線，等於沒疊。有了彎折，多層組合起來才能表達彎曲的規律。</p>

<h2>神經網路：把神經元排成一層一層</h2>
<div class="cards">
  <div class="card"><h3>輸入層</h3><p>放原始資料。每個特徵一個位置，圖片的話就是每個像素一個位置。</p></div>
  <div class="card"><h3>隱藏層</h3><p>中間的運算層。每個神經元接收上一層所有的輸出，算出自己的結果，再傳給下一層。層數和每層的神經元數量由人決定。</p></div>
  <div class="card"><h3>輸出層</h3><p>給出最後的答案。猜數字時輸出一個數值；分類時輸出每個類別的機率。</p></div>
  <div class="card"><h3>深度</h3><p>隱藏層的層數。一兩層算淺的網路；幾十層到上百層就是一般說的深度學習。層數越多能表達越複雜的規律，但也越難訓練、需要越多資料。</p></div>
</div>

<h2>訓練方法：和線性迴歸是同一套</h2>
<ol>
  <li><b>算損失</b>：把資料丟進網路得到預測，和正確答案比較。猜數字時常用 MSE，就是線性迴歸單元的那個 MSE；分類時常用交叉熵，它會重罰「很有把握卻猜錯」的情況。</li>
  <li><b>算梯度</b>：對每一個權重，算出它往哪邊調能讓損失下降。網路有很多層，要從輸出層一路往回推算，這個計算方法叫做反向傳播。</li>
  <li><b>更新</b>：每個權重都往下坡方向跨一小步，步伐大小由學習率決定。和線性迴歸單元第 4 章完全一樣，只是同時更新很多個數字。</li>
  <li><b>重複</b>：把全部訓練資料看過一輪叫做一個 epoch。資料太多時不會一次全算，而是每次取一小批（batch）來算梯度並更新。</li>
</ol>
<p>線性迴歸的損失是一個平滑的碗，只有一個碗底。神經網路的損失地形複雜得多，有很多坑和平台，所以起點和學習率的影響更大，同一個網路訓練兩次可能得到不同的結果。</p>

<h2>傳統機器學習和深度學習怎麼選</h2>
<div class="cmp"><table>
  <thead><tr><th></th><th>傳統機器學習</th><th>深度學習</th></tr></thead>
  <tbody>
    <tr><td>代表方法</td><td>線性迴歸、K-means、SVM、隨機森林</td><td>多層神經網路（CNN、Transformer 等）</td></tr>
    <tr><td>特徵由誰決定</td><td>人先設計好特徵，模型學規則。</td><td>模型從原始資料自己學出特徵。</td></tr>
    <tr><td>需要的資料量</td><td>幾百到幾萬筆就能有不錯的效果。</td><td>通常要幾萬到幾百萬筆以上，資料少時容易過度擬合。</td></tr>
    <tr><td>運算資源</td><td>一般電腦就能訓練，幾秒到幾分鐘。</td><td>通常需要 GPU，訓練可能要幾小時到幾週。</td></tr>
    <tr><td>能不能解釋</td><td>相對容易。斜率、決策樹、特徵重要性都看得懂。</td><td>比較像黑箱，幾百萬個權重很難說明為什麼這樣判斷。</td></tr>
    <tr><td>擅長的資料</td><td>表格型資料：一列一筆、一欄一個特徵。</td><td>圖片、聲音、文字這類沒有現成特徵的原始資料。</td></tr>
  </tbody>
</table></div>
<p>簡單的判斷方式：資料是整理好的表格、筆數不多，先試隨機森林這類傳統方法，通常又快又準。資料是圖片、語音或文字，而且量很大，才考慮深度學習。深度學習不是比較新所以比較好，而是適合的問題不同。</p>

<h2>常見的網路類型與應用</h2>
<div class="cards">
  <div class="card"><h3>卷積神經網路 CNN</h3><small>擅長：圖片</small><p>用一個小視窗在圖片上滑動，找出邊緣、紋理等局部圖案，再一層一層組合成更大的形狀。用於影像辨識、瑕疵檢測、醫學影像判讀。</p></div>
  <div class="card"><h3>Transformer</h3><small>擅長：文字和其他序列資料</small><p>讓句子裡每個詞都能參考其他所有的詞，藉此理解上下文。翻譯、摘要，以及聊天機器人背後的大型語言模型，都建立在這個架構上。</p></div>
  <div class="card"><h3>語音辨識</h3><small>輸入：聲音波形　輸出：文字</small><p>手機的語音輸入和會議自動字幕。網路直接從聲音訊號學出語音和文字的對應。</p></div>
  <div class="card"><h3>推薦系統</h3><small>輸入：使用紀錄　輸出：可能喜歡的項目</small><p>影音平台和購物網站用它從大量的瀏覽和購買紀錄中，學出每個人的偏好。</p></div>
</div>
<h3>使用時要注意</h3>
<ul>
  <li>資料不夠多時，深度學習容易把訓練資料背下來，在新資料上表現變差。</li>
  <li>模型會學到資料裡的偏差。如果訓練資料本身不平衡或有偏見，模型也會照著學。</li>
  <li>很難解釋為什麼做出某個判斷。在醫療、金融這類需要說明理由的場合，要特別謹慎。</li>
  <li>訓練和使用都需要較多的運算資源和電力。</li>
</ul>
<h2>前面四個單元怎麼接上深度學習</h2>
<p>深度學習不是另一套全新的東西。它用到的零件，前面的單元幾乎都已經出現過，只是組合的規模變大了。下面逐一對照。</p>
<div class="cmp"><table>
  <thead><tr><th>概念</th><th>在前面的單元</th><th>在深度學習裡</th></tr></thead>
  <tbody>
    <tr><td>基本運算</td><td>線性迴歸的 a·x + b</td><td>每個神經元的第一步：w·x + b</td></tr>
    <tr><td>打分數的方法</td><td>SSE、MSE、hinge 損失</td><td>MSE（猜數字）、交叉熵（分類）</td></tr>
    <tr><td>怎麼找最佳值</td><td>梯度下降，調 1 到 3 個數字</td><td>梯度下降，調幾百萬個數字</td></tr>
    <tr><td>分界</td><td>SVM 的一條直線</td><td>很多條直線組合成的彎曲邊界</td></tr>
    <tr><td>組合簡單的東西</td><td>隨機森林：很多棵樹投票</td><td>很多個神經元一層一層串接</td></tr>
    <tr><td>沒有標籤的資料</td><td>K-means 依距離分群</td><td>先讓網路學出資料的特徵，再分群或比較相似度</td></tr>
  </tbody>
</table></div>
<h3>逐項說明</h3>
<ul>
  <li><b>線性迴歸的 a·x + b，就是一個神經元在啟動函數之前做的事。</b>一個神經元分兩步算。第一步把每個輸入乘上權重、加起來、再加偏差，也就是 w₁·x₁ + w₂·x₂ + b。只有一個輸入時，這就是 a·x + b：權重 w 相當於斜率 a，偏差相當於截距 b。第二步把結果丟進啟動函數做一次彎折。如果把第二步拿掉，一個神經元就等於一個線性迴歸。所以可以把神經網路想成：很多個線性迴歸，每個後面接一個開關，再一層一層串起來。</li>
  <li><b>MSE 和梯度下降直接沿用，只是要調整的數字變多。</b>線性迴歸單元第 4 章做的事是：算 MSE，看 b 往哪邊調 MSE 會變小，跨一步，再重複。神經網路的訓練流程完全一樣，更新規則仍然是「新的值 = 舊的值 − 學習率 × 梯度」，每個權重各算各的。差別在數量：線性迴歸調的是 1 個 b；動畫裡 4 個隱藏神經元的網路要同時調 17 個數字；實際的深度學習模型是幾百萬到幾十億個。另一個差別是地形：線性迴歸的損失是一個只有一個碗底的碗，一定走得到；神經網路的損失地形有很多坑和平台，所以學習率和起點的影響更大。線性迴歸單元裡「學習率太大會發散」的現象，在深度學習裡同樣會發生。</li>
  <li><b>SVM 的「找一條分界線」，就是單一神經元在做的事；神經網路是把很多條線組合起來。</b>SVM 用 w·x + b = 0 這條線把平面切成兩邊。單一神經元在啟動函數之前算的也是 w·x + b，所以它的分界同樣是一條直線。兩者的差別在挑線的標準：SVM 挑路最寬的那一條，神經元挑損失最低的那一條。遇到一條線分不開的資料（像四個角落交錯的那一份），SVM 的做法是用核函數把資料轉換到另一個空間；神經網路的做法是讓每個隱藏神經元各畫一條線，輸出層再依「這個點在每條線的哪一側」綜合判斷，拼出彎曲或塊狀的邊界。動畫第 4 章逐一畫出的那幾條線就是這個意思。</li>
  <li><b>隨機森林和神經網路都是「把很多簡單的東西組合起來」，但組合的方式不同。</b>隨機森林是並排：每棵樹各自獨立學，最後投票，樹和樹之間不互相影響。神經網路是串接：後一層拿前一層的輸出當輸入，而且所有層一起訓練，前面的層會為了配合後面的層而調整。這種一層接一層的結構，讓網路能從簡單的圖案逐步組合出複雜的特徵。在教材裡，這兩個單元的動畫用的是同一份資料，可以直接比較兩者畫出來的邊界：森林是方塊拼成的，神經網路是斜線拼成的。</li>
  <li><b>K-means 的「用距離代表像不像」，在深度學習裡也用得到。</b>圖片或句子沒辦法直接算距離，但神經網路可以把它們轉成一串數字（稱為向量或嵌入），意思相近的內容會落在相近的位置。轉換之後就能用 K-means 這類方法分群，或找出最相似的項目。以文字找圖片、推薦相似商品，背後常是這個做法。</li>
  <li><b>過度擬合、訓練資料和測試資料分開，在深度學習裡更重要。</b>可以調整的數字越多，模型越有能力把訓練資料整份背下來。決策樹切得太細會過度擬合，有幾百萬個權重的網路更容易。所以深度學習一定會留一份沒看過的資料來考試，訓練過程中也會持續監看：如果訓練資料的損失繼續下降，但測試資料的損失開始上升，就表示模型開始背答案了，這時就該停止訓練。</li>
</ul>`
});
})();
