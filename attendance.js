/* Attendance tracker (DU theory + tutorial). Data lives in extra.att, so it syncs with the rest of the site. */
(function(){
var TH=[66.66,70,75,80,85],root,D,keep,mon=new Date(),day,sel="0t",P={a:"",n:"",left:"",go:""};
mon.setDate(1);
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
day=iso(new Date());
function marks(p,type){if(p==null)return 0;for(var i=4;i>=0;i--)if(p+1e-9>=TH[i])return type==="t"?Math.round((i+1)*12)/10:i+1;return 0;}
function pct(a,n){return n?a/n*100:null;}
function fm(p){return p==null?"–":p.toFixed(1)+"%";}
function need(a,n,t){t/=100;return Math.max(0,Math.ceil((t*n-a)/(1-t)-1e-9));}
function skip(a,n,t){return Math.max(0,Math.floor(a/(t/100)-n+1e-9));}
function total(k,upto){var b=D.base[k]||[0,0],a=+b[0]||0,n=+b[1]||0;
  Object.keys(D.log).forEach(function(d){var e=D.log[d][k];if(e&&(!upto||d<=upto)){a+=e[0];n+=e[0]+e[1];}});return[a,n];}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function add(p){for(var i=1;i<arguments.length;i++)p.appendChild(arguments[i]);return p;}
function btn(x,c,f){var b=el("button",c,x);b.type="button";b.onclick=f;return b;}
function inp(type,val,label,f){var i=el("input");i.type=type;i.value=val;i.setAttribute("aria-label",label);i.placeholder=label;if(type==="number")i.min=0;i.onchange=function(){f(i.value);};return i;}
function card(title){var c=el("div","panel att");add(c,el("h2",null,title));add(root,c);return c;}
function table(c,head,rows){var w=el("div","att-x"),t=el("table");[head].concat(rows).forEach(function(r,i){var tr=el("tr");r.forEach(function(v){add(tr,el(i?"td":"th",null,v));});add(t,tr);});add(c,add(w,t));}
function name(k){return D.names[+k[0]]+(k[1]==="t"?" · Theory":" · Tutorial");}
function keys(){var o=[];for(var i=0;i<5;i++)o.push(i+"t",i+"u");return o;}
function sass(p){return p==null?"No classes logged. Schrödinger’s attendance.":p>=85?"Full marks behaviour. Who even are you?":p>=80?"So close to the top. Don’t get comfy.":p>=75?"Respectable. Not legendary.":p>=70?"Living on the edge, bestie.":p>=66.66?"Hanging by a thread. Go to class.":"Below the line. The canteen won’t give you marks.";}
function done(){keep();draw();}
function mark(k,i,by){var d=D.log[day]||(D.log[day]={}),e=d[k]||(d[k]=[0,0]);e[i]=Math.max(0,e[i]+by);if(!e[0]&&!e[1])delete d[k];if(!Object.keys(d).length)delete D.log[day];done();}

function draw(){
  var y=window.scrollY;root.innerHTML="";
  var c=card("Attendance: show up or show marks");
  var names=add(c,el("div","att-names")).lastChild;
  D.names.forEach(function(n,i){add(names,inp("text",n,"Subject "+(i+1)+" name",function(v){D.names[i]=v.trim()||"Subject "+(i+1);done();}));});
  add(c,el("p","lbl","Pick a date on the calendar, then tap ✓ or ✗ once per class."));
  var bar=add(c,el("div","att-bar")).lastChild,m=mon.getMonth();
  add(bar,btn("‹","lk",function(){mon.setMonth(m-1);draw();}),el("b",null,mon.toLocaleString("en-IN",{month:"long",year:"numeric"})),btn("›","lk",function(){mon.setMonth(m+1);draw();}));
  var g=add(c,el("div","att-cal")).lastChild;
  "SMTWTFS".split("").forEach(function(x){add(g,el("span",null,x));});
  for(var s=0;s<mon.getDay();s++)add(g,el("span"));
  var last=new Date(mon.getFullYear(),m+1,0).getDate();
  for(var j=1;j<=last;j++)(function(j){
    var id=iso(new Date(mon.getFullYear(),m,j)),p=0,a=0,e=D.log[id]||{};Object.keys(e).forEach(function(k){p+=e[k][0];a+=e[k][1];});
    var b=btn("",(p&&a?"mix":p?"yes":a?"no":"")+(id===day?" on":""),function(){day=id;draw();});
    add(b,el("b",null,j),el("small",null,p||a?"✓"+p+" ✗"+a:""));add(g,b);
  })(j);
  add(c,el("h3",null,"Classes on "+day));
  keys().forEach(function(k){var e=(D.log[day]||{})[k]||[0,0],r=add(c,el("div","att-row")).lastChild;
    add(r,el("span",null,name(k)),btn("✓ "+e[0],"yes",function(){mark(k,0,1);}),btn("✗ "+e[1],"no",function(){mark(k,1,1);}),btn("Undo","lk",function(){var x=(D.log[day]||{})[k];if(x)mark(k,x[1]?1:0,-1);}));});
  var det=add(c,el("details")).lastChild;det.open=!!D.open;det.ontoggle=function(){D.open=det.open;};
  add(det,el("summary",null,"Classes held before you started logging"));
  keys().forEach(function(k){var b=D.base[k]||["",""],r=add(det,el("div","att-row")).lastChild;add(r,el("span",null,name(k)));
    [0,1].forEach(function(i){add(r,inp("number",b[i],i?"Held":"Attended",function(v){var x=D.base[k]||(D.base[k]=["",""]);x[i]=v;if(+x[0]>+x[1]&&x[1]!=="")x[0]=x[1];done();}));});});

  c=card("The report card");var sum=0,max=0,rows=[],text=[];
  D.names.forEach(function(n,i){var t=total(i+"t"),u=total(i+"u"),pt=pct(t[0],t[1]),pu=pct(u[0],u[1]),mt=marks(pt,"t"),mu=marks(pu,"u"),s=Math.round((mt+mu)*10)/10;
    sum+=s;max+=(t[1]?6:0)+(u[1]?5:0);rows.push([n,fm(pt),mt+"/6",fm(pu),mu+"/5",s+"/11"]);text.push(n+": theory "+fm(pt)+" ("+mt+"/6), tutorial "+fm(pu)+" ("+mu+"/5), total "+s+"/11");});
  table(c,["Subject","Theory %","Marks","Tut %","Marks","Sum"],rows);
  sum=Math.round(sum*10)/10;add(c,el("p","att-big",sum+" / 55"),el("p","lbl",max?"You hold "+sum+" of the "+max+" marks in play.":"Log a class and the drama begins."));
  add(c,btn("Copy report","att-go",function(){var b=this;navigator.clipboard.writeText(text.join("\n")+"\nTotal: "+sum+"/55").then(function(){b.textContent="Copied";},function(){b.textContent="Couldn’t copy";});}));

  c=card("Graphs");add(c,el("p","lbl","Green is 85%+, amber 66.66%+, red is trouble."));
  keys().forEach(function(k){var t=total(k),p=pct(t[0],t[1]),r=add(c,el("div","att-g")).lastChild,tr=el("i"),f=el("u",p>=85?"yes":p>=66.66?"mix":"no");f.style.width=(p||0)+"%";add(r,el("span",null,name(k)),add(tr,f),el("b",null,fm(p)));});
  var ds=Object.keys(D.log).sort().slice(-30);
  if(ds.length>1){add(c,el("h3",null,"Overall % across your last "+ds.length+" logged days"));
    var pts=ds.map(function(d,i){var a=0,n=0;keys().forEach(function(k){var t=total(k,d);a+=t[0];n+=t[1];});return(i/(ds.length-1)*300).toFixed(1)+","+(100-a/n*100).toFixed(1);}).join(" ");
    var box=add(c,el("div")).lastChild;box.innerHTML='<svg viewBox="0 -4 300 108" width="100%" role="img" aria-label="Attendance trend"><line x1="0" x2="300" y1="25" y2="25" stroke="#d99a27" stroke-dasharray="4"/><polyline fill="none" stroke="#792632" stroke-width="2.5" points="'+pts+'"/></svg>';
    add(c,el("p","lbl","Dashed line: 75%."));}

  c=card("Runway and verdict");
  var pick=el("select");pick.setAttribute("aria-label","Subject and type");keys().forEach(function(k){var o=el("option",null,name(k));o.value=k;add(pick,o);});pick.value=sel;pick.onchange=function(){sel=pick.value;draw();};add(c,pick);
  var t=total(sel),a=t[0],n=t[1];add(c,el("p","att-say",fm(pct(a,n))+". "+sass(pct(a,n))));
  if(n)table(c,["Threshold","Attend in a row","Can bunk in a row"],TH.map(function(x){var q=need(a,n,x);return[x+"%",q?q:"Done",q?"0":skip(a,n,x)];}));
  var best=[];keys().forEach(function(k){var t=total(k);if(!t[1])return;var now=marks(pct(t[0],t[1]),k[1]);
    for(var i=0;i<5;i++){var m=k[1]==="t"?(i+1)*1.2:i+1;if(m>now+1e-9){var q=need(t[0],t[1],TH[i]);best.push({k:k,q:q,g:m-now,x:TH[i]});break;}}});
  best.sort(function(x,y){return x.q/x.g-y.q/y.g;});
  add(c,el("h3",null,"Verdict: cheapest marks first"));
  var ol=add(c,el("ol")).lastChild;
  best.slice(0,4).forEach(function(b){add(ol,el("li",null,name(b.k)+": attend the next "+b.q+" to hit "+b.x+"% and gain "+(Math.round(b.g*10)/10)+" marks."));});
  if(!best.length)add(ol,el("li",null,n||Object.keys(D.log).length?"Every logged class type is maxed. Protect it.":"Nothing to judge yet."));

  c=card("Crystal ball");add(c,el("p","lbl","Type your own numbers. Nothing here changes your log."));
  var f=add(c,el("div","att-row")).lastChild;
  [["a","Attended"],["n","Total held"],["left","Classes left"],["go","Of those I’ll attend"]].forEach(function(x){add(f,inp("number",P[x[0]],x[1],function(v){P[x[0]]=v;setTimeout(draw,150);}));});
  var pa=+P.a,pn=+P.n,l=+P.left||0,go=Math.min(P.go===""?l:+P.go,l);
  if(!pn&&!l)return window.scrollTo(0,y);
  if(pa>pn||pa<0||go<0)add(c,el("p","att-say","Attended can’t exceed total held, and no negatives. Nice try."));
  else{var end=pct(pa+go,pn+l),now=pct(pa,pn);
    add(c,el("p","att-say","Now "+fm(now)+". Predicted "+fm(end)+": "+marks(end,"t")+"/6 as theory, "+marks(end,"u")+"/5 as tutorial. "+sass(end)));
    if(l)table(c,["Target","Must attend of the "+l+" left"],TH.map(function(x){var q=Math.max(0,Math.ceil(x/100*(pn+l)-pa-1e-9));return[x+"%",q>l?"Out of reach":q];}));}
  window.scrollTo(0,y);
}
window.renderAtt=function(extra,save){
  root=document.getElementById("att");D=extra.att||(extra.att={});keep=save;
  D.names=D.names||[1,2,3,4,5].map(function(i){return"Subject "+i;});D.log=D.log||{};D.base=D.base||{};
  if(!root.contains(document.activeElement))draw();
};
})();
