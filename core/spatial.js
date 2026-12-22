// Exact hierarchical position: signed cells plus integer millimetre offsets.
export const CELL=10n**18n;
export function normalize(cell,offset){const q=offset/CELL;let c=cell+q,r=offset%CELL;if(r<0n){c--;r+=CELL;}return {cell:c,offset:r};}
export function axis(mm){return normalize(0n,mm);}
export function add(a,mm){return normalize(a.cell,a.offset+mm);}
export function delta(a,b){return (a.cell-b.cell)*CELL+a.offset-b.offset;}
export function fromLocal(origin,local,scale){return origin.map((a,i)=>add(a,BigInt(Math.round(local[i]*scale))));}
export function toLocal(origin,p,scale){return p.map((a,i)=>Number(delta(a,origin[i]))/scale);}
export function sector(p,size){return p.map(a=>{const n=delta(a,axis(0n));return (n<0n?(n+1n)/size-1n:n/size).toString();});}
export function selfTest(){const a=axis(-1n),b=add(a,2n),o=[axis(10n**30n),axis(-(10n**30n)),axis(0n)],p=fromLocal(o,[1,-2,3],1000);return a.cell===-1n&&a.offset===CELL-1n&&delta(b,a)===2n&&toLocal(o,p,1000).join(',')==='1,-2,3'&&sector([axis(-1n)],100n)[0]==='-1';}
