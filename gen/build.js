const fs=require('fs'),path=require('path');
const L=require('./lib');
const P='/home/claude/church/project/';
const boards=[...require('./pubA'),...require('./pubB'),...require('./mem'),...require('./adm'),...require('./pub2'),...require('./mem2'),...require('./adm2'),...require('./states'),...require('./flows')];
let H={};try{H=JSON.parse(fs.readFileSync('/home/claude/church/heights.json'))}catch(e){}
const canvas=JSON.parse(fs.readFileSync(P+'canvas.json'));
const cb={};
cb['Main.dc.html']={...canvas.boards['Main.dc.html']};
cb['SiteHeader.dc.html']=canvas.boards['SiteHeader.dc.html'];
cb['SiteFooter.dc.html']=canvas.boards['SiteFooter.dc.html'];
const order=['Main.dc.html'];
const notes={};
const groups={public:['Main.dc.html'],member:[],admin:[],states:[],flows:[]};
canvas.pages=[{id:'public',name:'Public website'},{id:'member',name:'Member app'},{id:'admin',name:'Admin'},{id:'states',name:'States and dialogs'},{id:'flows',name:'Flows and roles'},{id:'parts',name:'Shared parts'}];
for(const b of boards){
  const h=H[b.file]||(b.page==='member'?844:b.page==='admin'||b.page==='flows'?1100:b.page==='states'&&b.w===390?844:1500);
  const html=L.doc({title:b.title,w:b.w,h,body:b.body});
  fs.writeFileSync(P+b.file,html);
  b.h=h;(groups[b.page]=groups[b.page]||[]).push(b.file);
  cb[b.file]={w:b.w,h,title:b.title,page:b.page,...(!(b.page==='member'||(b.page==='states'&&b.w===390))?{expand:'fill'}:{}),is_interactive:true};
  order.push(b.file);
}
if(H['Main.dc.html'])cb['Main.dc.html'].h=H['Main.dc.html'];
function lay(page,cols,gapx,gapy){
  const files=groups[page];let y=0;
  for(let i=0;i<files.length;i+=cols){
    const row=files.slice(i,i+cols);let x=0,mh=0;
    for(const f of row){cb[f].x=x;cb[f].y=y;x+=cb[f].w+gapx;mh=Math.max(mh,cb[f].h)}
    y+=mh+gapy;
  }
}
lay('public',3,120,160);lay('member',5,80,140);lay('admin',2,120,160);lay('states',4,80,140);lay('flows',1,0,120);
canvas.boards=cb;canvas.order=[...order,'SiteHeader.dc.html','SiteFooter.dc.html'];
fs.writeFileSync(P+'canvas.json',JSON.stringify(canvas));
console.log(Object.keys(cb).length,'boards');
