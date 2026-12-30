'use strict'
// A word, its spelling retries and the sentence using it are separate records.
function setFocus(next){
 if(next===s.focus)return
 s.focus=next
 const today=s.log[day()]
 if(today&&!today.talk&&!today.progress.some(Boolean)&&!today.done.some(Boolean))delete s.log[day()]
 else if(today&&!today.stamp)toast('진행 중인 퀘스트는 보존했어요. 새 난이도는 다음 퀘스트부터 적용돼요.')
 storeIt()
}
const wordLink=id=>id.startsWith('talkword-')
// Writing accepts genuine alternatives. Homographs with different senses stay separate.
const family=new Map()
for(const group of [
 'before previously','story tale','get obtain gain','join participate','location position','crispy crunchy','assess evaluate','classify sort','concentrate focus','convince persuade','remove eliminate','emphasize highlight','inform notify','occur arise','perform conduct','additional extra','appropriate proper','approximately roughly','conserve preserve','entire whole','event occasion','rough approximate','tentative provisional','child kid','grandma grandmother','grandpa grandfather','sick ill','telephone phone','restroom toilet bathroom','package parcel','baggage luggage','autumn fall','usually typically','often frequently','enough sufficient adequate','bicycle bike','airplane plane aeroplane','below beneath','soil dirt','test exam','story tale','occupation job','try attempt','select choose','okay ok fine','small little','quick fast','short brief','wonderful great','sure certain','almost nearly','but however','hallway corridor','tap faucet','objective goal','opportunity chance','specialist expert','decide determine','offer propose suggest','prepare arrange','resolve solve','correct accurate exact','equal identical','evaluation assessment','reject refuse','employ hire','real actual','major main','particularly especially','mostly mainly primarily','demo demonstration','quote quotation','transaction deal','obligation duty','district area zone','donut doughnut','color colour','gray grey','center centre','neighbor neighbour','favorite favourite','theater theatre','traveling travelling','canceling cancelling','meter metre','kilometer kilometre','program programme','cellphone smartphone','store shop','tv television','sofa couch','cab taxi','film movie','large big','trash garbage','gift present','cookie biscuit','eraser rubber'
]){
 const items=group.split(' ')
 items.forEach(x=>{if(!['rubber','film','present'].includes(x))family.set(x,items)})
}
const spelling=x=>x.normalize('NFKC').toLowerCase().trim().replace(/[.!?]+$/,'').trim()
function written(w,guess){
 const value=spelling(guess)
 return value===spelling(w)||!!family.get(spelling(w))?.includes(value)
}
