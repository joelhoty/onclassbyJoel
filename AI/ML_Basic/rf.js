// 單元 4：隨機森林。一棵決策樹 → 抽樣種很多棵不同的樹 → 投票。
(()=>{
const NB=16,N=NB*4,G=30,QP=[6.3,3.8];let D={};
function gen(r,n,E){const X=[],Y=[],bl=[[3,7,0],[7,3,0],[3,3,1],[7,7,1]];for(let i=0;i<n;i++){const b=bl[i%4];X.push([E.clamp(b[0]+r.g()*1.1,.3,9.7),E.clamp(b[1]+r.g()*1.1,.3,9.7)]);Y.push(b[2])}return{X,Y}}
function best(X,Y,idx,f){
  const v=idx.map(i=>[X[i][f],Y[i]]).sort((a,b)=>a[0]-b[0]),n=v.length,tot=v.reduce((s,q)=>s+q[1],0);let l1=0,bg=1e9,bt=null;
  for(let i=1;i<n;i++){l1+=v[i-1][1];if(v[i][0]-v[i-1][0]<1e-9)continue;const nl=i,nr=n-i,r1=tot-l1,pl=l1/nl,pr=r1/nr,g=(nl*2*pl*(1-pl)+nr*2*pr*(1-pr))/n;if(g<bg-1e-12){bg=g;bt=(v[i][0]+v[i-1][0])/2}}
  return{g:bg,t:bt};
}
// r 有給時，每次切分只從隨機挑的一個特徵找切法
function grow(X,Y,idx,d,maxD,r,rect){
  const n1=idx.reduce((s,i)=>s+Y[i],0),node={rect,n:idx.length,n1,cls:n1*2>idx.length?1:0,d};
  if(d>=maxD||n1===0||n1===idx.length)return node;
  let bf=-1,b=null;for(const f of(r?[r.int(2)]:[0,1])){const q=best(X,Y,idx,f);if(q.t!==null&&(!b||q.g<b.g)){b=q;bf=f}}
  if(!b)return node;
  node.f=bf;node.t=b.t;const rl=rect.slice(),rr=rect.slice();if(bf===0){rl[2]=b.t;rr[0]=b.t}else{rl[3]=b.t;rr[1]=b.t}
  node.l=grow(X,Y,idx.filter(i=>X[i][bf]<b.t),d+1,maxD,r,rl);node.r=grow(X,Y,idx.filter(i=>X[i][bf]>=b.t),d+1,maxD,r,rr);return node;
}
const pred=(node,q)=>{while(node.l)node=q[node.f]<node.t?node.l:node.r;return node.cls};
function bfs(root){const q=[root];root.pos=0;let o=0;for(let i=0;i<q.length;i++){const n=q[i];if(n.l){n.order=o++;n.l.pos=n.pos*2;n.r.pos=n.pos*2+1;q.push(n.l,n.r)}}return o}
// m：已揭露的切分數（Infinity 表示整棵樹）
function regions(g,node,m,px,py,C,alpha){
  if(node.l&&(node.order===undefined||node.order<m)){regions(g,node.l,m,px,py,C,alpha);regions(g,node.r,m,px,py,C,alpha);
    g.strokeStyle=C.ink;g.lineWidth=1.6;g.globalAlpha=Math.min(1,alpha*5);g.beginPath();const R=node.rect;if(node.f===0){g.moveTo(px(node.t),py(R[1]));g.lineTo(px(node.t),py(R[3]))}else{g.moveTo(px(R[0]),py(node.t));g.lineTo(px(R[2]),py(node.t))}g.stroke();g.globalAlpha=1;return}
  const R=node.rect;g.fillStyle=C.ab[node.cls];g.globalAlpha=alpha;g.fillRect(px(R[0]),py(R[3]),px(R[2])-px(R[0]),py(R[1])-py(R[3]));g.globalAlpha=1;
}
function treeDiagram(g,w,h,root,m,C){
  const yOf=d=>26+d*(h-56)/3,xOf=n=>(n.pos+.5)/Math.pow(2,n.d)*w;
  const walk=n=>{const open=n.l&&n.order<m;if(open){[n.l,n.r].forEach(c=>{g.strokeStyle=C.muted;g.lineWidth=1.2;g.beginPath();g.moveTo(xOf(n),yOf(n.d)+11);g.lineTo(xOf(c),yOf(c.d)-11);g.stroke()});walk(n.l);walk(n.r)}
    const x=xOf(n),y=yOf(n.d);g.font='12px "IBM Plex Mono", monospace';g.textAlign='center';g.textBaseline='middle';
    if(open){const t=(n.f===0?'x₁':'x₂')+' < '+n.t.toFixed(1),bw=Math.min(74,w/Math.pow(2,n.d)-6);g.fillStyle=C.panel;g.strokeStyle=C.ink;g.lineWidth=1.3;g.beginPath();g.rect(x-bw/2,y-11,bw,22);g.fill();g.stroke();g.fillStyle=C.ink;g.fillText(t,x,y+.5)}
    else{const bw=Math.min(40,w/Math.pow(2,n.d)-6);g.fillStyle=C.ab[n.cls];g.globalAlpha=.25;g.fillRect(x-bw/2,y-11,bw,22);g.globalAlpha=1;g.strokeStyle=C.ab[n.cls];g.lineWidth=1.3;g.strokeRect(x-bw/2,y-11,bw,22);g.fillStyle=C.ink;g.fillText(n.cls?'B':'A',x,y+.5)}};
  walk(root);
  g.font='12px "Noto Sans TC", sans-serif';g.fillStyle=C.muted;g.textAlign='left';g.textBaseline='bottom';g.fillText('是 ← 往左　　否 → 往右',8,h-6);
}
const curTree=(p,T)=>Math.min(T-1,Math.floor(p*T));

ML.register({
id:'random-forest',title:'隨機森林：很多棵決策樹一起投票',
lede:'一棵決策樹用一連串是非題來分類，但容易不穩定。隨機森林種很多棵各自不同的樹，再用多數決決定答案。',
chapters:['1 模擬資料','2 一棵決策樹','3 種很多棵不一樣的樹','4 投票','5 結果'],
tiles:['樹的數量','單棵樹的測試正確率','森林的測試正確率','新點的得票（A：B）'],
legend:'<span><i class="sw dot" style="background:var(--point)"></i>A 類</span><span><i class="sw" style="background:var(--gd)"></i>B 類</span><span><i class="sw ln" style="background:var(--ink)"></i>決策樹的切分線</span><span>底色：該區域猜的類別</span>',
auxLegend:'',
params:[{id:'t',label:'樹的數量',def:15,jump:3,options:[[5,'5 棵'],[15,'15 棵'],[45,'45 棵']]}],
build(E){
  const T=E.param('t'),{X,Y}=gen(E.rng(E.seed*9+41),N,E),te=gen(E.rng(E.seed*9+977),200,E),all=X.map((_,i)=>i);
  const single=grow(X,Y,all,0,3,null,[0,0,10,10]),nSplit=bfs(single);
  const sAcc=te.X.filter((q,i)=>pred(single,q)===te.Y[i]).length/200;
  const trees=[],cum=[],acc=[],qv=[],vg=new Uint16Array(G*G),vt=new Uint16Array(200);let vq=0;
  for(let t=0;t<T;t++){const rr=E.rng(E.seed*7+t*101+3),sample=[];for(let i=0;i<N;i++)sample.push(rr.int(N));
    const root=grow(X,Y,sample,0,4,rr,[0,0,10,10]),mult=new Uint8Array(N);sample.forEach(i=>mult[i]++);
    const gp=new Uint8Array(G*G);for(let j=0;j<G;j++)for(let i=0;i<G;i++){const c=pred(root,[(i+.5)*10/G,(j+.5)*10/G]);gp[j*G+i]=c;vg[j*G+i]+=c}
    te.X.forEach((q,i)=>{vt[i]+=pred(root,q)});vq+=pred(root,QP);
    trees.push({root,mult,gp});cum.push(vg.slice());qv.push(vq);
    acc.push(te.X.filter((q,i)=>(vt[i]*2>t+1?1:0)===te.Y[i]).length/200);
  }
  D={X,Y,T,single,nSplit,sAcc,trees,cum,acc,qv};
  return[{ch:0,dur:5500},{ch:1,dur:Math.max(7000,nSplit*1800)},{ch:1,dur:7000},{ch:2,dur:8500},{ch:2,dur:E.clamp(T*650,6000,13000)},{ch:3,dur:E.clamp(T*600,7500,13000)},{ch:4,dur:7000}];
},
aux:s=>s>=1,
draw(s,p,E){
  const{C,fmt,clamp}=E,{X,Y,T}=D,k=s===3?0:s===4||s===5?curTree(p,T):T-1;
  const{g,w,h}=E.P,F=E.axes(g,w,h,[0,10],[0,10],2,2,'特徵 x₁','特徵 x₂',C),{px,py}=F;
  const m=s===1?Math.min(D.nSplit,Math.floor(p*1.08*(D.nSplit+1))):Infinity;
  F.clip();
  if(s===1||s===2)regions(g,D.single,m,px,py,C,.16);
  if(s===3&&p>.5)regions(g,D.trees[0].root,Infinity,px,py,C,.16*clamp((p-.5)*4));
  if(s===4)regions(g,D.trees[k].root,Infinity,px,py,C,.16);
  if(s>=5){const cw=(px(10)-px(0))/G,chh=(py(0)-py(10))/G,v=D.cum[k];for(let j=0;j<G;j++)for(let i=0;i<G;i++){const fr=v[j*G+i]/(k+1),c=fr>.5?1:0,st=Math.abs(fr-.5)*2;g.fillStyle=C.ab[c];g.globalAlpha=.06+st*.34;g.fillRect(px(0)+i*cw,py(10)+(G-1-j)*chh,cw+.6,chh+.6)}g.globalAlpha=1}
  const cnt=s===0?Math.ceil(p*1.15*N-1e-9):N,mult=s===3||s===4?D.trees[k].mult:null;
  X.forEach((q,i)=>{if(i>=cnt)return;const mu=mult?mult[i]:1;g.globalAlpha=mu===0?.2:1;E.mark(g,Y[i],px(q[0]),py(q[1]),mult?3.6+Math.min(mu,4)*1.3:5,C.ab[Y[i]],C);g.globalAlpha=1});
  if(s>=5){const vb=D.qv[k],va=k+1-vb;E.mark(g,2,px(QP[0]),py(QP[1]),8.5,va>=vb?C.point:C.gd,C,C.ink);g.fillStyle=C.panel;g.font='500 12px "IBM Plex Mono", monospace';g.textAlign='center';g.textBaseline='middle';g.fillText('?',px(QP[0]),py(QP[1])+.5)}
  g.restore();
  if(E.A){const{g,w,h:ah}=E.A;
    if(s<=2)treeDiagram(g,w,ah,D.single,m,C);
    else if(s<=4){const cols=T<=15?5:9,rows=Math.ceil(T/cols),size=Math.min((w-10)/cols,(ah-10)/rows)-6,ox=(w-cols*(size+6))/2+3,oy=(ah-rows*(size+6))/2+3,cs=size/10;
      for(let t=0;t<=k;t++){const x0=ox+(t%cols)*(size+6),y0=oy+Math.floor(t/cols)*(size+6),gp=D.trees[t].gp;
        for(let j=0;j<10;j++)for(let i=0;i<10;i++){g.fillStyle=C.ab[gp[(j*3+1)*G+i*3+1]];g.globalAlpha=.5;g.fillRect(x0+i*cs,y0+(9-j)*cs,cs+.5,cs+.5)}g.globalAlpha=1;
        g.strokeStyle=t===k?C.ink:C.rule;g.lineWidth=t===k?2:1;g.strokeRect(x0,y0,size,size)}}
    else{const xs=T<=5?1:T<=15?3:5,F2=E.axes(g,w,ah,[0,T],[40,100],xs,10,'樹的數量','測試正確率（%）',C),Xp=F2.px,Yp=F2.py;
      F2.clip();g.strokeStyle=C.muted;g.setLineDash([6,5]);g.lineWidth=1.5;g.beginPath();g.moveTo(Xp(0),Yp(D.sAcc*100));g.lineTo(Xp(T),Yp(D.sAcc*100));g.stroke();g.setLineDash([]);
      g.fillStyle=C.muted;g.font='12px "Noto Sans TC", sans-serif';g.textAlign='right';g.textBaseline='bottom';g.fillText('單一棵樹 '+fmt(D.sAcc*100,1)+'%',Xp(T)-4,Yp(D.sAcc*100)-4);
      g.strokeStyle=C.line;g.lineWidth=2.5;g.lineJoin='round';g.beginPath();for(let t=0;t<=k;t++){t?g.lineTo(Xp(t+1),Yp(D.acc[t]*100)):g.moveTo(Xp(t+1),Yp(D.acc[t]*100))}g.stroke();
      E.mark(g,0,Xp(k+1),Yp(D.acc[k]*100),6,C.line,C);g.restore()}}
  return{tiles:[s<3?'1':String(k+1),s>=2?fmt(D.sAcc*100,1)+'%':'—',s>=5?fmt(D.acc[k]*100,1)+'%':'—',s>=5?(k+1-D.qv[k])+'：'+D.qv[k]:'—'],
    key:[s===1?m:'',s===3?(p>.5?1:0):'',s===4||s===5?k:'',s===0?0:1].join('|'),
    aria:'散佈圖，A 類與 B 類各 '+N/2+' 個模擬資料點，交錯分布在四個角落'+(s>=5?'，底色為 '+(k+1)+' 棵樹的投票結果':''),
    auxAria:s<=2?'決策樹的結構圖，目前有 '+Math.min(D.nSplit,m)+' 個切分':s<=4?'已種好的 '+(k+1)+' 棵樹各自的分類區域小圖':'測試正確率折線圖，'+(k+1)+' 棵樹時為 '+fmt(D.acc[k]*100,1)+'%，單一棵樹為 '+fmt(D.sAcc*100,1)+'%'};
},
caption(s,p,E){
  const{fmt}=E,{T}=D,k=s===3?0:curTree(p,T),fa=D.acc[T-1]*100,sa=D.sAcc*100;
  switch(s){
  case 0:return['第 1 章　模擬資料','<p>兩類的點交錯分布在四個角落：左上和右下是 A 類，左下和右上是 B 類。這種資料用一條直線怎麼畫都分不開。這時候可以改用「一連串是非題」來分，這就是決策樹。</p>'];
  case 1:{const m=Math.min(D.nSplit,Math.floor(p*1.08*(D.nSplit+1)));return['第 2 章　一棵決策樹：每次問一個是非題','<p>決策樹每次問一個是非題，例如「x₁ 小於 4.8 嗎？」，把點切成兩堆。它會挑切完之後兩堆最「純」的問法，也就是每一堆裡幾乎都是同一類。切完再對每一堆繼續問，像玩二十個問題。右圖是這棵樹的樣子，左圖的底色是每一塊區域猜的類別。</p><div class="formula">目前切了 <span class="hl">'+m+'</span> 刀，共 '+D.nSplit+' 刀</div>']}
  case 2:return['第 2 章　一棵樹的問題','<p>這棵樹在 200 個沒看過的測試點上，正確率是 <span class="hl num">'+fmt(sa,1)+'%</span>。單一棵樹的邊界是方方正正的階梯，而且很敏感：資料只要換幾個點，切法可能整個不同。樹切得越細，越容易把雜訊也當成規律記下來，這就是過度擬合。'+(sa<65?'這份資料四個角落交錯，第一刀怎麼切都切不乾淨，後面的切法跟著受影響，所以這棵樹的成績特別差。':'')+'</p>'];
  case 3:return['第 3 章　讓每棵樹看到不一樣的資料','<p>隨機森林的做法是種很多棵樹，但故意讓每棵樹都不太一樣。第一招：每棵樹從原始的 '+N+' 個點「抽出後放回」抽 '+N+' 次。有些點被抽到好幾次（圖上比較大），有些完全沒抽到（變淡）。第二招：每次切的時候，只准從隨機指定的一個特徵裡找切法。'+(p>.5?'底色是第 1 棵樹切出來的結果。':'')+'</p>'];
  case 4:return['第 3 章　一棵一棵種下去','<p>因為看到的資料和能用的特徵都不同，每棵樹切出來的區域都不一樣。右邊的小圖是目前種好的每一棵樹。單看任何一棵都不算準，但它們犯錯的地方各不相同。</p><div class="formula">目前是第 <span class="hl">'+(k+1)+'</span> 棵，共 '+T+' 棵</div>'];
  case 5:return['第 4 章　投票','<p>要判斷某個位置屬於哪一類，就讓每棵樹各投一票，多數決。底色越深表示票數越一面倒，顏色淡的地方是樹們意見分歧的邊界地帶。菱形是一個新的點，右上角的數字是它目前的得票。右圖是樹越種越多時測試正確率的變化，虛線是單一棵樹的成績。</p><div class="formula">已有 <span class="hl">'+(k+1)+'</span> 棵樹投票</div>'];
  default:{const d=fa-sa,t=d>1?'一群各有偏差的樹合起來，比單獨一棵更準也更穩。':d<-1?'這份資料上單一棵樹剛好比較好。森林的優勢是穩定，不保證每次都贏；可以增加樹的數量或重新產生資料再比較。':'這份資料上兩者差不多。森林的優勢主要是穩定：換一批資料，它的成績不會像單一棵樹那樣大起大落。';
    return['第 5 章　結果','<p>'+T+' 棵樹投票的測試正確率是 <span class="hl num">'+fmt(fa,1)+'%</span>，單一棵樹是 <span class="num">'+fmt(sa,1)+'%</span>。'+t+'森林的邊界也比單一棵樹的階梯來得平滑。</p>']}
  }
},
side(s,p,E){E.side.hidden=true},
article:`
<h2>先認識決策樹</h2>
<div class="plain"><p><b class="t">白話說</b>　決策樹就是一連串的是非題。從最上面開始，每回答一題就往左或往右走，走到底就得到答案。</p><p>像醫院的檢傷分類：「有發燒嗎？」有的話再問「超過 39 度嗎？」，一路問下去決定掛哪一科。決策樹讓電腦自己從資料裡找出該問哪些問題、照什麼順序問。</p></div>
<h3>它怎麼決定要問什麼</h3>
<p>每一步，電腦會把所有可能的問法都試一遍（每個特徵、每個切點），挑出切完之後兩堆最「純」的那一個。純的意思是一堆裡幾乎都是同一類。衡量混亂程度常用的指標叫做吉尼不純度（Gini）：</p>
<div class="eq">Gini = 1 − (A 類的比例)² − (B 類的比例)²</div>
<ul>
  <li>一堆裡全部是同一類：Gini = 0，最純。</li>
  <li>兩類各佔一半：Gini = 0.5，最混亂。</li>
  <li>電腦挑的就是讓切完後兩堆的 Gini（依人數加權平均）最低的問法。</li>
</ul>

<h3>切點的數字是怎麼算出來的</h3>
<p>「x₁ 小於 4.8 嗎？」裡的 4.8 不是套公式算出來的，而是把所有可能的切法都試一遍後挑出來的。步驟有三個：</p>
<ol>
  <li><b>列出候選切點</b>：把某個特徵的值由小到大排好，每兩個相鄰的值取中間點，就是一個候選。</li>
  <li><b>對每個候選算切完有多亂</b>：切完會有左右兩堆，各算一次 Gini，再依人數加權平均。</li>
  <li><b>選加權 Gini 最低的那一個</b>：每個特徵都做一輪，最後挑所有特徵、所有候選裡最低的，就是這一次要問的問題。</li>
</ol>
<p>用 6 個點實際算一次。把 x₁ 排序後是：</p>
<div class="cmp"><table>
  <tbody>
    <tr><td>x₁</td><td class="num">2</td><td class="num">3</td><td class="num">4.5</td><td class="num">5.1</td><td class="num">7</td><td class="num">8</td></tr>
    <tr><td>類別</td><td>A</td><td>A</td><td>A</td><td>B</td><td>B</td><td>A</td></tr>
  </tbody>
</table></div>
<p>相鄰兩值的中間點有 5 個，每個都算一次：</p>
<div class="cmp"><table>
  <thead><tr><th>候選切點</th><th>左邊（小於）</th><th>右邊（大於等於）</th><th>加權 Gini</th></tr></thead>
  <tbody>
    <tr><td class="num">2.5</td><td>A</td><td>A A B B A</td><td class="num">0.400</td></tr>
    <tr><td class="num">3.75</td><td>A A</td><td>A B B A</td><td class="num">0.333</td></tr>
    <tr><td class="num">4.8</td><td><b>A A A</b></td><td><b>B B A</b></td><td class="num"><b>0.222（最低）</b></td></tr>
    <tr><td class="num">6.05</td><td>A A A B</td><td>B A</td><td class="num">0.417</td></tr>
    <tr><td class="num">7.5</td><td>A A A B B</td><td>A</td><td class="num">0.400</td></tr>
  </tbody>
</table></div>
<p>以切點 4.8 為例：</p>
<div class="eq">左邊 3 個全是 A：Gini = 0<br>右邊 2 個 B、1 個 A：Gini = 1 − (1/3)² − (2/3)² ≈ 0.444<br>加權平均 = (3/6) × 0 + (3/6) × 0.444 ≈ 0.222</div>
<ul>
  <li>五個候選裡 4.8 最低，所以這一步問的就是「x₁ 小於 4.8 嗎？」。切之前整堆的 Gini 是 0.444，切完降到 0.222，表示這一刀確實讓資料變純了。</li>
  <li>4.8 這個數字本身沒有特別意義，它只是 4.5 和 5.1 的中間點。切在這兩個值之間的任何位置，分出來的兩堆都一樣，取中間是慣例。</li>
  <li>切完之後，左右兩堆各自重複同樣的流程，直到某一堆已經全是同一類，或達到設定的最大深度為止。</li>
</ul>

<h2>隨機森林是什麼</h2>
<div class="plain"><p><b class="t">白話說</b>　問一個人的意見可能有偏見，問一百個背景不同的人再多數決，通常比較可靠。隨機森林就是種很多棵各自不同的決策樹，讓它們投票。</p><p>關鍵在「各自不同」。如果一百個人都讀同一份報紙、想法一模一樣，問一百個和問一個沒有差別。所以隨機森林刻意讓每棵樹看到的資料和能用的特徵都不一樣。</p></div>
<h3>兩種「隨機」</h3>
<div class="cards">
  <div class="card"><h3>隨機抽資料</h3><small>Bootstrap，抽出後放回</small><p>每棵樹從原始資料抽出和原本一樣多的筆數，但每抽一筆就放回去，所以同一筆可能被抽到好幾次，也有大約三分之一的資料完全沒被抽到。每棵樹因此看到一份略有不同的資料。</p></div>
  <div class="card"><h3>隨機選特徵</h3><small>每次切分只看一部分特徵</small><p>每次要切的時候，不准看全部特徵，只能從隨機挑出的幾個裡面選。這樣可以避免每棵樹都被同一個最強的特徵主導，長得太像。</p></div>
  <div class="card"><h3>投票</h3><small>分類用多數決，迴歸用平均</small><p>每棵樹各自給出答案。分類問題取票數最多的類別；如果是猜數字（迴歸），就取所有樹答案的平均。</p></div>
  <div class="card"><h3>為什麼有效</h3><p>每棵樹都有自己的錯誤，但錯的地方不一樣。投票時這些各自的錯誤會互相抵消，留下大家都同意的部分。樹越多結果越穩定，到一定數量後再增加就幫助有限。</p></div>
</div>
<h3>額外的好處</h3>
<ul>
  <li><b>特徵重要性</b>：統計每個特徵在所有樹裡被拿來切分的次數和效果，可以知道哪些特徵對判斷最有幫助。</li>
  <li><b>袋外估計</b>：每棵樹都有約三分之一的資料沒看過，可以拿這些資料來考它，不必另外留測試資料就能估計準確度。</li>
  <li><b>不需要標準化</b>：樹只問「大於或小於某個值」，特徵的尺度大小不影響結果。</li>
</ul>
<h3>使用時機與限制</h3>
<div class="cmp"><table>
  <thead><tr><th>情況</th><th>說明</th></tr></thead>
  <tbody>
    <tr><td>適合</td><td>表格型資料（一列一筆、一欄一個特徵）；特徵和答案之間的關係不是直線；想要不太需要調整參數就有不錯的結果。常被當作第一個嘗試的模型。</td></tr>
    <tr><td>主要參數</td><td>樹的數量（越多越穩，但越慢）、每棵樹的最大深度、每次切分可以看幾個特徵。</td></tr>
    <tr><td>缺點</td><td>幾百棵樹合起來很難解釋「為什麼這樣判斷」，不像單一棵樹可以直接畫出來看；模型比較大，預測速度比單一棵樹慢。</td></tr>
    <tr><td>不適合</td><td>圖片、聲音、文字這類原始資料，通常改用神經網路；需要預測超出訓練資料範圍的數值時，樹只會給出它見過的範圍內的答案。</td></tr>
  </tbody>
</table></div>

<h2>應用範例</h2>
<div class="cards">
  <div class="card"><h3>信用風險評估</h3><small>特徵：收入、負債、繳款紀錄、工作年資</small><p>依申請人的資料判斷違約風險高或低。特徵種類多、有數字也有類別，正是樹模型擅長處理的表格資料。</p></div>
  <div class="card"><h3>顧客流失預測</h3><small>特徵：使用頻率、客訴次數、合約剩餘天數</small><p>預測哪些顧客可能不再續約，並用特徵重要性找出最能預告流失的徵兆，讓業務提早關心。</p></div>
  <div class="card"><h3>設備故障預警</h3><small>特徵：溫度、震動、電流、運轉時數</small><p>依感測器讀數判斷機器在未來一段時間內會不會故障，安排預防性維修。</p></div>
  <div class="card"><h3>農作物或土地分類</h3><small>特徵：衛星影像各波段的數值</small><p>依每個位置在不同波段的反射強度，判斷是水田、森林、建築或水體。遙測領域長期使用隨機森林。</p></div>
</div>`
});
})();
