/* University Gyaan - notice category detector (title based, English + Hindi).
   UGClassify.type(title) -> "admit" | "datesheet" | "result" | "form" | "" (unsure)
   UGClassify.fix(post)   -> bot ki post ka type sahi karta hai (admin ne jo khud chuna hai use kabhi nahi chhedta) */
(function(w){
"use strict";
var ADMIT=/admit[\s-]*cards?|hall[\s-]*tickets?|e-?admit|प्रवेश[\s-]*पत्र|एडमिट[\s-]*कार्ड|roll[\s-]*(?:no\.?|number)[\s-]*(?:list|slip)/i;
var SHEET=/date[\s-]*sheets?|time[\s-]*tables?|डेट[\s-]*शीट|टाइम[\s-]*टेबल|परीक्षा[\s-]*(?:कार्यक्रम|तिथि|समय[\s-]*सारणी)|समय[\s-]*सारणी|परीक्षा[\s-]*तालिका/i;
var RESULT=/\bresults?\b|परिणाम|रिजल्ट|नतीजे|\bmerit[\s-]*list|\bmark[\s-]*sheets?\b/i;
var FORM=new RegExp(
  "(?:exam(?:ination)?s?|परीक्षा|back[\\s-]*paper|improvement|ex-?students?|private|re-?evaluation|re-?valuation|scrutiny|late[\\s-]*fee)[^.\\n]{0,50}\\b(?:forms?|fees?|apply|application|submission|filling|आवेदन|फॉर्म|शुल्क)\\b"+
  "|\\b(?:forms?|आवेदन|फॉर्म)\\b[^.\\n]{0,40}(?:exam(?:ination)?s?|परीक्षा)|परीक्षा[\\s-]*फॉर्म|परीक्षा[\\s-]*आवेदन|परीक्षा[\\s-]*शुल्क","i");
var SCHED=/(?:exam(?:ination)?s?|test|papers?|practicals?|viva|परीक्षा|परीक्षाओं)[^.\n]{0,50}\b(?:schedule|programme|program|calendar|कार्यक्रम)\b|\b(?:schedule|programme|calendar)\b[^.\n]{0,40}(?:exam(?:ination)?s?|practicals?|viva|परीक्षा)/i;
var NOT_EXAM=/interview|counsell?ing|workshop|seminar|convocation|sports|trial|ph\.?d\.?\s*admission|साक्षात्कार|काउंसलिंग|कार्यशाला|दीक्षांत/i;
function type(title){
  var t=String(title||"").replace(/\s+/g," ").trim();if(!t)return "";
  if(ADMIT.test(t))return "admit";
  if(SHEET.test(t)&&!NOT_EXAM.test(t))return "datesheet";
  if(RESULT.test(t))return "result";
  if(FORM.test(t))return "form";
  if(SCHED.test(t)&&!NOT_EXAM.test(t))return "datesheet";
  return "";
}
function fix(p){
  if(!p||p.src==="admin"||p.type==="study"||p.type==="video")return p;
  var t=type(p.title);if(t)p.type=t;return p;
}
w.UGClassify={type:type,fix:fix};
})(window);
