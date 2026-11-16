'use strict';
// Original MERP Alt 1 particle/orbit renderer, adapted only for MAPS login lifecycle.
(() => {
 let dispose=null;
 function destroy(){dispose?.();dispose=null}
 function mount(){destroy();
 const canvas=document.getElementById('maps-connected-globe');if(!canvas)return;const ctx=canvas.getContext('2d');
 if(!ctx)return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let seed=8127;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
 const points=[],orbits=[],links=[];
 for(let i=0;i<1100;i++){const y=random()*2-1,a=random()*Math.PI*2,r=Math.sqrt(1-y*y);points.push([Math.cos(a)*r,y,Math.sin(a)*r,.55+random()*.65]);}
 // Great-circle paths with independent inclinations and moving satellite points.
 for(let i=0;i<15;i++)orbits.push({tilt:random()*Math.PI,turn:random()*Math.PI*2,radius:i<11?1:1.08+random()*.15,phase:random()*Math.PI*2,speed:.15+random()*.18});
 for(let i=0;i<points.length;i+=19){let best=-1,distance=10;for(let j=i+1;j<points.length;j++){const a=points[i],b=points[j],d=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);if(d<distance&&d>.09){distance=d;best=j;}}if(best>=0&&distance<.25)links.push([i,best]);}
 let width=0,height=0,angle=.4,elapsed=0,frame=0,last=0;
 function rotate(x,y,z){const c=Math.cos(angle),s=Math.sin(angle),xx=x*c+z*s,zz=z*c-x*s;return[xx,y*.978-zz*.208,y*.208+zz*.978];}
 function orbital(o,t){const x=Math.cos(t)*o.radius,y=Math.sin(t)*Math.cos(o.tilt)*o.radius,z=Math.sin(t)*Math.sin(o.tilt)*o.radius;return rotate(x*Math.cos(o.turn)-y*Math.sin(o.turn),x*Math.sin(o.turn)+y*Math.cos(o.turn),z);}
 function draw(){
  ctx.clearRect(0,0,width,height);
  const radius=Math.min(width,height)*.39,cx=width/2,cy=height/2;
  const screen=p=>[cx+p[0]*radius,cy+p[1]*radius,p[2]];
  const projected=points.map(([x,y,z,size])=>[...screen(rotate(x,y,z)),size]);
  // Curves remain delicate; their back halves fade to convey a transparent sphere.
  for(const o of orbits){let previous=screen(orbital(o,0));for(let j=1;j<=100;j++){const next=screen(orbital(o,j/100*Math.PI*2));ctx.strokeStyle=`rgba(255,255,255,${.045+(Math.max(-1,(previous[2]+next[2])/2)+1)*.075})`;ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(previous[0],previous[1]);ctx.lineTo(next[0],next[1]);ctx.stroke();previous=next;}}
  for(const [i,j] of links){const a=projected[i],b=projected[j];ctx.strokeStyle=`rgba(255,255,255,${.045+((a[2]+b[2])/2+1)*.055})`;ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}
  projected.sort((a,b)=>a[2]-b[2]).forEach(([x,y,z,size])=>{const alpha=.16+(z+1)*.30;ctx.fillStyle=`rgba(255,255,255,${alpha})`;ctx.beginPath();ctx.arc(x,y,size*(.65+(z+1)*.28),0,Math.PI*2);ctx.fill();});
  for(const o of orbits){const [x,y,z]=screen(orbital(o,o.phase+elapsed*o.speed));const alpha=.3+(Math.min(1,z)+1)*.28;const glow=ctx.createRadialGradient(x,y,0,x,y,5);glow.addColorStop(0,`rgba(255,255,255,${alpha*.6})`);glow.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=glow;ctx.fillRect(x-5,y-5,10,10);ctx.fillStyle=`rgba(255,255,255,${alpha})`;ctx.beginPath();ctx.arc(x,y,1.25,0,Math.PI*2);ctx.fill();}
 }
 function tick(time){const dt=Math.min(time-last,50)/1000;angle+=dt*.055;elapsed+=dt;last=time;draw();frame=requestAnimationFrame(tick);}
 function sync(){cancelAnimationFrame(frame);draw();if(!motion.matches&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick);}}
 function resize(){const box=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);width=box.width;height=box.height;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw();}
 const observer=new ResizeObserver(resize);observer.observe(canvas);motion.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);resize();sync();
 dispose=()=>{cancelAnimationFrame(frame);observer.disconnect();motion.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);};
 }
 window.MAPSLoginGlobe={mount,destroy};
})();
