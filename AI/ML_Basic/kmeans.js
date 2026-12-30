// 單元 2：K-means 分群。隨機放中心 → 每個點找最近的中心 → 中心搬到平均位置 → 重複。
(()=>{
const NP=36;let D={};
const d2=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2;
function runKM(pts,init){
  const assign=c=>pts.map(p=>{let b=0,bd=1e9;c.forEach((q,j)=>{const d=d2(p,q);if(d<bd){bd=d;b=j}});return b});
  const wcss=(c,a)=>pts.reduce((s,p,i)=>s+d2(p,c[a[i]]),0);
  const means=(c,a)=>c.map((q,j)=>{let sx=0,sy=0,n=0;pts.forEach((p,i)=>{if(a[i]===j){sx+=p[0];sy+=p[1];n++}});return n?[sx/n,sy/n]:q.slice()});
  const h=[];let c=init,prev=null;
  for(let it=0;it<12;it++){const a=assign(c),ch=prev?a.filter((v,i)=>v!==prev[i]).length:a.length,nc=means(c,a);h.push({c,a,nc,wA:wcss(c,a),wU:wcss(nc,a),ch,prev});if(prev&&ch===0)break;c=nc;prev=a}
  return h;
}
function pick(pts,k,r){const idx=[];while(idx.length<k){const i=r.int(pts.length);if(!idx.includes(i))idx.push(i)}return idx.map(i=>pts[i].slice())}
// 目前畫面狀態：中心位置、每個點的顏色（−1 表示還沒分群）
function view(s,p,E){
  const h=D.h,R=h.length,last=h[R-1],lp=(a,b,t)=>a.map((q,j)=>[E.lerp(q[0],b[j][0],t),E.lerp(q[1],b[j][1],t)]);
  if(s<=1)return{cent:s===1?h[0].c:null,col:()=>-1,it:-1,phase:0,H:h[0],half:0};
  if(s===2){const t=p*1.1;return{cent:h[0].c,col:i=>D.rank[i]/NP<t?h[0].a[i]:-1,it:0,phase:0,H:h[0],half:t>=1?1:0,lines:true}}
  if(s===3){const t=E.ease(E.clamp(p*1.3));return{cent:lp(h[0].c,h[0].nc,t),from:h[0].c,col:i=>h[0].a[i],it:0,phase:1,H:h[0],half:1+(p>=.77?1:0),lines:true}}
  if(s===4){const q=p*(R-1),j=Math.min(R-2,Math.floor(q)),f=q-j,it=1+j,H=h[it];
    if(f<.5){const t=f/.5*1.1;return{cent:H.c,col:i=>D.rank[i]/NP<t?H.a[i]:H.prev[i],it,phase:0,H,half:2*it+(f>=.45?1:0),lines:true}}
    return{cent:lp(H.c,H.nc,E.ease((f-.5)/.5)),from:H.c,col:i=>H.a[i],it,phase:1,H,half:2*it+1+(f>=.95?1:0),lines:true}}
  return{cent:last.nc,col:i=>last.a[i],it:R-1,phase:2,H:last,half:2*R};
}

ML.register({
id:'k-means',title:'K-means：把相似的點分成 K 群',
lede:'沒有標準答案，只看點和點靠得近不近。先隨便放 K 個中心，再反覆做兩件事：每個點加入最近的中心，中心搬到成員的正中間。',
chapters:['1 模擬資料','2 隨機放中心','3 分配與更新','4 K 該選多少','5 結果'],
tiles:['群數 K','第幾回合','群內 SSE','這回合換群的點數'],
legend:'<span><i class="sw dot" style="background:var(--resid)"></i>還沒分群的點</span><span><i class="sw dot" style="background:var(--point)"></i>已分群的點（顏色代表群）</span><span><i class="sw dm" style="background:var(--ink)"></i>各群的中心</span>',
auxLegend:'<span><i class="sw ln" style="background:var(--line)"></i>群內 SSE（越小表示每一群越緊密）</span>',
params:[{id:'k',label:'群數 K',def:3,jump:1,options:[[2,'2'],[3,'3'],[4,'4']]}],
build(E){
  const r=E.rng(E.seed*3+11),K=E.param('k'),tc=[[2.6,7.3],[7.4,7.5],[5.1,2.7]],pts=[];
  for(let i=0;i<NP;i++){const c=tc[i%3];pts.push([E.clamp(c[0]+r.g()*.95,.4,9.6),E.clamp(c[1]+r.g()*.95,.4,9.6)])}
  const order=pts.map((p,i)=>i).sort((a,b)=>pts[a][0]-pts[b][0]),rank=[];order.forEach((i,k)=>{rank[i]=k});
  const h=runKM(pts,pick(pts,K,r)),elbow=[];
  for(let k=1;k<=6;k++){let best=1e9;for(let t=0;t<8;t++){const rr=E.rng(E.seed*17+k*131+t*7),hh=runKM(pts,pick(pts,k,rr));best=Math.min(best,hh[hh.length-1].wU)}elbow.push(best)}
  D={pts,K,h,rank,elbow};
  return[{ch:0,dur:5000},{ch:1,dur:5500},{ch:2,dur:7000},{ch:2,dur:6500},{ch:2,dur:Math.max(4000,(h.length-1)*4200)},{ch:3,dur:9000},{ch:4,dur:6000}];
},
aux:s=>s>=2,
draw(s,p,E){
  const{C,fmt,clamp}=E,V=view(s,p,E),{pts,K,h}=D,R=h.length;
  const{g,w,h:hh}=E.P,F=E.axes(g,w,hh,[0,10],[0,10],2,2,'特徵 1','特徵 2',C),{px,py}=F;
  F.clip();
  if(V.lines&&V.cent){g.lineWidth=1;pts.forEach((q,i)=>{const c=V.col(i);if(c<0)return;g.strokeStyle=C.cl[c];g.globalAlpha=.28;g.beginPath();g.moveTo(px(q[0]),py(q[1]));g.lineTo(px(V.cent[c][0]),py(V.cent[c][1]));g.stroke()});g.globalAlpha=1}
  const cnt=s===0?Math.ceil(p*1.15*NP-1e-9):NP;
  pts.forEach((q,i)=>{if(D.rank[i]>=cnt)return;const c=V.col(i);E.mark(g,0,px(q[0]),py(q[1]),5,c<0?C.resid:C.cl[c],C)});
  if(V.cent){
    if(V.from){g.setLineDash([4,4]);g.lineWidth=1.5;V.from.forEach((q,j)=>{g.strokeStyle=C.cl[j];g.beginPath();g.moveTo(px(q[0]),py(q[1]));g.lineTo(px(V.cent[j][0]),py(V.cent[j][1]));g.stroke()});g.setLineDash([])}
    const sc=s===1?clamp(p*2.2):1;V.cent.forEach((q,j)=>{if(s===1&&p*2.2*K<j)return;E.mark(g,2,px(q[0]),py(q[1]),8*(.5+.5*sc),C.cl[j],C,C.ink)});
  }
  g.restore();
  // 輔助圖：每回合的 SSE，或手肘圖
  if(E.A){const{g,w,h:ah}=E.A;
    if(s<=4){const top=h[0].wA,ys=E.nice(top),F2=E.axes(g,w,ah,[0,Math.max(2,R)],[0,Math.ceil(top/ys)*ys],1,ys,'回合','群內 SSE',C),X=F2.px,Y=F2.py;
      const seq=[];h.forEach((H,it)=>{seq.push([it+.5,H.wA],[it+1,H.wU])});const m=Math.min(seq.length,V.half);
      F2.clip();g.strokeStyle=C.line;g.lineWidth=2.5;g.lineJoin='round';g.beginPath();for(let i=0;i<m;i++){i?g.lineTo(X(seq[i][0]),Y(seq[i][1])):g.moveTo(X(seq[i][0]),Y(seq[i][1]))}g.stroke();
      for(let i=0;i<m;i++)E.mark(g,0,X(seq[i][0]),Y(seq[i][1]),i===m-1?6:4,C.line,C);g.restore();
    }else{const top=D.elbow[0],ys=E.nice(top),F2=E.axes(g,w,ah,[0.5,6.5],[0,Math.ceil(top/ys)*ys],1,ys,'群數 K','最後的群內 SSE',C),X=F2.px,Y=F2.py;
      const m=s===5?Math.min(6,Math.ceil(p*1.4*6-1e-9)):6;
      F2.clip();g.strokeStyle=C.line;g.lineWidth=2.5;g.lineJoin='round';g.beginPath();for(let k=0;k<m;k++){k?g.lineTo(X(k+1),Y(D.elbow[k])):g.moveTo(X(k+1),Y(D.elbow[k]))}g.stroke();
      for(let k=0;k<m;k++){E.mark(g,0,X(k+1),Y(D.elbow[k]),5,C.line,C);if(k+1===K){g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.arc(X(k+1),Y(D.elbow[k]),10,0,7);g.stroke()}}g.restore();
    }}
  let sse='—';if(s>=3){sse=fmt(pts.reduce((a,q,i)=>a+d2(q,V.cent[V.col(i)]),0),1)}
  return{tiles:[String(K),s<2?'—':String(V.it+1),sse,s<2?'—':s<=3?'首次分配':s===4?String(V.H.ch):'0'],
    key:[s===2?V.half:'',s===4?V.it+'/'+V.phase:'',s===0?0:1].join('|'),
    aria:'散佈圖，'+NP+' 個模擬資料點'+(s>=5?'，分成 '+K+' 群，群內 SSE '+fmt(h[R-1].wU,1):''),
    auxAria:s<=4?'每回合群內 SSE 的折線圖，從 '+fmt(h[0].wA,1)+' 降到 '+fmt(h[R-1].wU,1):'手肘圖：K 從 1 到 6 的群內 SSE 分別是 '+D.elbow.map(v=>fmt(v,1)).join('、')};
},
caption(s,p,E){
  const{fmt}=E,{K,h}=D,R=h.length,V=view(s,p,E);
  switch(s){
  case 0:return['第 1 章　模擬資料','<p>這 '+NP+' 個點沒有任何標籤，我們不知道誰跟誰是一組。K-means 的工作是只看位置，把靠得近的點分成 K 堆。這裡先設定 K = '+K+'。</p>'];
  case 1:return['第 2 章　先隨便放 K 個中心','<p>從資料裡隨機挑 '+K+' 個點，當作各群一開始的中心（菱形）。一開始的位置通常不好，沒關係，接下來會一步一步修正。</p>'];
  case 2:return['第 3 章　步驟一：每個點找最近的中心','<p>每個點量一下自己到各個中心的距離，加入最近的那一群，塗上那一群的顏色。細線連到它選的中心。</p><div class="formula">距離 = √( (x − 中心x)² + (y − 中心y)² )</div>'];
  case 3:return['第 3 章　步驟二：把中心搬到成員的正中間','<p>每一群把自己成員的 x、y 各自取平均，中心就搬到那個平均位置。K-means 的 means 就是平均的意思。搬完之後，每個點離自己的中心更近，右圖的 SSE 跟著下降。</p>'];
  case 4:return['第 3 章　重複這兩步，直到沒有點換群','<p>中心一搬動，有些點會發現別的中心變得比較近，就換到那一群；換完之後中心再搬一次。</p><div class="formula">第 '+(V.it+1)+' 回合'+(V.phase===0?'（分配）':'（更新中心）')+'：'+(V.H.ch===0?'<span class="hl">沒有任何點換群，可以停了</span>':'有 <span class="hl">'+V.H.ch+'</span> 個點換群')+'</div><p>這次總共用了 '+R+' 回合。</p>'];
  case 5:return['第 4 章　K 該選多少：手肘法','<p>群內 SSE 是每個點到自己中心的距離平方加總，越小表示每一群越緊密。但 K 越大 SSE 一定越小（每個點自成一群時 SSE 是 0），所以不能只挑最小的。看曲線從陡變平的轉折處，形狀像手肘，那裡通常就是合適的 K。圈起來的是目前使用的 K = '+K+'。</p>'];
  default:return['第 5 章　結果','<p>'+NP+' 個點分成 '+K+' 群，群內 SSE = <span class="hl num">'+fmt(h[R-1].wU,1)+'</span>。'+(h[R-1].wU>D.elbow[K-1]*1.05?'這次隨機起點的運氣不好，卡在比較差的分法；換幾個起點多跑幾次，最好可以到 '+fmt(D.elbow[K-1],1)+'，手肘圖用的就是多跑幾次後的最佳值。':'')+'K-means 沒有標準答案可以對，分得好不好要看這些群有沒有實際意義。一開始的中心是隨機挑的，按「重新產生資料」或換一個 K，結果可能不同。</p>'];
  }
},
side(s,p,E){
  if(s<2){E.side.hidden=true;return}
  const{fmt}=E,V=view(s,p,E),c=V.phase===1?V.H.nc:V.phase===2?V.H.nc:V.H.c,a=V.phase===0&&s===4?V.H.a:V.H.a,vars=['--point','--line','--gd','--c4'];
  let h='<h3>各群的中心'+(V.phase===1?'（更新後）':'')+'</h3><table><thead><tr><th style="text-align:left">群</th><th>中心 x</th><th>中心 y</th><th>成員數</th></tr></thead><tbody>';
  c.forEach((q,j)=>{h+='<tr><td style="text-align:left"><i class="sw dot" style="background:var('+vars[j]+')"></i>第 '+(j+1)+' 群</td><td>'+fmt(q[0])+'</td><td>'+fmt(q[1])+'</td><td>'+a.filter(v=>v===j).length+'</td></tr>'});
  E.side.innerHTML=h+'</tbody></table>';E.side.hidden=false;
},
article:`
<h2>K-means 是什麼</h2>
<div class="plain"><p><b class="t">白話說</b>　把一堆東西依照「像不像」分成 K 堆，而且事先沒有人告訴你哪個該放哪一堆。</p><p>像整理一箱混在一起的鈕扣：沒有標籤，但你會自然把大小、顏色相近的放在一起。K-means 就是讓電腦做這件事，只是它用「距離近」來代表「像」。</p></div>
<p>因為沒有標準答案可以對照，K-means 屬於非監督式學習。它的輸出是每個點屬於哪一群，以及每一群的中心位置。</p>
<h3>演算法只有兩個動作</h3>
<ol>
  <li><b>先決定要分幾群（K）</b>，並隨機放 K 個中心。</li>
  <li><b>分配</b>：每個點加入離自己最近的中心。</li>
  <li><b>更新</b>：每個中心搬到自己成員的平均位置。</li>
  <li>重複分配和更新，直到沒有任何點換群為止。</li>
</ol>
<div class="plain"><p><b class="t">用開分店來想</b>　要在城市裡開 3 家店。先隨便選 3 個地點，每位顧客去離家最近的那一家。接著每家店搬到自己顧客住處的正中間，搬完後有些顧客發現另一家變得比較近，就換店。這樣反覆搬幾次，店的位置就穩定下來了。</p></div>

<h2>關鍵概念</h2>
<div class="cards">
  <div class="card"><h3>距離</h3><span class="eqs">√( (x₁ − x₂)² + (y₁ − y₂)² )</span><p>兩個點在圖上的直線距離。特徵超過兩個時算法一樣，只是多加幾項。距離越短，代表兩筆資料越像。</p></div>
  <div class="card"><h3>中心（質心）</h3><span class="eqs">中心 = 成員的平均</span><p>一群點的 x 平均和 y 平均，也就是這群的「代表」。它不一定是資料裡真正存在的某一個點。</p></div>
  <div class="card"><h3>群內 SSE</h3><span class="eqs">Σ（點到自己中心的距離）²</span><p>和線性迴歸的 SSE 是同一個想法，只是「靶心」從直線換成各群的中心。它就是 K-means 要壓低的分數，每做一次分配或更新都只會變小或不變。</p></div>
  <div class="card"><h3>手肘法</h3><p>用不同的 K 各跑一次，把最後的 SSE 畫成曲線。K 太小時加一群能讓 SSE 大幅下降；K 夠了之後再加，下降就很有限。轉折的位置就是建議的 K。</p></div>
</div>
<h3>使用時機與限制</h3>
<div class="cmp"><table>
  <thead><tr><th>情況</th><th>說明</th></tr></thead>
  <tbody>
    <tr><td>適合</td><td>資料沒有標籤，想先看看自然分成哪幾種；每一群大致是圓圓的一團、大小差不多；資料量大也算得快。</td></tr>
    <tr><td>要先選 K</td><td>演算法不會告訴你該分幾群，要靠手肘法，或依實際需求決定（例如只想把顧客分成三個等級）。</td></tr>
    <tr><td>起點影響結果</td><td>中心一開始是隨機放的，運氣不好會卡在不理想的分法。實務上會多跑幾次，取 SSE 最低的那一次。</td></tr>
    <tr><td>尺度要一致</td><td>如果一個特徵是年收入（幾十萬），另一個是年齡（幾十），距離幾乎只看年收入。使用前要先標準化。</td></tr>
    <tr><td>不適合</td><td>長條形、彎月形、或大小差很多的群；有很多離群值的資料，因為平均會被極端值拉走。</td></tr>
  </tbody>
</table></div>

<h2>應用範例</h2>
<div class="cards">
  <div class="card"><h3>顧客分群</h3><small>特徵：消費金額、來店次數</small><p>把顧客分成「高消費常客」「偶爾來的大戶」「低消費散客」等幾群，針對不同群設計不同的優惠。</p></div>
  <div class="card"><h3>圖片顏色壓縮</h3><small>特徵：每個像素的紅、綠、藍數值</small><p>把一張圖的上萬種顏色分成 16 群，每個像素改用所屬群的中心顏色。圖看起來差不多，但只需要記 16 種顏色。</p></div>
  <div class="card"><h3>感測器資料分段</h3><small>特徵：溫度、濕度、震動量</small><p>把機器運轉時的讀數分成幾種狀態，例如待機、正常運轉、高負載。離所有中心都很遠的讀數，可能代表異常。</p></div>
  <div class="card"><h3>文件或新聞歸類</h3><small>特徵：各個詞出現的次數</small><p>沒有人工分類的大量文章，先用分群看看大致有哪些主題，再由人替每一群命名。</p></div>
</div>`
});
})();
