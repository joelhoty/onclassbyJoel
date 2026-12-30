// 單元 3：SVM。在兩類之間找間隔最寬的分界線，用 hinge 損失加梯度下降訓練。
(()=>{
const NC=12,SN=60,TEST=[[4.0,7.2],[7.6,4.4],[5.5,5.3]];let D={};
const f=(m,q)=>m.W[0]*q[0]+m.W[1]*q[1]+m.B;
// 在標準化座標 u=(x−5)/2 上訓練，回傳 SN+1 個快照（已換回原座標）
function train(pts,ys,C){
  const U=pts.map(q=>[(q[0]-5)/2,(q[1]-5)/2]),n=pts.length,T=40000,eta0=Math.min(.2,1/(C*n)),snaps=[],at=new Set();
  for(let j=0,last=-1;j<=SN;j++){last=Math.max(last+1,j<=24?j:Math.round(24*Math.pow(T/24,(j-24)/(SN-24))));at.add(last)}
  let w=[.9,-.5],b=.6;
  for(let t=0;t<=T;t++){
    let g0=w[0],g1=w[1],gb=0,hinge=0;
    for(let i=0;i<n;i++){const m=ys[i]*(w[0]*U[i][0]+w[1]*U[i][1]+b);if(m<1){hinge+=1-m;g0-=C*ys[i]*U[i][0];g1-=C*ys[i]*U[i][1];gb-=C*ys[i]}}
    if(at.has(t))snaps.push({W:[w[0]/2,w[1]/2],B:b-(w[0]+w[1])*2.5,loss:.5*(w[0]*w[0]+w[1]*w[1])+C*hinge});
    const lr=eta0/(1+t/4000);w=[w[0]-lr*g0,w[1]-lr*g1];b-=lr*gb;
  }
  return snaps;
}
const width=m=>2/Math.hypot(m.W[0],m.W[1]);
// 把 W·x+B=level 這條線裁到 0..10 的方框，回傳兩個端點
function seg(m,level){const[a,b]=m.W,c=level-m.B;return Math.abs(b)>Math.abs(a)?[[-2,(c+2*a)/b],[12,(c-12*a)/b]]:[[(c+2*b)/a,-2],[(c-12*b)/a,12]]}
function model(s,p,E){
  if(s<2)return null;
  if(s===2)return D.cand[Math.min(2,Math.floor(p*3))];
  if(s===3){const q=p*SN,j=Math.min(SN-1,Math.floor(q)),t=q-j,a=D.snaps[j],b=D.snaps[j+1];return{W:[E.lerp(a.W[0],b.W[0],t),E.lerp(a.W[1],b.W[1],t)],B:E.lerp(a.B,b.B,t),loss:E.lerp(a.loss,b.loss,t)}}
  return D.fin;
}

ML.register({
id:'svm',title:'SVM：在兩類之間開一條最寬的路',
lede:'能把兩類分開的線有很多條。SVM 挑的是離兩邊的點都最遠的那一條，路中線就是分界線。',
chapters:['1 模擬資料','2 哪一條線最好','3 訓練：把路修寬','4 支持向量','5 預測新資料'],
tiles:['路寬（間隔）','支持向量數','站錯邊的點數','損失（起點為 100）'],
legend:'<span><i class="sw dot" style="background:var(--point)"></i>A 類</span><span><i class="sw" style="background:var(--gd)"></i>B 類</span><span><i class="sw ln" style="background:var(--line)"></i>分界線（虛線是路的兩側）</span>',
auxLegend:'<span><i class="sw ln" style="background:var(--line)"></i>訓練過程中的損失</span>',
params:[{id:'c',label:'嚴格程度 C',def:1,jump:3,options:[[0.1,'0.1（寬鬆）'],[1,'1（適中）'],[100,'100（嚴格）']]}],
build(E){
  const r=E.rng(E.seed*5+23),C=E.param('c'),pts=[],ys=[];
  for(let i=0;i<NC*2;i++){const a=i%2===0,c=a?[6.9,6.7]:[3.1,3.3];pts.push([E.clamp(c[0]+r.g()*.95,.4,9.6),E.clamp(c[1]+r.g()*.95,.4,9.6)]);ys.push(a?1:-1)}
  const snaps=train(pts,ys,C),fin=snaps[SN];
  const mean=k=>{const q=pts.filter((_,i)=>ys[i]===k);return[q.reduce((s,v)=>s+v[0],0)/q.length,q.reduce((s,v)=>s+v[1],0)/q.length]},mA=mean(1),mB=mean(-1),ctr=[(mA[0]+mB[0])/2,(mA[1]+mB[1])/2];
  const th=Math.atan2(fin.W[1],fin.W[0]);
  const cand=[[-30,.25],[26,-.2],[0,0]].map(([deg,sh])=>{const a=th+deg*Math.PI/180,n=[Math.cos(a),Math.sin(a)],off=n[0]*ctr[0]+n[1]*ctr[1]+sh;
    const ds=pts.map((q,i)=>ys[i]*(n[0]*q[0]+n[1]*q[1]-off)),dm=Math.max(.06,Math.min(...ds.map(Math.abs)));
    return{W:[n[0]/dm,n[1]/dm],B:-off/dm,wrong:ds.filter(v=>v<0).length}});
  const sv=pts.map((q,i)=>ys[i]*f(fin,q)<=1.05),wrong=pts.filter((q,i)=>ys[i]*f(fin,q)<0).length;
  D={pts,ys,C,snaps,fin,cand,sv,wrong};
  return[{ch:0,dur:5000},{ch:1,dur:7500},{ch:1,dur:10500},{ch:2,dur:14000},{ch:3,dur:7000},{ch:4,dur:8000}];
},
aux:s=>s===3||s===4,
draw(s,p,E){
  const{C,fmt,clamp}=E,{pts,ys}=D,m=model(s,p,E);
  const{g,w,h}=E.P,F=E.axes(g,w,h,[0,10],[0,10],2,2,'特徵 x₁','特徵 x₂',C),{px,py}=F;
  const ln=(mm,lv)=>{const e=seg(mm,lv);g.beginPath();g.moveTo(px(e[0][0]),py(e[0][1]));g.lineTo(px(e[1][0]),py(e[1][1]));g.stroke()};
  F.clip();
  if(s===1){const k=Math.min(3,Math.floor(p*3.4)+1);D.cand.slice(0,k).forEach((c,i)=>{g.strokeStyle=C.line;g.globalAlpha=i===k-1?1:.5;g.lineWidth=2.5;ln(c,0)});g.globalAlpha=1}
  if(m){
    const a=seg(m,1),b=seg(m,-1);g.fillStyle=C.line;g.globalAlpha=.09;g.beginPath();g.moveTo(px(a[0][0]),py(a[0][1]));g.lineTo(px(a[1][0]),py(a[1][1]));g.lineTo(px(b[1][0]),py(b[1][1]));g.lineTo(px(b[0][0]),py(b[0][1]));g.closePath();g.fill();g.globalAlpha=1;
    g.strokeStyle=C.line;g.lineWidth=1.3;g.setLineDash([6,5]);ln(m,1);ln(m,-1);g.setLineDash([]);g.lineWidth=2.8;ln(m,0);
  }
  const cnt=s===0?Math.ceil(p*1.15*pts.length-1e-9):pts.length;
  pts.forEach((q,i)=>{if(i>=cnt)return;const isSv=s>=4&&D.sv[i];g.globalAlpha=s===4&&!isSv?.28:1;E.mark(g,ys[i]>0?0:1,px(q[0]),py(q[1]),5.5,ys[i]>0?C.point:C.gd,C);g.globalAlpha=1;
    if(isSv){g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.arc(px(q[0]),py(q[1]),10.5,0,7);g.stroke()}});
  if(s===5)TEST.forEach((q,i)=>{const on=p*3.6>i+.9,v=f(D.fin,q);E.mark(g,2,px(q[0]),py(q[1]),8,on?(v>=0?C.point:C.gd):C.panel,C,C.ink);
    g.fillStyle=on?C.panel:C.ink;g.font='500 12px "IBM Plex Mono", monospace';g.textAlign='center';g.textBaseline='middle';g.fillText(on?String(i+1):'?',px(q[0]),py(q[1])+.5)});
  g.restore();
  if(E.A){const{g,w,h:ah}=E.A,L0=D.snaps[0].loss,F2=E.axes(g,w,ah,[0,SN],[0,100],10,25,'訓練進度（越右邊訓練越久）','損失',C,{noXLabels:true}),X=F2.px,Y=F2.py;
    const upto=s===3?p*SN:SN;F2.clip();g.strokeStyle=C.line;g.lineWidth=2.5;g.lineJoin='round';g.beginPath();
    for(let j=0;j<=Math.floor(upto);j++){const v=D.snaps[j].loss/L0*100;j?g.lineTo(X(j),Y(v)):g.moveTo(X(j),Y(v))}
    if(m&&s===3)g.lineTo(X(upto),Y(m.loss/L0*100));g.stroke();
    const cv=(s===3?m.loss:D.fin.loss)/L0*100;E.mark(g,0,X(upto),Y(cv),6,C.line,C);g.restore()}
  let nsv='—',nw='—';if(m&&s>=2){nsv=String(pts.filter((q,i)=>ys[i]*f(m,q)<=1.05).length);nw=String(pts.filter((q,i)=>ys[i]*f(m,q)<0).length)}
  return{tiles:[m?fmt(width(m)):'—',s>=3?nsv:'—',nw,s>=3?fmt(m.loss/D.snaps[0].loss*100,1):'—'],
    key:[s===1?Math.min(3,Math.floor(p*3.4)+1):'',s===2?Math.min(2,Math.floor(p*3)):'',s===5?Math.min(3,Math.floor(p*3.6-.9+1)):'',s===0?0:1].join('|'),
    aria:'散佈圖，A 類與 B 類各 '+NC+' 個模擬資料點'+(s>=3?'，分界線的路寬 '+fmt(width(D.fin))+'，支持向量 '+D.sv.filter(Boolean).length+' 個':''),
    auxAria:'訓練損失折線圖，以起點為 100，最後降到 '+fmt(D.fin.loss/D.snaps[0].loss*100,1)};
},
caption(s,p,E){
  const{fmt}=E,F=D.fin,nsv=D.sv.filter(Boolean).length;
  switch(s){
  case 0:return['第 1 章　模擬資料','<p>圖上有兩種點：圓形是 A 類，方形是 B 類。每個點用兩個數字描述（x₁ 和 x₂）。目標是畫一條線把兩類分開，之後看到新的點，只要看它落在線的哪一邊，就知道它是哪一類。</p>'];
  case 1:return['第 2 章　能分開的線不只一條','<p>這三條線都大致把兩類分開了，那該選哪一條？如果線緊貼著某一類的點，新來的點只要稍微偏一點就會被分錯。SVM 的想法是：選離兩邊的點都最遠的那一條，最保險。</p>'];
  case 2:{const i=Math.min(2,Math.floor(p*3)),c=D.cand[i];return['第 2 章　把線想成一條馬路','<p>把線往兩邊加寬，直到碰到最近的點為止。這條路的寬度叫做間隔（margin）。路越寬，表示線離兩類都越遠，越不容易分錯。</p><div class="formula">第 '+(i+1)+' 條線：路寬 = <span class="hl">'+fmt(width(c))+'</span>'+(c.wrong?'，有 '+c.wrong+' 個點站錯邊':'')+'</div>']}
  case 3:return['第 3 章　訓練：把路越修越寬','<p>電腦從一條隨便的線開始，用梯度下降一點一點調整線的方向和位置。每次調整都在平衡兩件事：路要盡量寬，同時不要有點站錯邊或闖到路上。右圖的損失就是這兩件事合起來的扣分，C 決定第二件事有多重要。</p><div class="formula">損失 = ½‖w‖² + C × Σ max(0, 1 − y·(w·x + b))　　目前 C = '+D.C+'</div>'];
  case 4:return['第 4 章　支持向量','<p>被圈起來的 '+nsv+' 個點叫做支持向量：它們剛好壓在路邊，或闖進了路裡。整條線只由這幾個點決定。其他離得遠的點（變淡的）就算全部搬走，線也不會動。這也是 SVM 名字的由來：靠少數幾個點「支撐」住分界線。</p>'];
  default:{const k=Math.min(3,Math.max(0,Math.floor(p*3.6-.9+1)));return['第 5 章　預測新資料','<p>三個新的點（菱形）還不知道是哪一類。把座標代進 w·x + b：算出來是正的判成 A 類，負的判成 B 類。數字離 0 越遠，表示離分界線越遠，判斷越有把握。</p><div class="formula">w·x + b = '+fmt(F.W[0])+'·x₁ '+(F.W[1]<0?'− ':'+ ')+fmt(Math.abs(F.W[1]))+'·x₂ '+(F.B<0?'− ':'+ ')+fmt(Math.abs(F.B))+'</div>']}
  }
},
side(s,p,E){
  if(s!==5){E.side.hidden=true;return}
  const{fmt}=E,k=Math.min(3,Math.max(0,Math.floor(p*3.6-.9+1)));
  let h='<h3>新點的判斷</h3><table><thead><tr><th>新點</th><th>x₁</th><th>x₂</th><th>w·x + b</th><th style="text-align:left">判定</th></tr></thead><tbody>';
  TEST.forEach((q,i)=>{const v=f(D.fin,q),on=i<k;h+='<tr><td>'+(i+1)+'</td><td>'+fmt(q[0],1)+'</td><td>'+fmt(q[1],1)+'</td><td>'+(on?fmt(v):'？')+'</td><td style="text-align:left;font-family:var(--body)">'+(on?(v>=0?'A 類':'B 類')+(Math.abs(v)<1?'（在路上，把握較低）':''):'')+'</td></tr>'});
  E.side.innerHTML=h+'</tbody></table>';E.side.hidden=false;
},
article:`
<h2>SVM 是什麼</h2>
<div class="plain"><p><b class="t">白話說</b>　在兩類資料之間開一條馬路，而且要開得越寬越好。路的中線就是分界線，新的點落在哪一側，就判成哪一類。</p><p>像在兩個村子之間畫邊界：如果邊界線緊貼著其中一村的房子，稍有偏差就會劃錯；畫在兩村正中間、離兩邊都最遠，才最不容易出問題。</p></div>
<p>SVM 的全名是 Support Vector Machine（支持向量機），是一種分類方法：給它有標籤的資料，它學出一條分界線。屬於監督式學習。</p>
<h3>它和「隨便畫一條能分開的線」差在哪裡</h3>
<p>能把訓練資料分開的線通常有無限多條，它們在訓練資料上的成績一樣好。差別在面對新資料的時候：離兩邊都遠的線，容許新的點有比較大的偏差而不會分錯。所以 SVM 追求的是路寬最大。</p>

<h2>關鍵概念</h2>
<div class="cards">
  <div class="card"><h3>分界線</h3><span class="eqs">w·x + b = 0</span><p>w 決定線的方向，b 決定線的位置。把一個點代進去，結果是正的在一側，負的在另一側。特徵有三個時是一個平面，更多時叫做超平面，道理相同。</p></div>
  <div class="card"><h3>間隔（路寬）</h3><span class="eqs">路寬 = 2 ÷ ‖w‖</span><p>分界線往兩側推到碰到最近的點為止的寬度。‖w‖ 是 w 的長度，w 越短，路越寬。所以「讓路變寬」等於「讓 w 變短」。</p></div>
  <div class="card"><h3>支持向量</h3><p>剛好壓在路邊，或闖進路裡的那幾個點。整條線只由它們決定，其他點不影響結果。這讓 SVM 不太受遠處的點干擾。</p></div>
  <div class="card"><h3>嚴格程度 C</h3><p>真實資料常常沒辦法完全分開。C 決定對「站錯邊或闖到路上」的容忍度。C 大：很嚴格，寧可路窄也不准犯規，容易過度擬合。C 小：比較寬鬆，允許少數點犯規來換一條更寬的路。在動畫裡切換 C 可以看到路寬的變化。</p></div>
</div>
<h3>路寬該怎麼解讀</h3>
<p>路寬是兩條虛線之間的距離，可以讀成兩類之間的安全緩衝區有多大。依照資料點落在哪裡，有兩種情況。</p>
<div class="cards">
  <div class="card"><h3>所有點都在路的外面</h3><p>最理想的情況：兩類分得很乾淨，中間有一段完全沒有資料的空白地帶，那條路就是這段空白。路外的點代進 w·x + b 會得到大於 1 或小於 −1 的值，離 0 越遠，判斷越有把握。</p></div>
  <div class="card"><h3>有點落在路裡面</h3><p>資料有重疊，或 C 設得比較小時，SVM 會允許少數點闖進路裡，甚至站錯邊，用來換一條更寬的路。這時路寬代表的是模型選擇保留的緩衝，不再是空白地帶的寬度。把動畫的 C 切到 0.1 就能看到。</p></div>
</div>
<ul>
  <li><b>路寬的一半是容許的偏差量。</b>分界線在路中央，離兩邊最近的點各有半個路寬。新來的點只要偏移不超過這個距離，就不會被分到錯的那一邊。路越寬，模型越不怕資料的小擾動。</li>
  <li><b>一定有點剛好壓在路邊。</b>如果兩側都沒有點碰到虛線，表示路還能再加寬，那就不是最佳解。所以訓練完成後，每一側至少會有一個點貼在路邊，這些點就是支持向量，路寬由它們決定。</li>
  <li><b>路寬的數字會隨單位改變。</b>同一份資料把公尺換成公分，路寬就變成 100 倍。所以要先標準化，而且不同資料集之間的路寬不能直接比大小。</li>
  <li><b>路寬大不等於正確率高。</b>它反映的是分界線離資料有多遠。要知道模型準不準，還是得用測試資料來考。</li>
</ul>
<h3>損失函數在算什麼</h3>
<div class="eq">損失 = ½‖w‖² + C × Σ max(0, 1 − y·(w·x + b))</div>
<ul>
  <li><b>前半段 ½‖w‖²</b>：w 越短路越寬，所以這一項越小越好，代表「路要寬」。</li>
  <li><b>後半段</b>：對每個點檢查它有沒有乖乖站在自己那一側的路邊之外。有的話扣 0 分；闖進路裡或站錯邊，就依闖進去的深度扣分。這個扣分方式叫做 hinge 損失。</li>
  <li><b>C</b>：兩項之間的比重。和線性迴歸一樣，訓練就是用梯度下降把這個分數壓到最低。</li>
</ul>
<h3>分界不是直線怎麼辦</h3>
<p>如果一類在中間、另一類圍在外面，直線怎麼畫都分不開。SVM 有一個技巧叫做核函數（kernel）：先把資料轉換到另一個空間，在那裡變得可以用直線分開，再轉回來就成了彎曲的邊界。常用的是 RBF 核。這份教材的動畫只示範直線的情況。</p>
<h3>使用時機與限制</h3>
<div class="cmp"><table>
  <thead><tr><th>情況</th><th>說明</th></tr></thead>
  <tbody>
    <tr><td>適合</td><td>資料量中小（幾百到幾萬筆）、特徵很多、兩類之間有還算清楚的界線。文字分類是典型例子。</td></tr>
    <tr><td>要先標準化</td><td>SVM 靠距離計算路寬，特徵尺度差很多時，大的特徵會主導結果。</td></tr>
    <tr><td>要調參數</td><td>C 和核函數的選擇對結果影響很大，通常要多試幾組，用測試資料的成績來挑。</td></tr>
    <tr><td>不適合</td><td>資料量非常大時訓練很慢；兩類嚴重重疊、雜訊很多時效果普通；它只輸出哪一類，不直接給機率。</td></tr>
  </tbody>
</table></div>

<h2>應用範例</h2>
<div class="cards">
  <div class="card"><h3>垃圾郵件過濾</h3><small>特徵：各個詞出現的次數</small><p>每封信變成幾千個數字（每個詞出現幾次）。特徵多、資料量適中，正是 SVM 擅長的情況。</p></div>
  <div class="card"><h3>手寫數字辨識</h3><small>特徵：每個像素的明暗</small><p>把一張 28×28 的數字圖片當成 784 個特徵。搭配核函數的 SVM 曾經是這個問題的主流做法。</p></div>
  <div class="card"><h3>產品瑕疵檢測</h3><small>特徵：尺寸、重量、表面量測值</small><p>用量測數值把產品分成良品和瑕疵品。瑕疵樣本通常不多，SVM 在小資料量下表現穩定。</p></div>
  <div class="card"><h3>醫療檢驗輔助判讀</h3><small>特徵：多項檢驗數值</small><p>依檢驗數值把樣本分成兩類，作為醫師判讀的輔助參考。這類用途必須經過嚴格驗證，不能只靠模型下結論。</p></div>
</div>`
});
})();
