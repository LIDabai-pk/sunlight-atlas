'use strict';
// Parameters affect the visual layer only. Analytic eaves stay in the site model.
// Glass tint, mullion width, reveal width, transverse band recurrence, cap width,
// cap height, fins on the roof, rail type, corner return, trim material.
const schemes={
 jiahua:['596977',.46,.17,2,.58,.85,2,'none',.54,'bronze'],
 wangyun:['576571',.43,.12,1,.56,.98,1,'none',.35,'stone'],
 yuming:['526672',.31,.092,0,.67,.62,1,'none',.24,'bronze'],
 beiqing:['60788b',.29,.15,1,.72,.74,1,'none',.31,'silver'],
 runfu:['526272',.35,.14,2,.62,.68,2,'none',.42,'stone'],
 yizhuang:['596673',.36,.13,2,.65,.74,1,'none',.43,'dark'],
 yihai:['586e80',.35,.17,1,.66,.65,0,'none',.73,'bronze'],
 chenyuan:['505e68',.51,.16,1,.64,.95,2,'none',.46,'bronze'],
 wanji:['556573',.42,.13,1,.69,.78,1,'none',.48,'bronze'],
 yunxi:['465565',.32,.17,1,.78,.62,1,'none',.52,'stone'],
 jinghuayao:['465260',.47,.12,0,.56,.92,2,'none',.65,'bronze'],
 ruiwen:['556773',.31,.12,1,.66,.51,0,'none',.39,'stone'],
 jingtang:['627688',.36,.14,1,.68,.73,1,'none',.52,'silver'],
 jingrui:['576b79',.32,.18,1,.72,.63,1,'corners',.27,'stone'],
 haichen:['546579',.39,.13,2,.69,.83,2,'none',.45,'bronze'],
 lijin:['586573',.44,.19,1,.48,.52,0,'none',.63,'stone'],
 lizesan:['46474d',.54,.215,1,.94,.42,0,'none',.49,'dark'],
 yuanzhu:['465979',.39,.24,1,.74,.57,0,'corners',.31,'bronze'],
 oak:['4a5a67',.58,.22,1,.7,.85,0,'none',.38,'bronze'],
 yuanqi:['556b80',.33,.22,1,.64,.71,1,'none',.53,'stone'],
 jiuyue:['5e798e',.24,.205,1,.95,1.14,2,'corners',.33,'silver'],
 yujing:['506379',.34,.146,1,.62,.71,0,'none',.43,'silver'],
 weilai:['657788',.31,.16,1,.985,.81,1,'none',.4,'stone'],
 shiguang:['5b7489',.33,.16,2,.73,.8,0,'none',.5,'silver'],
 manyu:['56616e',.38,.145,1,.75,.68,0,'none',.5,'stone'],
 wenhua:['525768',.49,.195,1,.65,.86,0,'none',.62,'bronze'],
 beixi:['526170',.28,.19,1,.89,.54,0,'none',.31,'dark'],
 qingyun:['526171',.37,.22,1,.89,.71,0,'corners',.51,'dark'],
 cyone:['4c6175',.32,.18,1,.91,.84,2,'none',.46,'bronze'],
 senyu:['54606f',.22,.185,1,.87,.54,0,'none',.44,'dark']
};
// Pavilion frames, split cornices and the two-storey plinth are drawn in local facade coordinates.
// span and centers are ratios of building width. Widths, offsets and crown heights are visual estimates.
const accents={
 lijin:{columns:[-.41,-.24,-.105,0,.105,.24,.41],finish:'stone',trimWidth:.4,cap:'flush'},
 lizesan:{columns:[-.36,.36],finish:'stone',trimWidth:.82,cap:'flush'},
 yuanzhu:{columns:[-.32,0,.32],finish:'stone',trimWidth:.44,cap:'slab',round:.86},
 oak:{columns:[-.421,-.27,-.111,.111,.27,.421],finish:'brick',trimWidth:.57,cap:'brick',plinth:2},
 yuanqi:{columns:[-.42,-.18,.18,.42],finish:'bronze',trimWidth:.38,cap:'slab'},
 jiuyue:{columns:[-.034,.034],finish:'silver',trimWidth:.42,cap:'split'},
 yujing:{columns:[-.405,-.097,.097,.405],finish:'silver',trimWidth:.77,cap:'pair'},
 weilai:{columns:[-.44,-.23,0,.23,.44],finish:'stone',trimWidth:.34,cap:'slab',plinth:2},
 shiguang:{columns:[-.33,0,.33],finish:'silver',trimWidth:.34,cap:'lightbox'},
 manyu:{columns:[-.41,-.23,0,.23,.41],finish:'stone',trimWidth:.385,cap:'stepped'},
 wenhua:{columns:[-.4,-.275,-.07,.07,.275,.4],finish:'bronze',trimWidth:.49,cap:'bays'},
 beixi:{columns:[-.49,-.19,.06,.16,.324,.49],finish:'silver',trimWidth:.4,cap:'split'},
 qingyun:{columns:[-.317,-.063,.063,.317],finish:'stone',trimWidth:.515,cap:'slab'},
 cyone:{columns:[-.063,0,.063],finish:'bronze',trimWidth:.33,cap:'split'},
 senyu:{columns:[-.484,-.07,.07,.484],finish:'silver',trimWidth:.59,cap:'pair'}
};
module.exports=it=>{
 const skin=it.paint,[stone,bronze,ink,edge,pale]=skin;
 const [tint,fin,lane,band,cap,rise,crest,rail,turn,metal]=schemes[it.id];
 const shade=(c,n)=>'#'+c.replace('#','').match(/../g).map(t=>Math.min(255,Math.max(0,parseInt(t,16)+n)).toString(16).padStart(2,'0')).join('');
 const frame=shade(bronze,-12),post=bronze,trim=edge,dark=shade(ink,-6);
 return {skin,frame,trim,post,dark,glass:[0,6,-13,5,-4,18,-9].map(k=>shade(tint,k)),hot:{id:it.id,fin,lane,band,cap,rise,crest,rail,turn,art:accents[it.id],accent:({stone:pale,bronze,silver:'#e2e3e2',dark:ink})[metal]}};
};
