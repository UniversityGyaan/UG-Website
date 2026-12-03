/* University Gyaan - text formatter. UGFormat.html(text) -> safe, nicely formatted HTML.
   Links become clickable buttons-like chips, lists/headings/bold are detected automatically.
   Wrap the output in <div class="ug-fmt">…</div> and include ug-format.css. */
(function(w){
"use strict";
var E=function(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
function host(u){try{return new URL(u).hostname.replace(/^www\./,"")}catch(e){return u}}
function link(u,label){
  var clean=u,tail="";var m=/[)\].,;:!?'"।]+$/.exec(clean);if(m){tail=m[0];clean=clean.slice(0,-tail.length)}
  if(!/^https?:\/\/[^\s]+$/i.test(clean))return E(u);
  var kind=/\.pdf(\?|$)/i.test(clean)?"pdf":/youtu\.?be/i.test(clean)?"yt":/t\.me\//i.test(clean)?"tg":"web";
  var ic={pdf:"📄",yt:"▶️",tg:"✈️",web:"🔗"}[kind];
  return '<a class="ug-a ug-'+kind+'" href="'+E(clean)+'" target="_blank" rel="noopener nofollow ugc"><span aria-hidden="true">'+ic+'</span> '+(label?E(label):E(host(clean)+(kind==="pdf"?" (PDF)":"")))+'</a>'+E(tail);
}
function inline(raw){
  var s=E(raw),holds=[];
  function hold(h){holds.push(h);return "\u0001"+(holds.length-1)+"\u0002"}
  /* [text](url) */
  s=s.replace(/\[([^\]]{1,200})\]\((https?:\/\/[^\s)]+)\)/gi,function(_,t,u){return hold(link(u.replace(/&amp;/g,"&"),t.replace(/&amp;/g,"&")))});
  /* bare urls */
  s=s.replace(/https?:\/\/[^\s<]+/gi,function(u){return hold(link(u.replace(/&amp;/g,"&")))});
  /* emails & phones */
  s=s.replace(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)+\b/g,function(m){return hold('<a class="ug-a ug-mail" href="mailto:'+m+'"><span aria-hidden="true">✉️</span> '+m+'</a>')});
  s=s.replace(/(^|[\s(])((?:\+91[\s-]?)?[6-9]\d{9})(?=$|[\s).,])/g,function(_,a,n){return a+hold('<a class="ug-a ug-tel" href="tel:'+n.replace(/[\s-]/g,"")+'"><span aria-hidden="true">📞</span> '+n+'</a>')});
  /* **bold**, *bold*, __italic__, ~strike~ */
  s=s.replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").replace(/(^|[\s(])\*([^*\n]+)\*(?=$|[\s).,:;!?])/g,"$1<b>$2</b>").replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s).,:;!?])/g,"$1<i>$2</i>").replace(/(^|[\s(])~([^~\n]+)~(?=$|[\s).,:;!?])/g,"$1<s>$2</s>");
  /* dates / last-date words get highlight */
  s=s.replace(/(\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b)/g,'<span class="ug-dt">$1</span>');
  return s.replace(/\u0001(\d+)\u0002/g,function(_,i){return holds[+i]});
}
var BUL=/^\s*(?:[-–—•●▪▫◾◽➤➢▶►→✔✅☑️✓*]|✅)\s+(.*)$/, NUM=/^\s*(\d{1,2})[.)]\s+(.*)$/;
function isHead(l){var t=l.trim();if(t.length>80||t.length<3)return false;return /[:：]$/.test(t)||/^#{1,3}\s+/.test(t)||(/^[A-Z0-9 &/().,'-]+$/.test(t)&&/[A-Z]{3}/.test(t)&&t.length<60)||/^(?:[📌📢📝🔔⚠️🗓📅🎯📚🔴🟢⭐❗‼️]+)\s*\S/.test(t)&&t.length<70&&!/[.।]$/.test(t)}
/* text me newline kho gaye hon (bot ne ek line me bhej diya) to emoji-bullets / bindu par line todta hai */
function smartBreak(t){
  var nl=(t.match(/\n/g)||[]).length;
  if(t.length<160||nl>=Math.ceil(t.length/260))return t;
  t=t.replace(/\s*([\u{1F539}\u{1F538}\u{1F537}\u{1F536}\u{27A4}\u{27A2}\u{25BA}\u{1F4CC}\u{1F4F2}\u{1F4F1}\u{1F517}\u{1F3AF}\u{1F4C5}\u{1F4DD}])\s*/gu,"\n$1 ")
   .replace(/\s+([•·●]\s)/g,"\n$1").replace(/\s(?=\d{1,2}[.)]\s+\S)/g,"\n");
  t=t.replace(/^((?:[\u{1F6A8}\u{1F4E2}\u{1F514}\u{26A0}\u{2757}]️?\s*)?[^\n]{3,70}?(?:RESULT(?:S)?(?:\s+OUT)?|OUT|NOTICE|UPDATE|ALERT|जारी)!?\s*(?:[\u{1F6A8}\u{1F4E2}\u{1F514}\u{26A0}\u{2757}]️?\s*)*)\s+(?=[^\n])/iu,"$1\n\n");
  return t.replace(/\n{3,}/g,"\n\n");
}
function html(text){
  text=String(text==null?"":text).replace(/\r\n?/g,"\n").replace(/ /g," ").trim();
  if(!text)return "";text=smartBreak(text);
  var out=[],para=[],list=null;
  function flushP(){if(para.length){out.push("<p>"+para.map(inline).join("<br>")+"</p>");para=[]}}
  function flushL(){if(list){out.push("<"+list.t+">"+list.i.map(function(x){return "<li>"+inline(x)+"</li>"}).join("")+"</"+list.t+">");list=null}}
  text.split("\n").forEach(function(line){
    if(!line.trim()){flushP();flushL();return}
    var b=BUL.exec(line),n=NUM.exec(line);
    if(b){flushP();if(!list||list.t!=="ul"){flushL();list={t:"ul",i:[]}}list.i.push(b[1]);return}
    if(n){flushP();if(!list||list.t!=="ol"){flushL();list={t:"ol",i:[]}}list.i.push(n[2]);return}
    if(list&&/^\s{2,}\S/.test(line)){list.i[list.i.length-1]+=" "+line.trim();return}
    flushL();
    if(isHead(line)){flushP();out.push('<h4>'+inline(line.trim().replace(/^#{1,3}\s+/,"").replace(/[:：]$/,""))+"</h4>");return}
    para.push(line.trim());
  });
  flushP();flushL();return out.join("");
}
w.UGFormat={html:html,inline:inline};
})(window);
