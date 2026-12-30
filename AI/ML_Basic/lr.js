// 單元 1：線性迴歸。用公式算斜率 a，再用 SSE/MSE 與梯度下降找截距 b。
(()=>{
const N=8,K=10;let D={},E0=null;
const mse=b=>D.mseMin+(b-D.bs)*(b-D.bs),grad=b=>2*(b-D.bs);
function gdPos(E,p){const q=p*K,k=Math.min(K-1,Math.floor(q)),f=q-k;return{k,f,b:E.lerp(D.gd[k],D.gd[k+1],E.ease(E.clamp((f-0.4)/0.6))),shown:Math.min(K,Math.floor(q+0.001))}}
function bAt(E,s,p){
  if(s<4)return null;if(s===4)return D.bLo;if(s===5)return E.lerp(D.bLo,D.bHi,p);
  if(s===6)return E.lerp(D.bHi,D.bs,E.ease(E.clamp(p*1.6)));if(s===7)return D.b0;
  if(s===8)return gdPos(E,p).b;if(s===9)return D.gd[K];return D.bs;
}
function predict(){
  if(!E0)return;const $=E0.$,fmt=E0.fmt,el=$('px');if(!el||D.a===undefined)return;const v=parseFloat(el.value);
  if(!Number.isFinite(v)){$('py').textContent='—';$('pnote').textContent='請輸入一個數字';return}
  E0.state.px=v;$('py').textContent=fmt(D.a*v+D.bs);
  $('pnote').textContent=v<1||v>N?'這個 x 超出資料範圍 1 到 '+N+'，屬於外推，可信度較低。':'（y = '+fmt(D.a)+' × '+v+(D.bs<0?' − ':' + ')+fmt(Math.abs(D.bs))+'）';
}

ML.register({
id:'linear-regression',title:'線性迴歸：找斜率與截距',
lede:'模型是 y = ax + b。先用公式算出斜率 a，再用 SSE、MSE 與梯度下降找出截距 b。',
chapters:['1 模擬資料','2 公式算斜率 a','3 SSE／MSE 找 b','4 梯度下降找 b','5 結果'],
tiles:['斜率 a','截距 b','SSE 誤差平方和','MSE 均方誤差'],
legend:'<span><i class="sw dot" style="background:var(--point)"></i>模擬資料點</span><span><i class="sw ln" style="background:var(--line)"></i>目前的直線</span><span><i class="sw bar" style="background:var(--resid)"></i>殘差（點到線的垂直距離）</span>',
auxLegend:'<span><i class="sw ln" style="background:var(--line)"></i>每個 b 對應的 MSE</span><span><i class="sw dot" style="background:var(--gd)"></i>梯度下降的位置</span>',
params:[{id:'eta',label:'學習率 η',def:0.3,jump:7,options:[[0.1,'0.1（走得慢）'],[0.3,'0.3（適中）'],[0.9,'0.9（來回跳）'],[1.05,'1.05（發散）']]}],
mount(E){E0=E;const el=E.$('px');el.value=String(E.state.px);el.oninput=predict},
build(E){
  E0=E;const r=E.rng(E.seed),xs=[],ys=[];
  for(let i=1;i<=N;i++){xs.push(i);ys.push(Math.round((2*i+1+r.g())*10)/10)}
  const xm=xs.reduce((s,v)=>s+v,0)/N,ym=ys.reduce((s,v)=>s+v,0)/N;
  const dx=xs.map(x=>x-xm),dy=ys.map(y=>y-ym),pxy=dx.map((v,i)=>v*dy[i]),pxx=dx.map(v=>v*v);
  const Sxy=pxy.reduce((s,v)=>s+v,0),Sxx=pxx.reduce((s,v)=>s+v,0),a=Sxy/Sxx,bs=ym-a*xm;
  const mseMin=xs.reduce((s,x,i)=>s+Math.pow(ys[i]-a*x-bs,2),0)/N;
  D={xs,ys,xm,ym,dx,dy,pxy,pxx,Sxy,Sxx,a,bs,mseMin,b0:Math.ceil(bs-4),bLo:bs-4.5,bHi:bs+4.5,yMax:Math.ceil((Math.max(...ys)+3)/4)*4,eta:E.param('eta')};
  const g=[D.b0];for(let k=0;k<K;k++)g.push(g[k]-D.eta*grad(g[k]));D.gd=g;
  const $=E.$;if($('xS')){$('xS').textContent=E.fmt(mseMin*N,3);$('xM').textContent=E.fmt(mseMin,3);$('xR').textContent=E.fmt(Math.sqrt(mseMin),3)}
  if($('bTable')){
    const f=E.fmt,rs=b=>xs.reduce((s,x,i)=>s+ys[i]-a*x-b,0);
    $('bTable').innerHTML=[-2,-1,0,1,2].map(k=>{const b=bs+k;return'<tr><td class="num">'+f(b)+'</td><td>'+(k<0?'太低':k>0?'太高':'剛好（碗底）')+'</td><td class="num">'+f(rs(b))+'</td><td class="num">'+f(mse(b)*N)+'</td><td class="num">'+f(mse(b))+'</td></tr>'}).join('');
    const gM=grad(D.b0),gS=gM*N,nM=D.b0-.3*gM,nS=D.b0-.3*gS;
    $('gB0').textContent=f(D.b0,0);
    $('gdCmp').innerHTML='<tr><td>MSE</td><td class="num">'+f(gM)+'</td><td class="num">'+f(-.3*gM)+'</td><td class="num">'+f(nM)+'</td><td>離碗底 '+f(bs)+' 還差 '+f(Math.abs(nM-bs))+'，比原本的 '+f(Math.abs(D.b0-bs))+' 近</td></tr><tr><td>SSE</td><td class="num">'+f(gS)+'</td><td class="num">'+f(-.3*gS)+'</td><td class="num">'+f(nS)+'</td><td>直接跨過碗底，離碗底 '+f(Math.abs(nS-bs))+'，比原本還遠，之後會越跳越遠</td></tr>';
  }
  predict();
  return[5000,4500,12000,7000,6000,9000,5000,6500,15000,6000,6000].map((dur,i)=>({dur,ch:[0,1,1,1,2,2,2,3,3,3,4][i]}));
},
aux:s=>s>=4,
draw(s,p,E){
  const{fmt,clamp,ease,lerp,C}=E,b=bAt(E,s,p);
  {const{g,w,h}=E.P,F=E.axes(g,w,h,[0,N+1],[-4,D.yMax],1,4,'x','y',C),{px,py}=F;
  F.clip();
  if(s===2||s===3){const cur=s===2?Math.min(N-1,Math.floor(p*N)):N-1,fade=s===3?1-clamp(p*2.5):1;
    for(let i=0;i<=cur;i++){const col=D.pxy[i]>=0?C.point:C.line,x0=px(D.xm),y0=py(D.ym),x1=px(D.xs[i]),y1=py(D.ys[i]);
      g.fillStyle=col;g.globalAlpha=(s===2&&i===cur?.3:.1)*fade;g.fillRect(Math.min(x0,x1),Math.min(y0,y1),Math.abs(x1-x0),Math.abs(y1-y0));
      g.globalAlpha=(s===2&&i===cur?.9:.3)*fade;g.strokeStyle=col;g.lineWidth=1;g.strokeRect(Math.min(x0,x1),Math.min(y0,y1),Math.abs(x1-x0),Math.abs(y1-y0))}g.globalAlpha=1}
  if(s>=1&&s<=3){g.globalAlpha=s===1?clamp(p*2.5):1;g.strokeStyle=C.muted;g.setLineDash([6,5]);g.lineWidth=1.2;
    g.beginPath();g.moveTo(px(D.xm),py(-4));g.lineTo(px(D.xm),py(D.yMax));g.moveTo(px(0),py(D.ym));g.lineTo(px(N+1),py(D.ym));g.stroke();g.setLineDash([]);
    g.fillStyle=C.muted;g.font='13px "Noto Sans TC", sans-serif';g.textAlign='left';g.textBaseline='bottom';g.fillText('x̄ = '+fmt(D.xm,1),px(D.xm)+6,py(-4)-6);g.fillText('ȳ = '+fmt(D.ym),px(0)+6,py(D.ym)-5);g.globalAlpha=1}
  if(s===10){g.strokeStyle=C.muted;g.setLineDash([3,5]);g.lineWidth=1.5;g.beginPath();g.moveTo(px(0),py(1));g.lineTo(px(N+1),py(2*(N+1)+1));g.stroke();g.setLineDash([]);
    g.fillStyle=C.muted;g.font='13px "Noto Sans TC", sans-serif';g.textAlign='left';g.textBaseline='top';g.fillText('y = 2x + 1',px(1.2),py(2*1.2+1)+12)}
  if(s>=4&&b!==null){g.globalAlpha=s===4?clamp(p*2):1;g.strokeStyle=C.resid;g.lineWidth=2;
    for(let i=0;i<N;i++){g.beginPath();g.moveTo(px(D.xs[i]),py(D.ys[i]));g.lineTo(px(D.xs[i]),py(D.a*D.xs[i]+b));g.stroke()}g.globalAlpha=1}
  if(s>=3){let sl=D.a,ic=b;if(s===3){sl=D.a*ease(clamp(p*1.4));ic=D.ym-sl*D.xm}
    g.strokeStyle=C.line;g.lineWidth=2.5;g.lineCap='round';g.beginPath();g.moveTo(px(0),py(ic));g.lineTo(px(N+1),py(sl*(N+1)+ic));g.stroke()}
  const cnt=s===0?Math.ceil(p*1.15*N-1e-9):N,cur=s===2?Math.min(N-1,Math.floor(p*N)):-1;
  for(let i=0;i<Math.min(N,cnt);i++){const pop=s===0?clamp(p*1.15*N-i):1;E.mark(g,0,px(D.xs[i]),py(D.ys[i]),5.5*(.4+.6*pop),C.point,C);
    if(i===cur){g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.arc(px(D.xs[i]),py(D.ys[i]),9.5,0,7);g.stroke()}}
  if(s>=1&&s<=3){g.globalAlpha=s===1?clamp(p*2.5):1;E.mark(g,2,px(D.xm),py(D.ym),5.5,C.ink,C);g.globalAlpha=1}
  g.restore();}
  if(E.A){const{g,w,h}=E.A,yTop=Math.ceil((D.mseMin+20.25)/5)*5,F=E.axes(g,w,h,[D.bLo,D.bHi],[0,yTop],1,5,'截距 b','MSE',C),{px,py}=F;
  F.clip();
  const upto=s===4?D.bLo:s===5?b:D.bHi;
  if(upto>D.bLo){g.strokeStyle=C.line;g.lineWidth=2.5;g.lineJoin='round';g.beginPath();for(let i=0;i<=120;i++){const v=lerp(D.bLo,upto,i/120);i?g.lineTo(px(v),py(mse(v))):g.moveTo(px(v),py(mse(v)))}g.stroke()}
  if(s>=6){g.globalAlpha=s===6?clamp(p*1.6-.6):1;g.strokeStyle=C.muted;g.setLineDash([6,5]);g.lineWidth=1.2;g.beginPath();g.moveTo(px(D.bs),py(0));g.lineTo(px(D.bs),py(yTop));g.stroke();g.setLineDash([]);
    g.fillStyle=C.muted;g.font='13px "Noto Sans TC", sans-serif';g.textAlign='left';g.textBaseline='top';g.fillText('碗底 b = '+fmt(D.bs),px(D.bs)+6,py(yTop)+4);g.globalAlpha=1}
  if(s>=7&&s<=9){const upK=s===7?0:s===8?gdPos(E,p).shown:K;
    g.strokeStyle=C.gd;g.lineWidth=1.2;g.globalAlpha=.7;g.beginPath();for(let k=0;k<=upK;k++){const X=px(D.gd[k]),Y=py(mse(D.gd[k]));k?g.lineTo(X,Y):g.moveTo(X,Y)}if(s===8)g.lineTo(px(b),py(mse(b)));g.stroke();g.globalAlpha=1;
    for(let k=0;k<=upK;k++){g.fillStyle=C.gd;g.globalAlpha=.55;g.beginPath();g.arc(px(D.gd[k]),py(mse(D.gd[k])),3.5,0,7);g.fill()}g.globalAlpha=1;
    if(s!==9){const m=grad(b),y0=mse(b),hw=1.1/Math.sqrt(1+m*m/9)+.25;g.strokeStyle=C.gd;g.lineWidth=2;g.beginPath();g.moveTo(px(b-hw),py(y0-m*hw));g.lineTo(px(b+hw),py(y0+m*hw));g.stroke()}}
  if(b!==null)E.mark(g,0,px(b),py(mse(b)),7,s>=7&&s<=9?C.gd:C.line,C);
  g.restore();}
  const cnt=s===0?Math.min(N,Math.ceil(p*1.15*N-1e-9)):N,cur=s===2?Math.min(N-1,Math.floor(p*N)):-1,gk=s===8?gdPos(E,p):null;
  return{tiles:[s>3||(s===3&&p>.5)?fmt(D.a):'—',b===null?'—':fmt(b),b===null?'—':fmt(mse(b)*N),b===null?'—':fmt(mse(b))],
    key:[cnt,cur,s===3&&p>.15,gk?gk.k+'/'+gk.shown:''].join('|'),
    aria:'資料散佈圖，'+N+' 個模擬資料點，平均點 ('+fmt(D.xm,1)+', '+fmt(D.ym)+')'+(s>=4?'，直線斜率 '+fmt(D.a)+'，最佳截距 '+fmt(D.bs):''),
    auxAria:'MSE 隨截距 b 變化的碗狀曲線，最低點在 b = '+fmt(D.bs)+'，MSE = '+fmt(D.mseMin,3)};
},
caption(s,p,E){
  const{fmt,frac}=E,a=fmt(D.a),bs=fmt(D.bs),e=D.eta;
  switch(s){
  case 0:return['第 1 章　模擬資料','<p>我們先假裝不知道答案。這 '+N+' 個點是用 y = 2x + 1 加上隨機雜訊產生的，目標是只靠這些點，把斜率 a 和截距 b 找回來。</p>'];
  case 1:return['第 2 章　用公式算斜率：先算平均','<p>把所有 x 加起來除以 '+N+'，y 也一樣。兩條虛線的交點是這群點的中心位置，等一下要找的直線一定會穿過這裡。</p><div class="formula">x̄ = '+fmt(D.xm,1)+'　　ȳ = '+fmt(D.ym)+'</div>'];
  case 2:{const i=Math.min(N-1,Math.floor(p*N));return['第 2 章　逐點算出離平均多遠','<p>每個點都問兩件事：它比中心偏右還是偏左多少（x − x̄），偏上還是偏下多少（y − ȳ）。兩個數字相乘就是圖上長方形的面積。點在右上或左下時面積算正的，表示 x 大的時候 y 也大。</p><div class="formula">第 '+(i+1)+' 點：('+fmt(D.dx[i],1)+') × ('+fmt(D.dy[i])+') = <span class="hl">'+fmt(D.pxy[i])+'</span>　　('+fmt(D.dx[i],1)+')² = '+fmt(D.pxx[i])+'</div>']}
  case 3:return['第 2 章　斜率公式','<p>把表格最後兩欄的合計相除就是斜率。它的意思是：x 每往右走 1 格，y 平均會往上走幾格。</p><div class="formula">a = '+frac('Σ(x − x̄)(y − ȳ)','Σ(x − x̄)²')+' = '+frac(fmt(D.Sxy),fmt(D.Sxx))+' = <span class="hl">'+a+'</span></div>'];
  case 4:return['第 3 章　用 SSE 和 MSE 衡量 b 好不好','<p>斜率固定為 '+a+'，直線是 y = '+a+'x + b。線有多斜已經確定，只差要放多高，這個高度就是 b。先隨便放一個高度，灰色線段是每個點離線多遠，叫做殘差 e。全部平方後加起來是 SSE，再除以點數是 MSE。數字越大，表示線放得越不準。</p><div class="formula">e = y − (ax + b)　　SSE = Σe²　　MSE = '+frac('SSE','n')+'</div>'];
  case 5:return['第 3 章　把 b 從小到大掃一遍','<p>把直線從很低慢慢往上移，每移一點就重算一次 MSE，記在右圖上，會畫出一個碗的形狀。線放太低或太高，灰色線段都變長，MSE 就變大；放得剛好時 MSE 最小。</p>'];
  case 6:return['第 3 章　碗底就是最適合的 b','<p>MSE 最小的位置在 b ≈ <span class="hl">'+bs+'</span>，此時 MSE = '+fmt(D.mseMin,3)+'、SSE = '+fmt(D.mseMin*N,3)+'。SSE 只是 MSE 乘上 '+N+'，兩條曲線的碗底在同一個 b。</p>'];
  case 7:return['第 4 章　梯度下降：只看腳下的坡度','<p>剛才是把每個 b 都試一遍，比較費工。梯度下降像蒙著眼睛下山：先感覺腳下往哪邊傾斜、有多陡（這就是梯度），再往低的方向跨一步，一直重複到走不下去。從 b = '+fmt(D.b0,0)+' 出發，學習率 η = '+e+'，它決定每一步跨多大。</p><div class="formula">梯度 = '+frac('dMSE','db')+' = −'+frac('2','n')+'Σ(y − ax − b)　　<span class="hg">b ← b − η × 梯度</span></div>'];
  case 8:{const t=e>1?'步伐太大了。每一步都跨過碗底跳到對面，而且一次比一次跳得更高，離答案越來越遠。這種情況叫做發散。':e>0.5?'步伐偏大。每一步都跨過碗底跳到對面，在兩邊來回跳，不過一次比一次跳得低，最後還是會停在碗底。':'現在站在碗的左邊，往右是下坡，所以 b 往右變大。越靠近碗底坡越平，跨出去的步伐也跟著變小，最後停在碗底附近。';
    const g=gdPos(E,p),bk=D.gd[g.k];return['第 4 章　一步一步往下走','<p>'+t+'</p><div class="formula">第 '+(g.k+1)+' 步：b = '+fmt(bk,3)+' − '+e+' × ('+fmt(grad(bk),3)+') = <span class="hg">'+fmt(D.gd[g.k+1],3)+'</span></div>']}
  case 9:{const d=Math.abs(D.gd[K]-D.bs);const t=e>1?'這個學習率讓結果發散，梯度下降沒有找到答案。把 η 調到 1 以下再試一次。':d<0.01?'兩種方法得到同一個答案。':'還差 '+fmt(d)+'，沒走到碗底，因為步伐太小。多走幾步或把 η 調大一點就會更接近。';
    return['第 4 章　和公式解對照','<p>梯度下降走了 '+K+' 步得到 b = '+fmt(D.gd[K],3)+'。截距其實也能直接算：直線一定穿過中心點，把中心點代進去就能解出 b。'+t+'</p><div class="formula">b = ȳ − a·x̄ = '+fmt(D.ym)+' − '+a+' × '+fmt(D.xm,1)+' = <span class="hl">'+bs+'</span></div>']}
  default:return['第 5 章　結果','<p>找到的直線是 <span class="hl num">y = '+a+'x '+(D.bs<0?'− ':'+ ')+fmt(Math.abs(D.bs))+'</span>。虛線是產生資料時用的 y = 2x + 1。因為資料有雜訊，而且只有 '+N+' 個點，估計值會和真實值差一點；點越多會越接近。</p>'];
  }
},
side(s,p,E){
  const{fmt}=E,vis=on=>' style="visibility:'+(on?'visible':'hidden')+'"';
  if(s<=3){
    const cnt=s===0?Math.min(N,Math.ceil(p*1.15*N-1e-9)):N,cur=s===2?Math.min(N-1,Math.floor(p*N)):-1;
    let h='<h3>計算表</h3><table><thead><tr><th>x</th><th>y</th><th>x − x̄</th><th>y − ȳ</th><th>兩者相乘</th><th>(x − x̄)²</th></tr></thead><tbody>';
    for(let i=0;i<N;i++){const a=vis(i<cnt),d=vis(s>=3||(s===2&&i<=cur));h+='<tr'+(i===cur?' class="cur"':'')+'><td'+a+'>'+D.xs[i]+'</td><td'+a+'>'+fmt(D.ys[i],1)+'</td><td'+d+'>'+fmt(D.dx[i],1)+'</td><td'+d+'>'+fmt(D.dy[i])+'</td><td'+d+'>'+fmt(D.pxy[i])+'</td><td'+d+'>'+fmt(D.pxx[i])+'</td></tr>'}
    h+='</tbody><tfoot><tr'+vis(s>=1)+'><td>x̄ = '+fmt(D.xm,1)+'</td><td>ȳ = '+fmt(D.ym)+'</td><td class="lab" colspan="4">← 平均</td></tr><tr class="sum"'+vis(s===3&&p>.15)+'><td class="lab" colspan="4">合計</td><td>'+fmt(D.Sxy)+'</td><td>'+fmt(D.Sxx)+'</td></tr></tfoot></table>';
    E.side.innerHTML=h;E.side.hidden=false;
  }else if(s>=7&&s<=9){
    const up=s===7?0:s===8?gdPos(E,p).shown:K;
    let h='<h3>梯度下降紀錄</h3><table><thead><tr><th>第幾步</th><th>b</th><th>梯度</th><th>MSE</th></tr></thead><tbody>';
    for(let k=0;k<=K;k++)h+='<tr'+(s===8&&k===up?' class="cur"':'')+vis(k<=up)+'><td>'+k+'</td><td>'+fmt(D.gd[k],3)+'</td><td>'+fmt(grad(D.gd[k]),3)+'</td><td>'+fmt(mse(D.gd[k]),3)+'</td></tr>';
    E.side.innerHTML=h+'</tbody></table>';E.side.hidden=false;
  }else E.side.hidden=true;
},
article:`
<h2>線性迴歸模型是什麼</h2>
<div class="plain"><p><b class="t">白話說</b>　在一堆散開的點中間，畫一條最貼近所有點的直線，之後就拿這條線來猜還沒看過的答案。</p><p>就像看了幾間房子的坪數和價格後，心裡會有個大概的行情：「這一帶大約每坪多少錢」。線性迴歸做的就是把這個「大概的行情」算成一條明確的直線。</p></div>
<p>x 是已經知道的數字，y 是想猜的數字。例如知道坪數（x），想猜房價（y）。課本把 x 叫做自變數，y 叫做應變數。真實的點不會剛好排成一直線，所以式子最後多寫一項誤差，代表線沒對準的部分：</p>
<div class="eq">y = a·x + b + 誤差</div>
<ul>
  <li><b>斜率 a</b>：線有多斜。x 每增加 1，y 平均跟著變多少。a 是正的，線往右上走；a 是負的，線往右下走。</li>
  <li><b>截距 b</b>：線放多高。也就是 x 等於 0 時，線上對應的 y 值。</li>
  <li><b>誤差</b>：點和線之間的落差。可能是量得不準，也可能是還有別的原因在影響 y。</li>
</ul>
<h3>建立模型的流程</h3>
<ol>
  <li>收集成對的資料 (x, y)，先畫散佈圖看看是否大致呈直線。</li>
  <li>決定怎麼替一條線打分數，看它離這些點有多遠。這個分數叫做損失函數，常用 SSE 或 MSE，分數越低越好。</li>
  <li>找出分數最低的那條線，也就是最好的 a 和 b。可以用公式一次算出來，也可以用梯度下降一步一步試。上面的動畫兩種都示範了。</li>
  <li>拿這條線去猜新的 y，再回頭看看每個點離線的距離是不是都不大。</li>
</ol>
<div class="try">
  <label for="px">用動畫找到的直線預測：x =</label>
  <input type="number" id="px" value="10" step="0.5">
  <span class="num">→　y ≈ <b id="py">—</b></span>
  <small id="pnote" style="color:var(--muted)"></small>
</div>
<h3>使用時要注意</h3>
<ul>
  <li>點的排列要大致是直的。如果點排成彎彎的曲線，硬畫一條直線，一定有些地方猜太高、有些地方猜太低。</li>
  <li>不要猜得太遠。資料的 x 只有 1 到 8，就不要拿這條線去猜 x = 100 的情況。這種超出範圍的猜測叫做外推。</li>
  <li>特別離譜的點影響很大。因為距離會被平方，一個離很遠的點就足以把整條線拉歪。這種點叫做離群值。</li>
  <li>線畫得準，不代表 x 造成 y。冰淇淋銷量和溺水人數會一起上升，其實兩者都是因為天氣熱。</li>
</ul>

<h2>SSE 和 MSE 是什麼，什麼時候用</h2>
<p>兩者都在回答同一個問題：這條直線離資料點有多遠。先算每個點的殘差 e，也就是實際值減掉直線的預測值，再把殘差平方。</p>
<div class="eq">殘差 e = 實際的 y − 直線預測的 y = y − (a·x + b)</div>
<p>殘差為正表示點在直線上方，為負表示在下方。接下來的三個指標，都是把所有點的殘差整理成一個數字，只是整理的方式不同。</p>
<h3>原理：SSE 是一個會跟著直線改變的分數</h3>
<p>資料點是固定的，會動的是直線。直線由 a 和 b 決定，所以只要 a 或 b 一改，每個點的殘差都跟著變，SSE 也跟著變。換句話說，SSE 不是一個固定的數字，而是「給我一組 a、b，我告訴你這條線有多不準」的計算規則：</p>
<div class="eq">SSE(a, b) = Σ ( y − (a·x + b) )²</div>
<p>最小平方法的原理只有一句話：<b>在所有可能的直線裡，SSE 最小的那一條就是最好的線。</b>找 a 和 b，就是在找讓這個分數最低的位置。</p>
<h3>SSE 和 b 的關係</h3>
<p>先把斜率固定在算好的 a，只改 b。b 變大，整條線往上平移；b 變小，整條線往下平移。用動畫這份資料實際試五個 b：</p>
<div class="cmp"><table>
  <thead><tr><th>b</th><th>直線的位置</th><th>殘差的總和</th><th>SSE</th><th>MSE</th></tr></thead>
  <tbody id="bTable"></tbody>
</table></div>
<ul>
  <li><b>b 太小</b>：線放得太低，點幾乎都在線的上方，殘差大多是正的，平方後加起來很大。</li>
  <li><b>b 太大</b>：線放得太高，點幾乎都在線的下方，殘差大多是負的，平方後一樣很大。</li>
  <li><b>b 剛好</b>：線上方和下方的殘差互相抵消，總和等於 0，這時 SSE 最小。</li>
</ul>
<p>把每個 b 對應的 SSE 畫出來，就是動畫第 3 章那個碗。碗底的條件「殘差總和等於 0」整理之後，正好就是截距的公式：</p>
<div class="eq">Σ ( y − a·x − b ) = 0　　→　　b = ȳ − a·x̄</div>
<p>所以公式解和「找 SSE 的碗底」是同一件事：公式是直接算出碗底在哪裡，梯度下降是沿著碗壁一步一步走到碗底。</p>
<div class="cards">
  <div class="card"><h3>SSE 誤差平方和</h3><small>Sum of Squared Errors</small><span class="eqs">SSE = e₁² + e₂² + … + eₙ²</span>
    <p>把每個點的殘差各自平方，再全部加起來。它代表所有點的誤差總量。符號 Σ 就是「全部加起來」的意思，所以也寫成 SSE = Σe²。</p></div>
  <div class="card"><h3>MSE 均方誤差</h3><small>Mean Squared Error</small><span class="eqs">MSE = SSE ÷ n</span>
    <p>把 SSE 除以資料筆數 n，變成平均每一個點分攤到多少平方誤差。資料有 10 筆或 1000 筆都能放在一起比較。</p></div>
  <div class="card"><h3>RMSE 均方根誤差</h3><small>Root Mean Squared Error</small><span class="eqs">RMSE = √MSE</span>
    <p>把 MSE 開根號，抵消掉先前的平方，單位變回和 y 一樣。可以直接讀成預測值平均大約差多少。</p></div>
</div>
<h3>用三個點實際算一次</h3>
<p>假設 y 的單位是萬元，三個點的殘差分別是 +1、−2、+1。</p>
<ol>
  <li>平方：1² = 1，(−2)² = 4，1² = 1。負號消失，差 2 的那一點代價是差 1 的四倍。</li>
  <li>加總：SSE = 1 + 4 + 1 = 6，單位是萬元的平方。</li>
  <li>平均：MSE = 6 ÷ 3 = 2，單位仍是萬元的平方。</li>
  <li>開根號：RMSE = √2 ≈ 1.41 萬元，意思是預測平均大約差 1.41 萬元。</li>
</ol>
<p>如果資料變成 300 個點、每個點的誤差程度都一樣，SSE 會變成 600，但 MSE 還是 2、RMSE 還是 1.41。這就是 SSE 會隨資料量變大、MSE 和 RMSE 不會的原因。</p>
<p>以動畫這份資料的最佳直線為例：<span class="num">SSE = <b id="xS">—</b>，MSE = <b id="xM">—</b>，RMSE = <b id="xR">—</b></span>。</p>
<h3>為什麼要平方</h3>
<ul>
  <li>正負誤差不會互相抵消。直接相加的話，一個 +3 和一個 −3 會變成 0，看起來像完全準確。</li>
  <li>大誤差被加重。差 4 的代價是 16，差 1 的代價只有 1，模型會優先避免離譜的預測。</li>
  <li>平方後畫出來是一個平滑的碗，只有一個最低點，不會有好幾個坑讓人找錯。所以能用公式直接算出碗底，也能用梯度下降一路走到碗底。</li>
</ul>
<h3>為什麼梯度下降通常用 MSE，不用 SSE</h3>
<p>「讓電腦用梯度下降自己學」的意思是：不套公式，而是讓電腦從一個隨便的 b 開始，每次看一下碗壁往哪邊傾斜（梯度），就往低的方向跨一步，重複到碗底。每一步跨多遠由這條規則決定：</p>
<div class="eq">新的 b = 舊的 b − 學習率 η × 梯度</div>
<p>SSE 和 MSE 的碗底在同一個 b，但碗的陡度不同。SSE 是 MSE 的 n 倍，所以它的碗壁也陡 n 倍，梯度大 n 倍，同樣的學習率會跨出 n 倍遠的步伐。用動畫這份資料、同樣從 b = <span class="num" id="gB0">—</span> 出發、學習率同樣是 0.3 來比較：</p>
<div class="cmp"><table>
  <thead><tr><th>用哪個當分數</th><th>梯度</th><th>跨出的步伐</th><th>下一步的 b</th><th>結果</th></tr></thead>
  <tbody id="gdCmp"></tbody>
</table></div>
<p>用 SSE 的話，資料每多一倍，學習率就得跟著縮小一半才不會跨過頭；8 筆資料和 8000 筆資料要用完全不同的設定。MSE 先除以 n，梯度變成「平均每一筆資料的意見」，資料多寡不影響步伐大小，同一個學習率可以一直沿用。這就是梯度下降習慣用 MSE 的原因。兩者最後走到的碗底是同一個 b。</p>
<h3>使用時機</h3>
<p>簡單記法：只有一份資料、想知道哪條線比較好，或要推導公式，看 SSE 就夠了。要比較筆數不同的資料，或要用梯度下降訓練，用 MSE。要向別人說明模型準不準，講 RMSE。</p>
<div class="cmp"><table>
  <thead><tr><th>指標</th><th>特性</th><th>適合的時機</th></tr></thead>
  <tbody>
    <tr><td>SSE</td><td>誤差的總量。資料越多筆，數值自然越大。</td><td>同一份資料上，比較哪一條線比較貼近這些點。算公式解和 R²（這條線解釋了多少 y 的變化）時也會用到它。</td></tr>
    <tr><td>MSE</td><td>平均每一筆的誤差，不受資料筆數影響。</td><td>比較筆數不同的資料，例如拿來學的資料和拿來考試的資料。它也是梯度下降最常用的分數：資料變多時數字不會跟著暴增，每一步該跨多大比較好設定。</td></tr>
    <tr><td>RMSE</td><td>MSE 開根號，單位和 y 一樣。</td><td>向別人報告模型準確度，例如「房價預測平均差 50 萬元」。</td></tr>
  </tbody>
</table></div>
<p>不管選哪一個，找到的直線都一樣。SSE 和 MSE 只差一個固定倍數 n，所以碗底在同一個位置。差別只在數值大小是否方便比較。如果資料裡有很多特別離譜的點，平方會把它們放得太大。這時可以改用 MAE：不平方，只把每個點離線的距離取平均。</p>

<h2>應用範例</h2>
<p>下面的直線除了感測器那一條以外，都是為了說明而編的示意數字，重點是怎麼解讀 a 和 b。</p>
<div class="cards">
  <div class="card"><h3>房價估計</h3><small>x：坪數　y：總價（萬元）</small><span class="eqs">y = 45x + 300</span>
    <p>每多 1 坪，總價平均多 45 萬。30 坪的房子預測為 45 × 30 + 300 = 1650 萬。截距 300 可以想成不管幾坪都有的基本價，例如地段的價值。</p></div>
  <div class="card"><h3>廣告費與銷售額</h3><small>x：廣告費（萬元）　y：銷售額（萬元）</small><span class="eqs">y = 3.2x + 120</span>
    <p>每多投 1 萬元廣告，銷售額平均多 3.2 萬。完全不投廣告時仍有 120 萬的基本銷售。斜率大於 1，表示這筆廣告花得划算。</p></div>
  <div class="card"><h3>讀書時數與成績</h3><small>x：每週讀書時數　y：考試分數</small><span class="eqs">y = 5x + 40</span>
    <p>讀 8 小時預測 80 分。但代入 20 小時會得到 140 分，超過滿分。這就是外推太遠的例子：直線只在資料範圍內可信。</p></div>
  <div class="card"><h3>感測器校正</h3><small>x：輸出電壓（V）　y：溫度（°C）</small><span class="eqs">y = 100x − 50</span>
    <p>TMP36 溫度感測器的換算式就是一條直線：0.75 V 對應 25 °C。實務上拿幾組已知溫度和量到的電壓做線性迴歸，就能校正出自己那顆感測器的 a 和 b。</p></div>
</div>`
});
})();
