importScripts('ascii-gpu.js?v=3','ascii-armillary.js?v=11');
/* Off-main-thread ASCII renderer: 3D armillary sculpture (hero) + twinkling starfield. */
const fields=new Map();
const atlasChars=[...new Set(' .·+'+(typeof ARM_CHARS==='string'?ARM_CHARS:''))].join('');
const atlasIndex=new Map([...atlasChars].map((c,i)=>[c,i]));
const armillary=typeof createArmillary==='function'?createArmillary():null;
const gpuCanvas=new OffscreenCanvas(1,1);
const sharedGPU=createAsciiGPU(gpuCanvas,atlasChars,'#ffffff');
let gpuWidth=0,gpuHeight=0,gpuDpr=0;
let hidden=false,reduced=false;
let surfaceResizes=0;
function render(f){
 const {ctx,gpu,w,h,tile,rows,cols,cell,mode,phase,pointer,clip,ink}=f;
 if(!w||!h||!clip||clip.right<=clip.left||clip.bottom<=clip.top)return;
 let cells=0,glyphs=0;
 if(gpu){
  if(gpuWidth!==tile.w||gpuHeight!==tile.h||gpuDpr!==f.dpr){
   gpuWidth=tile.w;gpuHeight=tile.h;surfaceResizes++;gpuDpr=f.dpr;
   gpuCanvas.width=Math.round(tile.w*f.dpr);gpuCanvas.height=Math.round(tile.h*f.dpr);
   gpu.resize(tile.w,tile.h,f.dpr);
  }
  gpu.setInk(ink);gpu.begin();
 }else{
  ctx.clearRect(0,0,tile.w,tile.h);
  ctx.font='700 10px SFMono-Regular, Consolas, monospace';
  ctx.fillStyle=ink;
 }
 if(mode==='armillary'&&armillary){
  const emit=(i,j,ch,alpha)=>{
   glyphs++;
   if(gpu)gpu.glyph(i*cell-tile.left,j*11+10-tile.top,atlasIndex.get(ch),alpha);
   else{ctx.globalAlpha=alpha;ctx.fillText(ch,i*cell-tile.left,j*11+10-tile.top);}
  };
  f.reducedFrame=reduced;
  cells=armillary.draw(f,emit);
 }else{
  // Twinkling ASCII starfield matching the hero armillary sky ('.', '·', '+')
  const i0=Math.max(0,Math.floor(clip.left/cell)),i1=Math.min(cols,Math.ceil(clip.right/cell));
  const j0=Math.max(0,Math.floor(clip.top/11)-1),j1=Math.min(rows,Math.ceil(clip.bottom/11)+1);
  const seed=Math.imul((f.id|0)+1,1597334677);
  const pAct=pointer&&pointer.active,pxp=pAct?pointer.x:0,pyp=pAct?pointer.y:0;
  const idxPlus=atlasIndex.get('+'),idxMid=atlasIndex.get('·'),idxDot=atlasIndex.get('.');
  for(let j=j0;j<j1;j++){
   const py=j*11+5.5;
   for(let i=i0;i<i1;i++){
    cells++;
    let hsh=(Math.imul(i,374761393)+Math.imul(j,668265263)+seed)|0;
    hsh=Math.imul(hsh^(hsh>>>13),1274126177);
    hsh^=hsh>>>16;
    const rnd=(hsh>>>0)/4294967296;
    let boost=0;
    if(pAct){
     const px=i*cell+cell*0.5;
     const pd=Math.hypot(px-pxp,py-pyp);
     if(pd<190)boost=1-pd/190;
    }
    if(rnd>=0.072+(boost>0.25?boost*0.03:0))continue;
    const tw=0.5+0.5*Math.sin(phase*(1.35+rnd*36)+rnd*300);
    if(tw<=0.26&&boost<0.35)continue;
    const isPlus=(tw>0.86&&rnd<0.024)||(boost>0.62&&rnd<0.04);
    const isMid=!isPlus&&(rnd<0.042||boost>0.42);
    const ch=isPlus?'+':isMid?'·':'.';
    const alpha=Math.min(1,0.22+tw*0.62+boost*0.32);
    if(gpu)gpu.glyph(i*cell-tile.left,j*11+10-tile.top,isPlus?idxPlus:isMid?idxMid:idxDot,alpha);
    else{ctx.globalAlpha=alpha;ctx.fillText(ch,i*cell-tile.left,j*11+10-tile.top);}
    glyphs++;
   }
  }
 }
 if(gpu)gpu.end();
 const bitmap=(gpu?gpuCanvas:f.canvas).transferToImageBitmap();
 postMessage({type:'image',id:f.id,tile:{...tile},bitmap},[bitmap]);
 f.frames++;f.cells=cells;f.glyphs=glyphs;
}
function run(now=performance.now()){
 if(hidden||reduced)return;
 for(const f of fields.values())if(f.visible){
  // The sculpture runs faster during its entrance, then settles to ~20fps with adaptive backoff.
  const minInterval=f.introActive?28:48;
  if(f.mode==='armillary'&&f.drawn&&now-f.drawn<Math.max(minInterval,(f.ms||0)*2.0)){continue;}
  f.drawn=now;
  f.phase+=f.last?Math.min((now-f.last)/1000,.1)*f.speed:0;f.last=now;
  const t0=performance.now();render(f);f.ms=Math.round((performance.now()-t0)*10)/10;
 }else f.last=0;
}
onmessage=({data:m})=>{
 if(m.type==='frame'){run(m.now);postMessage({type:'done'});return;}
 if(m.type==='init'){
  const gpu=sharedGPU,canvas=new OffscreenCanvas(1,1);
  fields.set(m.id,{...m,canvas,gpu,ctx:gpu?null:canvas.getContext('2d'),phase:0,last:0,frames:0,pointer:{active:false,x:0,y:0},visible:false});
  return;
 }
 if(m.type==='state'){
  hidden=m.hidden;reduced=m.reduced;
  for(const f of fields.values()){f.last=0;if(reduced&&f.visible)render(f);}
  return;
 }
 if(m.type==='layout'){
  for(const v of m.fields){
   const f=fields.get(v.id);if(!f)continue;
   if(v.w===undefined){f.visible=false;f.last=0;continue;}
   const resized=f.w!==v.w||f.h!==v.h||f.dpr!==v.dpr;
   const outputResized=!f.tile||f.tile.w!==v.tile.w||f.tile.h!==v.tile.h||f.dpr!==v.dpr;
   Object.assign(f,v);
   if(outputResized){f.canvas.width=Math.round(f.tile.w*f.dpr);f.canvas.height=Math.round(f.tile.h*f.dpr);if(!f.gpu)f.ctx.setTransform(f.dpr,0,0,f.dpr,0,0);}
   if(resized){f.cell=f.w<500?9:10;f.rows=Math.ceil(f.h/11);f.cols=Math.ceil(f.w/f.cell);}
   if(reduced&&f.visible)render(f);
  }
  return;
 }
 if(m.type==='pointer'){const f=fields.get(m.id);if(f)f.pointer=m.pointer;return;}
 if(m.type==='ink'){for(const v of m.fields){const f=fields.get(v.id);if(f){f.ink=v.ink;if(reduced&&f.visible)render(f);}}return;}
 if(m.type==='stats')postMessage({type:'stats',fields:[...fields.values()].map(f=>({id:f.id,backend:f.gpu?'webgl2':'canvas2d',gpu:f.gpu?.inspect(),surfaceResizes,tile:f.tile,frames:f.frames,ms:f.ms,cells:f.cells,glyphs:f.glyphs,totalCells:f.rows*f.cols,visible:f.visible,phase:f.phase}))});
};
