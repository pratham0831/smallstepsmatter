/* reminders: D.rem = {on, lead, list:[{title,time,days}]}, D.table = timetable */
(function(){
var VAPID="BCunwNHtyDP9YUcgBfz0ZgcBj1Kmbx7LKzcdt3caaEH_bLEvLKcMdT7rGv-VyopMiCDVomJkNwNHH9Jx8z4lpk0",msg="",last="",f={title:"",time:"",days:"daily"};
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function key(s){var b=atob((s+"===".slice((s.length+3)%4)).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(b,function(x){return x.charCodeAt(0);});}
function rpc(fn,args){var C=window.SHELF_CONFIG;return fetch(C.url.replace(/\/$/,"")+"/rest/v1/rpc/"+fn,{method:"POST",headers:{apikey:C.key,"Content-Type":"application/json"},body:JSON.stringify(args)}).then(function(r){if(!r.ok)throw new Error("server");});}
function sub(){return navigator.serviceWorker.getRegistration().then(function(r){return r&&r.pushManager.getSubscription();});}
function payload(D){var r=D.rem,list=r.list.slice();if(r.on)(D.table||[]).forEach(function(x){var m=(x.a-r.lead+1440)%1440;list.push({title:x.s+(r.lead?" in "+r.lead+" min":" now")+(x.r?" · "+x.r:""),time:String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0"),days:String(x.d)});});return list;}
function send(s,D){return rpc("shelf_push_save",{t:window.SHELF_TOKEN,s:s.toJSON(),r:payload(D),z:Intl.DateTimeFormat().resolvedOptions().timeZone});}
function sync(D){if(!window.SHELF_TOKEN||!("serviceWorker"in navigator)||!window.PushManager)return;var now=JSON.stringify(payload(D));if(now===last)return;last=now;
  sub().then(function(s){if(s)return send(s,D);}).catch(function(){last="";});}
window.pushCard=function(c,D,keep,redraw){
  var r=D.rem||(D.rem={on:true,lead:10,list:[]});
  function add(){for(var i=0;i<arguments.length;i++)c.appendChild(arguments[i]);}
  function btn(x,cl,fn){var b=el("button",cl,x);b.type="button";b.onclick=fn;return b;}
  function say(x){msg=x;redraw();}
  function changed(){keep();redraw();}
  function field(tag,label,val,set,opts){var w=el("label"),i=el(tag);w.appendChild(el("small",null,label));(opts||[]).forEach(function(o){var e=el("option",null,o[1]);e.value=o[0];i.appendChild(e);});if(tag==="input"&&label==="Time")i.type="time";i.value=val;i.onchange=i.oninput=function(){set(i.value);};w.appendChild(i);return w;}
  add(btn("🔔 Turn on notifications","att-go",function(){
    if(!("serviceWorker"in navigator)||!window.PushManager||!window.Notification)return say("This browser can’t do push. On iPhone, add the site to your Home Screen first.");
    if(!window.SHELF_TOKEN)return say("Log in with your account first.");
    Notification.requestPermission().then(function(p){if(p!=="granted")return say("Notifications are blocked in your browser settings.");
      return navigator.serviceWorker.register("sw.js").then(function(){return navigator.serviceWorker.ready;}).then(function(g){return g.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key(VAPID)});}).then(function(s){return send(s,D);}).then(function(){say("On for this device.");});
    }).catch(function(){say("Couldn’t turn on. Is the Supabase setup done?");});}),
  btn("Turn off on this device","att-x-btn off",function(){sub().then(function(s){if(!s)return say("Already off.");return rpc("shelf_push_remove",{t:window.SHELF_TOKEN,e:s.endpoint}).then(function(){return s.unsubscribe();}).then(function(){say("Off.");});}).catch(function(){say("Couldn’t turn off.");});}));
  if(msg)add(el("p","att-say",msg));
  add(field("select","Class reminders",r.on?r.lead:"off",function(v){r.on=v!=="off";if(r.on)r.lead=+v;changed();},[["off","Off"],[0,"At start time"],[5,"5 min before"],[10,"10 min before"],[15,"15 min before"],[30,"30 min before"]]),el("h3",null,"Your own reminders"));
  r.list.forEach(function(x,i){var row=el("div","att-row");row.appendChild(el("span",null,x.time+" · "+x.title+" ("+(x.days==="daily"?"daily":"weekdays")+")"));row.appendChild(btn("Delete","lk",function(){r.list.splice(i,1);changed();}));add(row);});
  add(field("input","Remind me to",f.title,function(v){f.title=v;}),field("input","Time",f.time,function(v){f.time=v;}),field("select","Repeat",f.days,function(v){f.days=v;},[["daily","Every day"],["week","Monday to Friday"]]),
    btn("Add reminder","att-go",function(){if(!f.title.trim()||!f.time)return say("Give it a name and a time.");r.list.push({title:f.title.trim().slice(0,80),time:f.time,days:f.days});f.title="";msg="";changed();}));
  sync(D);
};
})();
