/* Attendance tracker (DU theory + tutorial). Data lives in extra.att, so it syncs with the rest of the site. */
(function(){
var TH=[66.66,70,75,80,85],root,D,keep,mon=new Date(),msub="all",tab="cal",mock=null,mockDays=15+Math.floor(Math.random()*6),sel="0t",P={a:"",n:"",left:"",go:""};
mon.setDate(1);
var COL=["#8a6d1d","#2f7a48","#2f62a3","#9c3f63","#6a4c9c","#1f7a7a"];
function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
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
function card(title,t){var c=el("div","panel att");if(t&&t!==tab)c.hidden=true;add(c,el("h2",null,title));add(root,c);return c;}
function table(c,head,rows){var w=el("div","att-x"),t=el("table");[head].concat(rows).forEach(function(r,i){var tr=el("tr");r.forEach(function(v){var td=el(i?"td":"th",null,v);td.setAttribute("data-l",head[tr.children.length]);add(tr,td);});add(t,tr);});add(c,add(w,t));}
function name(k){return D.names[+k[0]]+(k[1]==="t"?" · Theory":" · Tutorial");}
function keys(){var o=[];for(var i=0;i<D.names.length;i++)o.push(i+"t",i+"u");return o;}
function sass(p){return p==null?"No classes logged. Schrödinger’s attendance.":p>=85?"Full marks behaviour. Who even are you?":p>=80?"So close to the top. Don’t get comfy.":p>=75?"Respectable. Not legendary.":p>=70?"Living on the edge, bestie.":p>=66.66?"Hanging by a thread. Go to class.":"Below the line. The canteen won’t give you marks.";}
function done(){keep();draw();}
function drop(i){mock=null;if(!window.confirm("Remove "+D.names[i]+" and its attendance?"))return;
  function shift(o){var r={};Object.keys(o).forEach(function(k){var x=parseInt(k,10);if(x!==i)r[(x>i?x-1:x)+k.slice(-1)]=o[k];});return r;}
  D.names.splice(i,1);D.base=shift(D.base);Object.keys(D.log).forEach(function(d){D.log[d]=shift(D.log[d]);if(!Object.keys(D.log[d]).length)delete D.log[d];});sel="0t";done();}
/* tap a date: a pop-up asks about theory and tutorial; anything left empty is "not held" */
var TYPES=[["t","Theory"],["u","Tutorial"]];
/* each person’s own timetable lives in their synced data: D.table = [{d:1-5,s,a,b,r,t}] */
var DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday"],dayPick=0,paste="",form={d:"0",s:"",a:"",b:"",r:""},note="";
function hm(m){var h=Math.floor(m/60);return((h%12)||12)+":"+String(m%60).padStart(2,"0")+(h<12?" AM":" PM");}
function slot(n,w){return(D.table||[]).filter(function(x){return x.s===n&&x.d===w;})[0];}
function used(i){return Object.keys(D.log).some(function(d){return D.log[d][i+"t"]||D.log[d][i+"u"];})||["t","u"].some(function(k){var b=D.base[i+k];return b&&(+b[0]||+b[1]);});}
/* add timetable subjects to attendance without moving any marked subject */
function norm(x){return x.toLowerCase().replace(/&/g,"and").replace(/\s+/g," ").trim();}
function syncNames(){D.table.forEach(function(x){var same=D.names.filter(function(n){return norm(n)===norm(x.s);})[0];if(same)x.s=same;else if(x.s===x.s.toUpperCase())x.s=x.s.toLowerCase().replace(/\b\w/g,function(c){return c.toUpperCase();});});
  var blank=function(i){return/^Subject \d+$/.test(D.names[i])&&!used(i);};
  D.table.forEach(function(x){if(D.names.indexOf(x.s)>-1)return;for(var i=0;i<D.names.length;i++)if(blank(i)){D.names[i]=x.s;return;}if(D.names.length<10)D.names.push(x.s);});
  for(var i=D.names.length-1;i>=0&&D.names.length>1;i--)if(blank(i)&&i===D.names.length-1)D.names.pop();}
function mins(h,m,ap){h=+h;if(ap){h%=12;if(/p/i.test(ap))h+=12;}else if(h<8)h+=12;return h*60+(+m);}
/* reads a copied college portal table, or lines like: Monday, Subject, 10:30-11:30, Room, Teacher */
function parse(text){var out=[],T=/(\d{1,2})[:.](\d{2})\s*([ap]\.?\s?m\.?)?\s*(?:to|-|–)\s*(\d{1,2})[:.](\d{2})\s*([ap]\.?\s?m\.?)?/i;
  text.split(/\r?\n/).forEach(function(line){var c=line.split(line.indexOf("\t")>-1?"\t":/[,|]/).map(function(x){return x.replace(/^"|"$/g,"").trim();}),di=-1,d=0;
    c.forEach(function(x,i){DAYS.forEach(function(n,j){if(di<0&&x.toLowerCase().indexOf(n.slice(0,3).toLowerCase())===0&&x.length<=n.length){di=i;d=j+1;}});});
    var m=line.match(T);if(di<0||!m)return;var portal=di>=3,name=portal?c[di-3]:c[di+1];if(!name)return;
    out.push({d:d,s:name.slice(0,60),a:mins(m[1],m[2],m[3]),b:mins(m[4],m[5],m[6]),t:(portal?c[di-2]:c[di+4])||"",r:(portal?c[di+2]:c[di+3])||""});});
  return out;}
function load(text){var got=parse(text);if(!got.length){note="No classes found. Each line needs a weekday and a time like 10:30-11:30.";draw();return;}
  if(D.table.length&&!window.confirm("Replace your current timetable?"))return;D.table=got;paste="";note="Added "+got.length+" classes.";syncNames();done();}
function timetable(){
  var c=card("Timetable","tt"),d=new Date(),w=d.getDay(),min=d.getHours()*60+d.getMinutes(),sel=dayPick||(w>0&&w<6?w:1);
  var days=add(c,el("div","att-days")).lastChild;DAYS.forEach(function(x,i){var b=btn(x.slice(0,3),sel===i+1?"att-go":"",function(){dayPick=i+1;draw();});b.setAttribute("aria-pressed",sel===i+1);add(days,b);});
  var list=D.table.filter(function(x){return x.d===sel;}).sort(function(p,q){return p.a-q.a;}),next=sel===w&&list.filter(function(x){return x.b>min;})[0];
  if(!list.length)add(c,el("p","att-say",D.table.length?"No classes on this day.":"No timetable yet. Add yours below."));
  list.forEach(function(x){var r=add(c,el("div","att-slot"+(x===next?" next":""))).lastChild,info=[x.t,x.r,x===next?(min>=x.a?"On now":"Up next"):""].filter(Boolean).join(" · ");
    var del=btn("✕","att-x-btn",function(){D.table.splice(D.table.indexOf(x),1);done();});del.setAttribute("aria-label","Remove "+x.s);
    add(r,add(el("div","att-time"),el("b",null,hm(x.a)),el("small",null,hm(x.b))),add(el("div"),el("strong",null,x.s),el("small",null,info)),del);});

  c=card("Add your timetable","tt");
  add(c,el("p","lbl","Copy the table from your college portal and paste it here, or upload a .csv or .txt file. Photos and PDFs can’t be read."));
  var area=el("textarea");area.rows=5;area.value=paste;area.setAttribute("aria-label","Paste timetable");area.placeholder="Monday, Economics, 10:30-11:30, R-101, Teacher";area.oninput=function(){paste=area.value;};add(c,area);
  var file=el("input");file.type="file";file.accept=".csv,.txt,text/csv,text/plain";file.setAttribute("aria-label","Upload timetable file");file.onchange=function(){var f=file.files[0];if(!f)return;var r=new FileReader();r.onload=function(){load(String(r.result));};r.readAsText(f);};
  add(c,btn("Import pasted timetable","att-go",function(){load(paste);}),file);
  if(note)add(c,el("p","att-say",note));
  add(c,el("h3",null,"Or add one class"));
  var f=add(c,el("div","att-row")).lastChild,day=el("select");day.setAttribute("aria-label","Day");["Every weekday"].concat(DAYS).forEach(function(x,i){var o=el("option",null,x);o.value=i;add(day,o);});day.value=form.d;day.onchange=function(){form.d=day.value;};add(f,day);
  [["s","text","Subject"],["a","time","Starts"],["b","time","Ends"],["r","text","Room (optional)"]].forEach(function(x){var i=el("input");i.type=x[1];i.value=form[x[0]];i.placeholder=x[2];i.setAttribute("aria-label",x[2]);i.oninput=function(){form[x[0]]=i.value;};add(f,add(el("label"),el("small",null,x[2]),i));});
  add(c,btn("Add class","att-go",function(){var a=form.a.split(":"),b=form.b.split(":");
    if(!form.s.trim()||!form.a||!form.b||form.b<=form.a){note="Enter a subject, a start time and a later end time.";draw();return;}
    (form.d==="0"?[1,2,3,4,5]:[+form.d]).forEach(function(n){D.table.push({d:n,s:form.s.trim(),a:+a[0]*60+ +a[1],b:+b[0]*60+ +b[1],r:form.r.trim(),t:""});});
    note="Class added.";form.s=form.r="";syncNames();done();}));
}
function off(d){var w=new Date(d+"T12:00:00").getDay();return w===0||w===6;}
function nice(d){return new Date(d+"T12:00:00").toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"});}
/* holidays never count, and a subject has at most one class a day */
function tidy(){Object.keys(D.log).forEach(function(d){var e=D.log[d];if(off(d)){delete D.log[d];return;}D.names.forEach(function(_,i){if(e[i+"t"])delete e[i+"u"];});});}
function state(id,i){var e=D.log[id]||{};for(var n=0;n<2;n++){var v=e[i+TYPES[n][0]];if(v)return{c:"c-"+TYPES[n][0]+(v[0]?"p":"a"),s:(n?"Tu":"Th")+(v[0]?"✓":"✗"),w:TYPES[n][1]+(v[0]?" present":" absent")};}return{c:"",s:"",w:"Not held"};}
function ask(id,i){
  var back=el("div","att-pop"),box=el("div");box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label","Attendance for "+id);
  function close(){back.remove();document.removeEventListener("keydown",esc);}
  function esc(e){if(e.key==="Escape")close();}
  function set(k,v){var before=streakOf(null).now,d=D.log[id]||(D.log[id]={});delete d[i+"t"];delete d[i+"u"];if(k)d[i+k]=v;if(!Object.keys(d).length)delete D.log[id];close();done();var now=streakOf(null).now;if(now>before&&STEP.indexOf(now)>-1)cheer(now);}
  add(box,el("h3",null,D.names[i]),el("p",null,nice(id)+". What happened?"));
  var r=add(box,el("div","att-pick")).lastChild,now=state(id,i).w;
  TYPES.forEach(function(t){[1,0].forEach(function(p){var w=t[1]+(p?" present":" absent");add(r,btn((w===now?"● ":"")+w,"c-"+t[0]+(p?"p":"a"),function(){set(t[0],p?[1,0]:[0,1]);}));});});
  add(r,btn((now==="Not held"?"● ":"")+"No class held","c-none",function(){set();}));
  add(box,btn("Cancel","att-go",close));
  back.onclick=function(e){if(e.target===back)close();};document.addEventListener("keydown",esc);
  add(back,box);add(document.body,back);box.querySelector("button").focus();
}
/* a streak grows with each day attended, breaks on an absence, and ignores days with no class */
var STEP=[3,7,14,21,30,50,100],BADGE=["Spark","Warm","On fire","Blazing","Unstoppable","Legend","Mythical"];
function streakOf(i){var now=0,best=0,hist=[],today=iso(new Date());
  Object.keys(D.log).sort().forEach(function(d){if(d>today)return;var v=Object.keys(D.log[d]).filter(function(k){return i==null||parseInt(k,10)===i;}).map(function(k){return D.log[d][k];});if(!v.length)return;
    var ok=v.every(function(x){return x[0];});now=ok?now+1:0;best=Math.max(best,now);hist.push(ok);});
  var n=0;while(n<STEP.length-1&&now>=STEP[n])n++;var got=STEP.filter(function(x){return best>=x;}).length;
  return{now:now,best:best,hist:hist.slice(-10),next:STEP[n],badge:got?BADGE[got-1]:"",fill:Math.min(100,now/STEP[n]*100)};}
function meter(s,unit){var w=el("div","att-meter"),bar=el("i"),f=el("u");f.style.width=s.fill+"%";add(bar,f);
  add(w,bar,el("small",null,s.now>=s.next?"Top badge reached":(s.next-s.now)+" more "+unit+" to reach "+s.next));return w;}
function banner(c){var s=streakOf(null),b=add(c,el("div","att-streak"+(s.now?" lit":""))).lastChild;
  add(b,el("span","att-flame",s.now?"🔥":"🪵"),el("b",null,s.now),el("strong",null,"day streak"+(s.badge?" · "+s.badge:"")),
    el("small",null,s.now?"Best: "+s.best+". One absence resets it.":s.best?"Streak broke. Your best was "+s.best+". Win it back.":"Attend a class to light the fire."),meter(s,"days"));
  var dots=add(b,el("div","att-dots")).lastChild;s.hist.forEach(function(ok){add(dots,el("i",ok?"ok":"miss",ok?"✓":"✗"));});}
function cheer(n){var t=el("div","att-cheer","🔥 "+n+"-day streak! "+BADGE[STEP.indexOf(n)]+" unlocked.");t.setAttribute("role","status");add(document.body,t);setTimeout(function(){t.remove();},3200);}
function overview(){
  var a=0,n=0,m=0,max=0,low=0;keys().forEach(function(k){var t=total(k);if(!t[1])return;var p=pct(t[0],t[1]);a+=t[0];n+=t[1];m+=marks(p,k[1]);max+=k[1]==="t"?6:5;if(p<75)low++;});
  var c=card("Your attendance");banner(c);var s=add(c,el("div","att-stats")).lastChild;
  [[fm(pct(a,n)),"Overall"],[(Math.round(m*10)/10)+"/"+max,"Marks in hand"],[low,"Below 75%"]].forEach(function(x){add(s,add(el("div"),el("b",null,x[0]),el("span",null,x[1])));});
  var today=iso(new Date());
  if(off(today))add(c,el("p","att-say","It’s the weekend. Holiday, nothing to mark."));
  else{add(c,el("h3",null,"Mark today: "+nice(today)));var g=add(c,el("div","att-today")).lastChild;
    var wd=new Date().getDay(),at=function(n){var t=slot(n,wd);return t?t.a:2000;};D.names.map(function(x,i){return[x,i];}).sort(function(p,q){return at(p[0])-at(q[0]);}).forEach(function(p){var st=state(today,p[1]),t=slot(p[0],wd);add(g,btn((t?hm(t.a)+" · ":"")+p[0]+(t&&t.r?" ("+t.r+")":"")+": "+(st.s?st.w:"tap to mark"),st.c,function(){ask(today,p[1]);}));});}
  var tabs=add(c,el("div","att-tabs")).lastChild;
  [["cal","Calendar"],["tt","Timetable"],["rep","Report"],["mon","Months"],["plan","Planner"],["rem","Reminders"]].forEach(function(x){var b=btn(x[1],tab===x[0]?"att-go":"",function(){tab=x[0];draw();});b.setAttribute("aria-pressed",tab===x[0]);add(tabs,b);});
  if(mock)add(c,el("p","att-say","Mock mode is on: Report, Months and Planner show pretend data."));
}
/* random future days on a copy, never saved */
function makeMock(){var log={},d=new Date(),made=0;Object.keys(D.log).forEach(function(k){log[k]=D.log[k];});
  var last=Object.keys(log).sort().pop();if(last&&last>iso(d))d=new Date(last+"T12:00:00");
  while(made<mockDays){d.setDate(d.getDate()+1);if(off(iso(d)))continue;var e=log[iso(d)]={};
    D.names.forEach(function(_,i){var r=Math.random();if(r<.75)e[i+(r<.55?"t":"u")]=Math.random()<.78?[1,0]:[0,1];});made++;}
  mock=log;draw();}
var BG=["#463a1d","#26402d","#24344c","#482a3b","#382d52","#1e4041"],ICON=["📖","🌱","🧮","💡","🎯","🧪"];
function subject(grid,n,i){
  var c=add(grid,el("div","att-card")).lastChild,m=mon.getMonth(),today=iso(new Date());c.style.background=BG[i%BG.length];
  var sk=streakOf(i);
  var head=add(c,el("div","att-head")).lastChild,mid=el("div","att-mid");
  var tick=btn("✓","att-tick "+state(today,i).c,function(){ask(today,i);});tick.disabled=off(today);tick.setAttribute("aria-label",off(today)?"Holiday today":"Mark today for "+n);
  add(mid,inp("text",n,"Subject "+(i+1)+" name",function(v){D.names[i]=v.trim()||"Subject "+(i+1);done();}),el("small",null,(sk.now?"🔥 ":"🪵 ")+sk.now+" in a row · best "+sk.best+(sk.badge?" · "+sk.badge:"")));
  add(head,el("span","att-icon",ICON[i%ICON.length]),mid,tick);
  add(c,meter(sk,"classes"));
  var t=total(i+"t"),u=total(i+"u");add(c,el("p","att-sub","Theory "+t[0]+"/"+t[1]+", "+fm(pct(t[0],t[1]))+" · Tutorial "+u[0]+"/"+u[1]+", "+fm(pct(u[0],u[1]))));
  var box=add(c,el("div","att-in")).lastChild,g=add(box,el("div","att-cal")).lastChild,count=0;"MTWTFSS".split("").forEach(function(w){add(g,el("span",null,w));});
  for(var q=(mon.getDay()+6)%7;q>0;q--)add(g,el("span"));
  var last=new Date(mon.getFullYear(),m+1,0).getDate();
  for(var j=1;j<=last;j++)(function(j){
    var id=iso(new Date(mon.getFullYear(),m,j)),st=state(id,i),hol=off(id),b=btn("",(hol?"hol":st.c)+(id===today?" on":""),function(){ask(id,i);});b.disabled=hol;if(st.s)count++;
    add(b,el("b",null,j));if(st.s&&!hol)add(b,el("small",null,st.s));b.setAttribute("aria-label",n+", "+id+": "+(hol?"Holiday":st.w));add(g,b);
  })(j);
  add(box,el("p","att-foot",count+(count===1?" class":" classes")+" this month. tap a day if you forgot to fill it"));
  if(D.names.length>1)add(c,btn("✕ remove","att-x-btn",function(){drop(i);}));
}
function draw(){
  var y=window.scrollY;root.innerHTML="";
  overview();
  var c=card("Calendar","cal"),m=mon.getMonth();
  add(c,el("p","lbl","Tap any weekday and pick one: theory or tutorial, present or absent. Empty days count as no class. Saturdays and Sundays are holidays."));
  var key=add(c,el("div","att-key")).lastChild;
  [["c-tp","Theory present"],["c-ta","Theory absent"],["c-up","Tutorial present"],["c-ua","Tutorial absent"],["c-none","No class or holiday"]].forEach(function(x){add(key,add(el("span"),el("i",x[0]),el("em",null,x[1])));});
  var bar=add(c,el("div","att-bar")).lastChild;
  add(bar,btn("‹","lk",function(){mon.setMonth(m-1);draw();}),el("b",null,mon.toLocaleString("en-IN",{month:"long",year:"numeric"})),btn("›","lk",function(){mon.setMonth(m+1);draw();}));
  var grid=add(c,el("div","att-grid")).lastChild,len=D.names.length;grid.style.setProperty("--c",len<4?len:Math.ceil(len/2));
  D.names.forEach(function(n,i){subject(grid,n,i);});
  if(D.names.length<10)add(c,btn("+ Add subject","att-go",function(){var k=1;while(D.names.indexOf("Subject "+k)>-1)k++;D.names.push("Subject "+k);done();}));
  var det=add(c,el("details")).lastChild;det.open=!!D.open;det.ontoggle=function(){D.open=det.open;};
  add(det,el("summary",null,"Classes held before you started logging"));
  keys().forEach(function(k){var b=D.base[k]||["",""],r=add(det,el("div","att-row")).lastChild;add(r,el("span",null,name(k)));
    [0,1].forEach(function(i){add(r,inp("number",b[i],i?"Held":"Attended",function(v){var x=D.base[k]||(D.base[k]=["",""]);x[i]=v;if(+x[0]>+x[1]&&x[1]!=="")x[0]=x[1];done();}));});});

  timetable();
  if(window.pushCard)window.pushCard(card("Reminders","rem"),D,keep,draw);
  var real=D;if(mock)D={names:real.names,base:real.base,log:mock};
  c=card(mock?"Mock report: "+mockDays+" random days ahead":"The report card","rep");
  if(mock)add(c,el("p","att-say","Pretend data. The report, graphs and verdict below are a preview; your real attendance is untouched."));
  var sum=0,max=0,rows=[],text=[];
  D.names.forEach(function(n,i){var t=total(i+"t"),u=total(i+"u"),pt=pct(t[0],t[1]),pu=pct(u[0],u[1]),mt=marks(pt,"t"),mu=marks(pu,"u"),s=Math.round((mt+mu)*10)/10;
    sum+=s;max+=(t[1]?6:0)+(u[1]?5:0);rows.push([n,t[0],t[1],fm(pt),mt+"/6",u[0],u[1],fm(pu),mu+"/5",s+"/11"]);text.push(n+": theory "+t[0]+"/"+t[1]+" = "+fm(pt)+" ("+mt+"/6), tutorial "+u[0]+"/"+u[1]+" = "+fm(pu)+" ("+mu+"/5), total "+s+"/11");});
  table(c,["Subject","Theory attended","Theory held","Theory %","Theory marks","Tutorial attended","Tutorial held","Tutorial %","Tutorial marks","Sum"],rows);
  sum=Math.round(sum*10)/10;add(c,el("p","att-big",sum+" / "+D.names.length*11),el("p","lbl",max?"You hold "+sum+" of the "+max+" marks in play.":"Log a class and the drama begins."));
  add(c,btn("Copy report","att-go",function(){var b=this;navigator.clipboard.writeText(text.join("\n")+"\nTotal: "+sum+"/"+D.names.length*11).then(function(){b.textContent="Copied";},function(){b.textContent="Couldn’t copy";});}));

  var mb=add(c,el("div","att-row")).lastChild,days=inp("number",mockDays,"Mock days",function(v){mockDays=Math.min(90,Math.max(1,Math.round(+v)||15));});days.min=1;days.max=90;
  add(mb,el("span",null,"Mock: days to simulate"),days,btn(mock?"Reroll":"Show mock future","att-go",function(){D=real;makeMock();}));
  if(mock)add(mb,btn("Back to real","att-go",function(){mock=null;draw();}));

  c=card("Month by month","mon");
  var who=el("select");who.setAttribute("aria-label","Subject for monthly summary");[["all","All subjects"]].concat(D.names.map(function(n,i){return[String(i),n];})).forEach(function(x){var o=el("option",null,x[1]);o.value=x[0];add(who,o);});
  if(msub!=="all"&&!D.names[+msub])msub="all";who.value=msub;who.onchange=function(){msub=who.value;who.blur();draw();};add(c,who);
  var subs=msub==="all"?D.names.map(function(_,i){return i;}):[+msub],dates=Object.keys(D.log).sort(),months={},end=iso(new Date());
  if(dates.length&&dates[dates.length-1]>end)end=dates[dates.length-1];
  dates.forEach(function(d){months[d.slice(0,7)]=1;});
  var mrows=Object.keys(months).sort().map(function(mm){
    var y=+mm.slice(0,4),mo=+mm.slice(5)-1,cnt={t:[0,0],u:[0,0]},none=0,last=new Date(y,mo+1,0).getDate();
    for(var j=1;j<=last;j++){var d=new Date(y,mo,j),id=iso(d);if(id>end)break;
      subs.forEach(function(i){var any=0;TYPES.forEach(function(t){var v=(D.log[id]||{})[i+t[0]];if(v){any=1;cnt[t[0]][0]+=v[0];cnt[t[0]][1]+=v[1];}});if(!any&&!off(id))none++;});}
    return[new Date(y,mo,1).toLocaleString("en-IN",{month:"long",year:"numeric"})].concat(cnt.t,cnt.u,none);});
  if(mrows.length){table(c,["Month","Theory attended","Theory skipped","Tutorial attended","Tutorial skipped","No class"],mrows);
    add(c,el("p","lbl","Not held counts each empty weekday per subject, up to today"+(mock?" or the last mock day":"")+"."));}
  else add(c,el("p","lbl","Fill in a date to see your month."));

  c=card("Graphs","rep");add(c,el("p","lbl","Green is 85%+, amber 66.66%+, red is trouble."));
  keys().forEach(function(k){var t=total(k),p=pct(t[0],t[1]),r=add(c,el("div","att-g")).lastChild,tr=el("i"),f=el("u",p>=85?"yes":p>=66.66?"mix":"no");f.style.width=(p||0)+"%";add(r,el("span",null,name(k)),add(tr,f),el("b",null,fm(p)));});
  var ds=Object.keys(D.log).sort().slice(-30);
  if(ds.length>1){add(c,el("h3",null,"Overall % across your last "+ds.length+" logged days"));
    var pts=ds.map(function(d,i){var a=0,n=0;keys().forEach(function(k){var t=total(k,d);a+=t[0];n+=t[1];});return(i/(ds.length-1)*300).toFixed(1)+","+(100-a/n*100).toFixed(1);}).join(" ");
    var box=add(c,el("div")).lastChild;box.innerHTML='<svg viewBox="0 -4 300 108" width="100%" role="img" aria-label="Attendance trend"><line x1="0" x2="300" y1="25" y2="25" stroke="#d99a27" stroke-dasharray="4"/><polyline fill="none" stroke="#792632" stroke-width="2.5" points="'+pts+'"/></svg>';
    add(c,el("p","lbl","Dashed line: 75%."));}

  c=card("Runway and verdict","plan");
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

  D=real;
  c=card("Crystal ball","plan");add(c,el("p","lbl","Type your own numbers. Nothing here changes your log."));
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
  D.names=D.names||[1,2,3,4,5].map(function(i){return"Subject "+i;});D.log=D.log||{};D.base=D.base||{};tidy();
  D.table=D.table||[];
  if(!root.contains(document.activeElement))draw();
};
})();
