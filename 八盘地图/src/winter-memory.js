
// On return from a dwelling restore the filters, list page and reading position.
window.saveAtlasList=()=>({
 id:q('site').value,building:q('building').value,floor:q('floor').value,
 hours:q('hours').value,sort:q('sort').value,page,scroll:window.scrollY,
 left:document.querySelector('.table').scrollLeft
});
window.restoreAtlasList=s=>{
 if(!s||s.id!==site.id)return;
 q('building').value=s.building;initFloor();
 for(const k of ['floor','hours','sort'])q(k).value=s[k];
 filter();page=Math.min(s.page,Math.max(0,Math.ceil(items.length/size)-1));draw();
 document.querySelector('.table').scrollLeft=s.left;window.scrollTo(0,s.scroll);
};
