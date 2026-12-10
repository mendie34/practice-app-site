(function(){
  var NS='http://www.w3.org/2000/svg';
  function el(tag,attrs,parent){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e}
  function avg(a){return a.length?a.reduce(function(x,y){return x+y},0)/a.length:0}
  function col(s){return s<0?'#4CAF7D':s===0?'#F2F0EB':'#E0655A'}
  function fmt(s){return s===0?'E':(s>0?'+':'')+s}
  // Draw shots ({off, depth, score}) around a pin-centred grid. opts: size, max (yds), rings, labels, spread
  function drawPattern(svg,shots,o){
    while(svg.firstChild)svg.removeChild(svg.firstChild);
    var size=o.size,mid=size/2,pad=o.labels?24:10,sc=function(v){return Math.max(-1,Math.min(1,v/o.max))*(mid-pad)};
    o.rings.forEach(function(g){
      el('circle',{cx:mid,cy:mid,r:sc(g),fill:'none',stroke:'#9a9a94','stroke-opacity':.25,'stroke-dasharray':'2 3'},svg);
      if(o.labels){var t=el('text',{x:mid+sc(g)*.707+2,y:mid-sc(g)*.707-2,'font-size':8},svg);t.textContent=g+'y'}
    });
    el('line',{x1:pad-6,y1:mid,x2:size-pad+6,y2:mid,stroke:'#9a9a94','stroke-opacity':.3},svg);
    el('line',{x1:mid,y1:pad-6,x2:mid,y2:size-pad+6,stroke:'#9a9a94','stroke-opacity':.3},svg);
    if(o.spread&&shots.length>2){
      var mx=avg(shots.map(function(r){return r.off})),my=avg(shots.map(function(r){return r.depth}));
      var sx=Math.sqrt(avg(shots.map(function(r){return Math.pow(r.off-mx,2)}))),sy=Math.sqrt(avg(shots.map(function(r){return Math.pow(r.depth-my,2)})));
      el('ellipse',{cx:mid+sc(mx),cy:mid-sc(my),rx:Math.max(2,sc(sx)),ry:Math.max(2,sc(sy)),fill:'rgba(217,170,76,.08)',stroke:'#D9AA4C','stroke-dasharray':'4 3'},svg);
    }
    shots.forEach(function(r,i){
      var c=el('circle',{cx:mid+sc(r.off),cy:mid-sc(r.depth),r:o.dot,fill:col(r.score),'fill-opacity':.9},svg);
      if(o.pop&&i===shots.length-1)c.setAttribute('class','pop');
    });
    el('circle',{cx:mid,cy:mid,r:o.labels?5:4,fill:'none',stroke:'#F2F0EB','stroke-width':1.5},svg);
    el('circle',{cx:mid,cy:mid,r:1.5,fill:'#F2F0EB'},svg);
    if(o.spread&&shots.length>2){el('path',{d:'M'+(mid+sc(mx)-5)+' '+(mid-sc(my)-5)+' l10 10 m0 -10 l-10 10',stroke:'#D9AA4C','stroke-width':2.5},svg)}
    if(o.labels){
      [['LONG ↑',mid,12,'middle'],['SHORT ↓',mid,size-4,'middle'],['← LEFT',4,mid-5,'start'],['RIGHT →',size-4,mid-5,'end']].forEach(function(l){
        var t=el('text',{x:l[1],y:l[2],'text-anchor':l[3],'font-size':9},svg);t.textContent=l[0]});
    }
  }
  function scoreBand(bands,target,carry,off){
    var pct=Math.hypot(carry-target,off)/target*100;
    return bands.find(function(x){return pct<=x[0]});
  }
  var TOUR=[[1,-2,'EAGLE'],[3,-1,'BIRDIE'],[5,0,'PAR'],[7,1,'BOGEY'],[Infinity,2,'DOUBLE']];
  var TEN=[[7,-2,'EAGLE'],[9,-1,'BIRDIE'],[11,0,'PAR'],[16,1,'BOGEY'],[Infinity,2,'DOUBLE']];

  if(document.getElementById('hit')){
  var targetEl=document.getElementById('target'),prev=document.getElementById('prev'),tot=document.getElementById('total'),
      carry=document.getElementById('carry'),log=document.getElementById('log'),
      offR=document.getElementById('offline'),pat=document.getElementById('simPat'),
      sideBtns=[document.getElementById('sideL'),document.getElementById('sideR')];
  var target=142,total=0,simShots=[],side=0,note=document.getElementById('entryNote'),noteDefault=note.textContent;
  var simOpts={size:160,max:15,rings:[5,10,15],labels:false,dot:4.5,pop:true};
  function say(t,err){note.textContent=t;note.classList.toggle('err',!!err)}
  sideBtns.forEach(function(b){b.addEventListener('click',function(){side=+b.dataset.side;sideBtns.forEach(function(x){x.setAttribute('aria-checked',x===b)});say(noteDefault)})});
  drawPattern(pat,simShots,simOpts);
  function logShot(){
    var c=parseInt(carry.value,10),offAbs=parseInt(offR.value||'0',10);
    if(!(c>0&&c<=400)){say('Enter your carry in yards.',true);carry.focus();return}
    if(!(offAbs>=0&&offAbs<=100)){say('Offline should be between 0 and 100 yards.',true);offR.focus();return}
    if(offAbs>0&&!side){say('Pick Left or Right for this miss.',true);return}
    var off=offAbs*(side||1),b=scoreBand(TOUR,target,c,off);
    if(simShots.length>=9){simShots=[];total=0;log.innerHTML=''}
    total+=b[1];simShots.push({off:off,depth:c-target,score:b[1]});
    prev.textContent=b[2];prev.style.color=col(b[1]);
    tot.textContent=fmt(total);tot.style.color=col(total);
    [prev,tot].forEach(function(e){e.classList.remove('flash');void e.offsetWidth;e.classList.add('flash')});
    drawPattern(pat,simShots,simOpts);
    var sp=document.createElement('span');sp.textContent=target+'→'+c+(off?' · '+Math.abs(off)+(off<0?'L':'R'):'')+' '+fmt(b[1]);sp.style.color=col(b[1]);log.appendChild(sp);
    target=100+Math.round(Math.random()*18)*5;
    targetEl.firstChild.nodeValue=target;
    carry.value='';offR.value='';side=0;sideBtns.forEach(function(x){x.setAttribute('aria-checked','false')});
    say(noteDefault);carry.focus();
  }
  document.getElementById('hit').addEventListener('click',logShot);
  [carry,offR].forEach(function(i){i.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();logShot()}})});
  }

  if(document.getElementById('bigPat')){
  // Example session: 18 shots at 140y, a right-leaning, short pattern, scored on 10 handicap bands.
  var EX=[[6,-3],[3,-6],[8,1],[-2,-4],[5,-2],[11,-5],[1,3],[7,-8],[4,0],[-4,-1],[9,-3],[2,-5],[6,4],[13,-2],[0,-3],[5,-7],[-1,2],[7,-1]].map(function(p){return [p[0],p[1]*2.5]});
  var T=140,ex=EX.map(function(p){var b=scoreBand(TEN,T,T+p[1],p[0]);var bc=scoreBand(TEN,T,T+p[1],0);return {off:p[0],depth:p[1],score:b[1],carryScore:bc[1]}});
  drawPattern(document.getElementById('bigPat'),ex,{size:300,max:25,rings:[5,10,15,20,25],labels:true,dot:5,spread:true});
  function bar(id,parts){var h=document.getElementById(id);h.innerHTML='';parts.forEach(function(p){var d=document.createElement('div');d.style.width=p[0]+'%';d.style.background=p[1];d.textContent=p[0]>=9?Math.round(p[0])+'%':'';h.appendChild(d)})}
  var n=ex.length,pc=function(f){return ex.filter(f).length/n*100},TOL=2;
  bar('lrBar',[[pc(function(r){return r.off<-TOL}),'#E0655A'],[pc(function(r){return Math.abs(r.off)<=TOL}),'#3FA377'],[pc(function(r){return r.off>TOL}),'#D9AA4C']]);
  bar('slBar',[[pc(function(r){return r.depth<-TOL}),'#E0655A'],[pc(function(r){return Math.abs(r.depth)<=TOL}),'#3FA377'],[pc(function(r){return r.depth>TOL}),'#D9AA4C']]);
  var mo=avg(ex.map(function(r){return r.off})),md=avg(ex.map(function(r){return r.depth}));
  document.getElementById('dMiss').textContent=Math.abs(mo).toFixed(1)+'y '+(mo<0?'left':'right')+', '+Math.abs(md).toFixed(1)+'y '+(md<0?'short':'long');
  var withLine=ex.reduce(function(a,r){return a+r.score},0),carryOnly=ex.reduce(function(a,r){return a+r.carryScore},0),cost=withLine-carryOnly;
  var dc=document.getElementById('dCost');dc.textContent=cost+' shot'+(cost===1?'':'s')+' this round';dc.style.color=cost>0?'#E0655A':'#4CAF7D';

  var TEE=[['DRIVER',[14,50,36]],['3 WOOD',[10,57,33]],['HYBRID',[21,64,15]]];
  var rows=document.getElementById('teeRows');
  TEE.forEach(function(t){var r=document.createElement('div');r.className='tee-row';var b=document.createElement('b');b.textContent=t[0];var sb=document.createElement('div');sb.className='split-bar';
    [['#E0655A',t[1][0]],['#3FA377',t[1][1]],['#D9AA4C',t[1][2]]].forEach(function(p){var d=document.createElement('div');d.style.width=p[1]+'%';d.style.background=p[0];d.textContent=p[1]>=9?p[1]+'%':'';sb.appendChild(d)});
    r.appendChild(b);r.appendChild(sb);rows.appendChild(r)});
  var drv=TEE[0][1];document.getElementById('teeBias').innerHTML='Driver misses go <b>right '+(drv[2]/drv[0]).toFixed(1)+' to 1</b>. Aim down the right half and let it work back, or work on the push.';

  var dtabs=document.querySelectorAll('#dispersion .seg button');
  dtabs.forEach(function(b){b.addEventListener('click',function(){var v=b.dataset.v;dtabs.forEach(function(x){x.setAttribute('aria-selected',x===b)});
    document.getElementById('dview-app').hidden=v!=='app';document.getElementById('dview-tee').hidden=v!=='tee'})});
  }
  if(document.getElementById('bars')){
  var CMP={range:{t:'RANGE',s:'Avg strokes gained per shot',v:[0.12,-0.04,0.05],pct:0},
    tee:{t:'TEE ACCURACY',s:'% fairways hit',v:[57,64,48],pct:1},
    short:{t:'SHORT GAME',s:'Avg strokes gained per shot',v:[0.08,0.15,-0.06],pct:0},
    putt:{t:'PUTTING — PRACTICE',s:'Avg strokes gained per putt',v:[0.03,-0.02,0.07],pct:0}};
  var names=['You','Jamie','Alex'];
  function showCmp(k){
    var d=CMP[k],lo=d.pct?0:Math.min.apply(0,d.v)-0.05,hi=d.pct?100:Math.max.apply(0,d.v)+0.05;
    document.getElementById('cTitle').textContent=d.t;document.getElementById('cSub').textContent=d.s;
    document.querySelectorAll('#bars .bar').forEach(function(b,i){
      var v=d.v[i];b.querySelector('.b').style.height=Math.max(4,(v-lo)/(hi-lo)*82)+'%';
      b.querySelector('.bv').textContent=d.pct?v+'%':(v>0?'+':'')+v.toFixed(2);
    });
    var best=d.v.indexOf(Math.max.apply(0,d.v));
    document.getElementById('cLead').textContent=(best===0?'You lead':names[best]+' leads')+' on '+d.t.toLowerCase().split(' —')[0];
    document.querySelectorAll('#compare .seg button').forEach(function(b){b.setAttribute('aria-selected',b.dataset.k===k)});
  }
  document.querySelectorAll('#compare .seg button').forEach(function(b){b.addEventListener('click',function(){showCmp(b.dataset.k)})});
  showCmp('range');
  }

  if(document.getElementById('nbGrid')){
  var NB_TEE=['Driver','Fairway wood','Hybrid'],NB_TGOAL=['Fairway','Fade it','Straight','Draw it'],NB_IRON=['Long iron','Mid iron'],NB_IGOAL=['Left flag','Front flag','Right flag','Back flag'];
  var NB_OUT=[[2,'ON TARGET','Did what you asked of it','#4CAF7D'],[1,'PLAYABLE','Not perfect, still in play','#D9AA4C'],[0,'TROUBLE','Penalty, lost ball or no shot','#E0655A']];
  var NB_WOUT=[[2,'CLOSE TO PIN','Right by the pin','#4CAF7D'],[1,'ON THE GREEN','Found the putting surface','#D9AA4C'],[0,'MISSED GREEN','Off the green, or no shot','#E0655A']];
  var pick=function(a){return a[Math.floor(Math.random()*a.length)]};
  function shuffle(a){for(var i=a.length-1;i>0;i--){var k=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[k];a[k]=t}return a}
  function newShots(){var s=[],i;for(i=0;i<3;i++)s.push({type:'tee',club:pick(NB_TEE),goal:pick(NB_TGOAL),score:null});
    for(i=0;i<3;i++)s.push({type:'iron',club:pick(NB_IRON),goal:pick(NB_IGOAL),score:null});
    for(i=0;i<3;i++)s.push({type:'wedge',club:'Wedge',goal:(50+5*Math.floor(Math.random()*15))+' yds',score:null});return shuffle(s)}
  var nb=newShots(),sel=null,grid=document.getElementById('nbGrid'),sheet=document.getElementById('nbSheet'),opts=document.getElementById('nbOpts'),
      stitle=document.getElementById('nbSheetTitle'),totEl=document.getElementById('nbTotal'),playedEl=document.getElementById('nbPlayed'),verdict=document.getElementById('nbVerdict');
  function outsFor(s){return s.type==='wedge'?NB_WOUT:NB_OUT}
  function render(){
    grid.innerHTML='';
    nb.forEach(function(s,i){
      var b=document.createElement('button');b.type='button';b.className='ntile'+(s.score!=null?' done':'');b.setAttribute('aria-pressed',sel===i);
      b.setAttribute('aria-label','Shot '+(i+1)+': '+s.club+', '+s.goal+(s.score!=null?', scored '+s.score:''));
      b.innerHTML='<span class="nball">'+(i+1)+'</span><div><div class="nclub">'+s.club+'</div><div class="nask'+(s.type==='wedge'?' w':'')+'">'+s.goal+'</div></div>';
      if(s.score!=null){var o=outsFor(s).find(function(x){return x[0]===s.score});var sc=document.createElement('div');sc.className='nscore';sc.style.color=o[3];sc.innerHTML=s.score+'<span>'+o[1]+'</span>';b.appendChild(sc);b.style.borderColor=o[3];b.style.background=o[3]+'22'}
      b.addEventListener('click',function(){sel=i;openSheet();render()});
      grid.appendChild(b);
    });
    var tot=nb.reduce(function(a,s){return a+(s.score||0)},0),played=nb.filter(function(s){return s.score!=null}).length;
    totEl.textContent=tot;playedEl.textContent=played+' of 9 played';
    if(played===9){var v=tot>=14?['EXCELLENT','#4CAF7D']:tot>=10?['SOLID','#D9AA4C']:['ROOM TO GROW','#E0655A'];
      var on=nb.filter(function(s){return s.score===2}).length;
      verdict.hidden=false;verdict.innerHTML='<b style="color:'+v[1]+'">'+v[0]+'</b><br>'+tot+' of 18, with '+on+' of 9 on target. In the app every round is saved, so you can see which club and which ask costs you.';}
    else verdict.hidden=true;
  }
  function openSheet(){
    if(sel===null){sheet.hidden=true;return}
    var s=nb[sel];sheet.hidden=false;stitle.innerHTML='Shot '+(sel+1)+' · '+s.club+' · '+s.goal+'<small>How did it go?</small>';
    opts.innerHTML='';
    outsFor(s).forEach(function(o){var b=document.createElement('button');b.type='button';b.className='nopt';b.style.borderColor=s.score===o[0]?o[3]:'';
      b.innerHTML='<b style="color:'+o[3]+'">'+o[0]+'</b><span style="color:'+o[3]+'">'+o[1]+'</span><small>'+o[2]+'</small>';
      b.addEventListener('click',function(){nb[sel].score=o[0];var nxt=nb.findIndex(function(x){return x.score==null});sel=nxt>=0?nxt:null;openSheet();render()});
      opts.appendChild(b)});
  }
  document.getElementById('nbNew').addEventListener('click',function(){nb=newShots();sel=null;openSheet();render()});
  render();
  }
  var mb=document.getElementById('menuBtn'),nav=document.querySelector('nav');
  mb.addEventListener('click',function(e){e.stopPropagation();var o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o)});
  document.addEventListener('click',function(e){if(!nav.contains(e.target)){nav.classList.remove('open');mb.setAttribute('aria-expanded','false')}});
  function post(data){return fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(data).toString()}).then(function(r){if(!r.ok)throw 0})}
  var cf=document.getElementById('contactForm');
  if(cf)cf.addEventListener('submit',function(e){
    e.preventDefault();var n=document.getElementById('contactNote');
    post({'form-name':'contact',name:cf.name.value,email:cf.email.value,message:cf.message.value,'bot-field':cf['bot-field'].value})
      .then(function(){n.textContent="Message sent. We'll get back to you soon.";n.style.color='var(--green-lt)';cf.reset();})
      .catch(function(){n.textContent='Something went wrong. Please email info@thepracticeapp.co.uk.';n.style.color='var(--sand)';});
  });
  var tb=document.getElementById('tierBody');
  if(tb){var T=JSON.parse(tb.getAttribute('data-tiers'));
    function showTier(k){var r=T[k];tb.innerHTML='<tr><td>'+r[0]+'</td><td class="e">\u2264 '+r[1]+'%</td><td class="b">\u2264 '+r[2]+'%</td><td>\u2264 '+r[3]+'%</td><td class="bo">\u2264 '+r[4]+'%</td><td class="d">&gt; '+r[4]+'%</td></tr>';
      document.querySelectorAll('#tierSeg button').forEach(function(b){b.setAttribute('aria-selected',b.dataset.k===k)});}
    document.querySelectorAll('#tierSeg button').forEach(function(b){b.addEventListener('click',function(){showTier(b.dataset.k)})});}
  var wl=document.getElementById('waitlist');
  if(wl)wl.addEventListener('submit',function(e){
    e.preventDefault();
    var form=e.target,note=document.getElementById('formnote');
    var body=new URLSearchParams({'form-name':'waitlist','email':form.email.value,'bot-field-2':form['bot-field-2'].value}).toString();
    fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body})
      .then(function(r){if(!r.ok)throw 0;note.textContent="Thanks, you're on the list. We'll email you the moment it's live.";note.style.color='var(--green-lt)';form.reset();})
      .catch(function(){note.textContent='Something went wrong. Please email info@thepracticeapp.co.uk.';note.style.color='var(--sand)';});
  });
})();
