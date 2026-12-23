// The artwork is bundled locally. A missing image leaves the trade lettering
// in place, and the other cities never need to load the Manhattan artwork.
export const locals=[
  {id:'ibew',file:'ibew.svg',title:'LOCAL 3',trade:'ELECTRICAL WORKERS',color:'#104da0'},
  {id:'twu',file:'twu.png',title:'TWU 100',trade:'TRANSIT WORKERS',color:'#006341'},
  {id:'dc37',file:'dc37.svg',title:'DC 37',trade:'PUBLIC EMPLOYEES',color:'#102950'},
  {id:'smart',file:'smart.avif',title:'LOCAL 28',trade:'SHEET METAL WORKERS',color:'#493ba1'},
  {id:'nycdcc',file:'nycdcc.png',title:'NYC',trade:'CARPENTERS',color:'#163c75'}
]
let loaded
export function loadLocals(){
  return loaded??=Promise.all(locals.map(async local=>{
    const image=new Image()
    image.src=new URL('../assets/locals/'+local.file,import.meta.url)
    try{
      await image.decode()
      local.image=image
    }catch{}
  }))
}

export function logo(c,{id,image},x,y,width,height){
  if(!image)return
  // The TWU header contains the roundel to the left of the site wordmark.
  const [u,v,w,h]=id==='twu'?[16,28,110,110]:[0,0,image.naturalWidth,image.naturalHeight]
  const k=Math.min(width/w,height/h)
  c.drawImage(image,u,v,w,h,x-w*k/2,y-h*k/2,w*k,h*k)
}
