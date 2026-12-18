// Indexed by Match.players id. Match numbers and union locals are distinct.
// Palette order is shirt, shade, highlight, shorts, trim.
const home=[
  {name:'IBEW Local 103',badge:'IBEW',local:'103',player:'Wilson',number:8,city:'Boston',
    colors:['#0864ec','#08285e','#31f4fa','#10265a','#ffe338']},
  {name:'SMART Local 17',badge:'SMART',local:'17',player:'Luna',number:9,city:'Boston',
    colors:['#1551be','#152260','#9aeaff','#12214f','#eafcff']},
  {name:'Ironworkers Local 7',badge:'IRONWORKERS',local:'7',player:'Kai',number:7,city:'Boston',
    colors:['#009fcf','#111f52','#66f3ff','#0a1e47','#ffca4d']},
  {name:'CUPE Local 79',badge:'CUPE',local:'79',player:'GK',number:1,city:'Toronto',
    colors:['#19bd73','#045856','#9ff360','#063b43','#e0ff8d']},
  {name:'Sheet Metal Workers & Roofers Local 30',badge:'LOCAL 30',local:'30',player:'Rio',number:10,city:'Toronto',
    colors:['#c3141d','#71060c','#fa3a33','#201328','#070912']},
  {name:'ATU Local 113',badge:'ATU',local:'113',player:'Mae',number:6,city:'Toronto',
    colors:['#f23425','#96152b','#ff7c44','#4f1d39','#fff5db']},
  {name:'SMART Local 540',badge:'SMART',local:'540',player:'Jay',number:4,city:'Toronto',
    colors:['#db2042','#740d34','#ff6d69','#440e2b','#ffdf86']},
  {name:'Ironworkers Local 721',badge:'IRONWORKERS',local:'721',player:'GK',number:1,city:'Toronto',
    colors:['#f8850d','#812c1e','#ffd130','#3c1e2c','#ffed9b']}
]

// A visiting strip changes the blue team's uniforms only. Every slot keeps
// its match identity and team so that both peers can choose their own view.
const visitors=[
  {name:'IBEW Local 3',badge:'IBEW',local:'3',colors:['#1946db','#10144d','#49abff','#111539','#ff9637']},
  {name:'SMART Local 28',badge:'SMART',local:'28',colors:['#2288d3','#123563','#79f6fa','#132146','#ddedff']},
  {name:'Ironworkers Local 40',badge:'IRONWORKERS',local:'40',colors:['#152b68','#10163d','#2a78db','#11234a','#ffbe50']},
  {name:'TWU Local 100',badge:'TWU',local:'100',colors:['#098470','#052c40','#3addc0','#101b36','#ffce3f']}
].map((kit,i)=>({...home[i],...kit,city:'New York City',visiting:true})).concat(home.slice(4))
export let kits=home
export function setVisitors(active){
  kits=active?visitors:home
}

const cream='#fffdef',ink='#0a1226'
function art(c,d,fill,stroke,width=4){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  return p
}
function letters(c,text,x,y,size,maxWidth,color,outline=null,w=10){
  c.font='1000 '+size+'px Arial, sans-serif'
  c.textBaseline='middle';c.textAlign='center'
  if(outline){c.strokeStyle=outline;c.lineWidth=w;c.strokeText(text,x,y,maxWidth)}
  c.fillStyle=color;c.fillText(text,x,y,maxWidth)
}
function rect(c,x,y,w,h,color){
  c.fillStyle=color;c.fillRect(x,y,w,h)
}
function wash(c,x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}

// The raglan cut follows the submitted 2026 Local 30 artwork.
// All markings use that drawing's coordinates and scale with the canvas.
const silhouette='M592 126 Q714 149 833 126 L874 164 Q937 198 1043 219 Q1094 229 1108 254 L1299 599 1103 721 1024 589 1025 1297 C1025 1372 404 1372 404 1297 L405 589 326 721 129 599 318 254 Q332 229 384 219 Q490 198 553 164Z'
const sleeve='M553 164 Q490 198 384 219 Q332 229 318 254 L129 599 326 721 405 589 C450 535 384 368 570 209Z'

export function drawKit(c,id,back=false){
  const kit=kits[id]
  c.save()
  c.translate(200,200); c.scale(.294,.294); c.translate(-714,-739)
  c.lineJoin='round';c.lineCap='round'
  const cut=new Path2D(silhouette)
  if(!back)cut.addPath(new Path2D('M601 173 Q714 194 823 173 Q788 279 714 306 Q640 279 601 173Z'))
  c.strokeStyle=ink;c.lineWidth=5;c.stroke(cut)
  c.clip(cut,'evenodd')
  rect(c,120,110,1190,1270,kit.colors[0])
  if(id===4)local30(c,back)
  else custom(c,id,kit,back)
  sleeves(c,id,kit)
  seams(c,id,kit,back)
  c.restore()
}

function local30(c,back){
  if(back){
    rect(c,0,0,1430,1400,'#72070b')
    c.save();c.translate(496,333);c.scale(.815,.815)
    toolPrint(c)
    c.restore()
    return
  }
  rect(c,0,0,1430,1400,wash(c,0,176,0,1350,'#b4121a','#bb141b','#9e1014'))
  art(c,'M413 260 L668 375 670 396 456 336 447 404 596 466 683 409 685 314 575 211Z M754 347 L940 226 990 396 753 460Z','#c4161d')
  art(c,'M558 223 L714 357 893 245 957 274 735 413 715 409Z','#95101969')
  art(c,'M668 317 L756 322 756 499 714 519 668 499Z','#9f0f16')
  art(c,'M405 521 L714 692 1020 526 1020 576 835 678 835 780 723 702 696 718 413 627Z','#a21118')
  art(c,'M408 519 L468 545 498 626 694 719 418 646Z M835 676 L1020 585 1020 726 855 845 835 779Z','#c5161d')
  art(c,'M415 735 L542 809 695 719 419 652Z','#b01218')
  art(c,'M414 875 L575 840 632 883 570 897 654 942 735 927 1016 722 1016 775 873 850 865 904 1016 816 1016 854 869 951 883 998 1016 961 1016 1063 708 1047 414 1100 414 1063 567 1048 414 1002 414 952 579 951 493 897 413 897Z',wash(c,0,730,0,1073,'#a11119','#810a0e'))
  art(c,'M415 876 L575 842 498 782 415 804Z M572 897 L636 882 736 927 651 942Z M501 964 L619 946 744 1016 630 1035Z M692 1037 L885 994 1016 1048 1016 1067Z M416 1004 L563 1047 414 1067Z','#c2151c')
  art(c,'M655 946 L730 931 855 897 872 947 774 988Z','#b3141a')
  art(c,'M416 1207 L742 1063 1019 1095 1019 1240 886 1148 820 1231 719 1073 416 1276Z','#7d090e')
  art(c,'M719 1073 L1019 1207 1019 1360 894 1360Z','#8e0a10ac')
  c.save();c.translate(786,363);c.scale(.39,.39)
  maple(c)
  c.restore()
}

function maple(c){
  const leaf='M216 70 L246 121 273 105 260 190 297 154 306 176 352 165 339 216 355 226 285 282 296 316 222 304 222 326 H210 V304 L136 316 145 282 77 226 94 216 80 165 125 176 136 154 173 190 159 105 187 121 Z'
  art(c,leaf,'#d92128','#170e17',17)
  art(c,leaf,null,cream,6)
  const buildings=[13,20,28,14,11,26,10,7,15,18,7,26,13,18,30,9,16,31,11,23,7]
  buildings.forEach((h,i)=>rect(c,101+11*i,225-h,10,h,cream))
  art(c,'M211 224 L214 158 H210 V151 H214 L216 94 218 151 H222 V158 H218 L221 224Z',cream)
  letters(c,'LOCAL 30',216,253,36,194,cream)
  const ribbon='M81 316 H351 Q364 316 364 330 V335 Q364 346 351 346 H81 Q68 346 68 335 V330 Q68 316 81 316Z'
  art(c,ribbon,'#ce2026','#140f17',16)
  art(c,ribbon,null,cream,5)
  letters(c,'SHEET METAL WORKERS & ROOFERS',216,332,15,274,cream)
}

function toolPrint(c){
  const print=new Path2D(
    'M52 40 H77 V112 H115 V133 H52Z '+
    'M169 37 C233 37 235 135 169 135 C104 135 104 37 169 37Z M169 57 C137 57 137 115 169 115 C202 115 202 57 169 57Z '+
    'M318 61 L296 72 C283 46 250 54 250 86 C250 116 280 127 296 101 L318 111 C295 155 225 137 225 86 C225 35 295 16 318 61Z '+
    'M318 133 L350 40 H380 L414 133 H389 L384 118 H349 L343 133Z M356 98 H377 L366 65Z M423 40 H448 V112 H486 V133 H423Z '+
    'M52 296 V259 C52 140 239 133 239 260 V340 Q239 366 207 393 Q239 407 239 442 V504 C239 630 52 630 52 504 V468 H117 V507 C117 550 175 550 175 507 V438 Q175 404 143 404 H126 V347 H146 Q175 347 175 316 V260 C175 218 117 218 117 260 V296Z '+
    'M297 260 C297 138 486 138 486 260 V505 C486 628 297 628 297 505Z M361 260 V505 C361 547 421 547 421 505 V260 C421 217 361 217 361 260Z')
  c.save()
  c.clip(print,'evenodd')
  const tools='M-36 -37 L36 36 M-20 -39 L-35 -48 -42 -40 -43 -33 -23 -25Z M29 34 L40 23 52 43 39 52Z M-35 37 L35 -37 M26 -44 L44 -27 50 -32 31 -51Z M-45 26 L-24 47 -31 54 -53 33Z M-2 -43 H2 V44 H-2Z M-10 43 H10 V52 H-10Z'
  const snips='M-26 -42 L7 4 20 22 Q45 16 28 37 Q12 47 14 26 L-4 7 -30 -14Z M26 -42 L-7 4 -20 22 Q-45 16 -28 37 Q-12 47 -14 26 L4 7 30 -14Z'
  for(let i=-1;i<4;i++)for(let j=-1;j<5;j++){
    c.save();c.translate(155+i*165,218+j*196)
    art(c,tools,null,cream,2.6)
    c.translate(83,99);art(c,snips,null,cream,2.7)
    c.rotate(.81);art(c,'M-2 -53 H2 V53 H-2Z M-9 -59 H9 V-51 H-9Z M-9 52 H9 V67 H-9Z',null,cream,2.6)
    c.restore()
  }
  c.restore()
  c.strokeStyle=cream;c.lineWidth=3.1;c.stroke(print)
}

function sleeves(c,id,kit){
  const [base,dark,lit,,trim]=kit.colors
  for(const s of [-1,1]){
    c.save()
    if(s<0){c.translate(1428,0);c.scale(-1,1)}
    const shape=art(c,sleeve,id===4?'#900e13':dark)
    c.clip(shape)
    if(id===4){
      for(let x=-170;x<550;x+=16)art(c,'M'+x+' 690 l380 -565',null,'#57091a',8)
      art(c,'M242 702 L374 575 426 535 361 700Z','#8e0c12')
    }else{
      c.translate(129,599);c.rotate(.553)
      if(id===0||id===5){
        rect(c,0,-476,37,405,lit)
        rect(c,44,-476,10,405,trim)
        art(c,'M70 -110 L169 -318 110 -305 200 -488 H108 L38 -231 92 -252Z',id===0?base:lit)
      }else if(id===2||id===7){
        for(let i=-5;i<0;i++){
          c.save();c.translate(0,100*i)
          art(c,'M0 0 L230 100 M230 0 L0 100',null,base,21)
          c.restore()
        }
      }else{
        for(let i=-500;i<0;i+=26)art(c,'M0 '+i+' l120 60 135 -40',null,base,10)
      }
      rect(c,-10,-86,270,13,lit)
      rect(c,-10,-60,270,11,trim)
      rect(c,-10,-32,270,44,base)
    }
    if(id===4)art(c,'M126 598 L150 562 348 689 325 724Z','#010005')
    c.restore()
  }
}

function seams(c,id,kit,back){
  const [,dark,lit,,trim]=kit.colors
  const accent=id===4?'#d0131a':trim
  art(c,'M405 590 L405 1322 M1024 590 L1024 1322',null,id===4?'#070512':dark,25)
  const stitch='M405 1281 C540 1336 891 1336 1025 1281 M149 562 L348 687 M1081 687 L1276 562 M411 599 C456 539 393 354 605 182 M1017 599 C972 539 1035 354 823 182'
  c.setLineDash([9,12]);art(c,stitch,null,'#ffffff60',3.3)
  c.setLineDash([])
  art(c,'M405 1292 C540 1347 891 1347 1025 1292',null,'#ffffff43',4)
  if(back){
    art(c,'M534 171 Q714 228 894 171 L830 106 H590Z',accent,'#16182099',3)
  }else{
    art(c,'M590 118 Q714 150 839 118 L835 171 Q714 196 592 171Z',accent,'#141822aa',4)
    art(c,'M592 126 C600 214 664 289 714 306 C764 289 822 214 833 126 L874 164 Q847 275 714 357 Q581 275 553 164Z',accent,'#172237aa',4)
    if(id!==4)art(c,'M563 163 Q595 271 714 340 Q833 270 864 163',null,dark,9)
  }
  art(c,'M411 591 C449 525 386 366 565 207 M1017 591 C979 525 1042 366 863 207',null,id===4?'#ffffff24':lit,3)
}

function custom(c,id,kit,back){
  const [base,dark,lit,,trim]=kit.colors
  rect(c,400,130,630,1240,wash(c,0,140,0,1350,base,base,dark))
  if(kit.visiting){
    if(id===0){
      // Power lines and an orange flash.
      for(let i=0;i<6;i++)art(c,'M'+(480+52*i)+' 180 l-90 1150',null,lit,7)
      art(c,'M1040 255 L650 785 H765 L442 1312 895 723 H772 L1050 410Z',trim,ink,11)
    }else if(id===1){
      // Standing seams with a broad folded sash.
      for(let x=437;x<1100;x+=70){
        rect(c,x,159,12,1190,'#0815394d')
        rect(c,x+12,159,4,1190,lit)
      }
      art(c,'M400 365 L1030 839 V1065 L400 591Z',dark,trim,17)
      art(c,'M400 400 L1030 875',null,lit,12)
    }else if(id===2){
      // Riveted vertical girders.
      for(const x of [412,872]){
        rect(c,x,156,148,1194,lit)
        rect(c,x+26,156,96,1194,dark)
        for(let y=297;y<1320;y+=81)for(const dx of [12,134]){
          c.beginPath();c.arc(x+dx,y,7,0,Math.PI*2);c.fillStyle=trim;c.fill()
        }
      }
      art(c,'M392 950 L560 1242 H870 L1038 950',null,trim,21)
    }else{
      // Subway route stripes and transfer stations.
      for(let j=0;j<3;j++){
        const x=446+47*j
        art(c,'M'+x+' 120 V563 Q'+x+' 683 '+(x+82)+' 745 l248 210 q82 74 82 163 V1380',null,[trim,lit,dark][j],31)
      }
      for(const [x,y] of [[493,479],[823,1174]]){
        c.beginPath();c.arc(x,y,37,0,Math.PI*2);c.fillStyle=cream;c.fill()
        c.strokeStyle=ink;c.lineWidth=14;c.stroke()
      }
    }
  }else if(id===0){
    for(const [offset,width,col] of [[0,0,lit],[-53,15,dark],[-95,0,trim]]){
      c.save();c.translate(offset,width)
      art(c,'M357 142 L647 588 540 565 915 1044 786 994 1107 1307 762 1066 847 1080 445 619 580 654 344 358Z',col)
      c.restore()
    }
    for(let i=0;i<6;i++)art(c,'M'+(1000+i*19)+' 176 l-166 275',null,lit,6)
  }else if(id===1){
    for(let i=0;i<12;i++){
      const y=330+i*91
      art(c,'M396 '+y+' l318 110 318 -110 v42 l-318 110 -318 -110Z',i%4===0?lit:'#ffffff28')
    }
  }else if(id===2||id===7){
    for(let i=0;i<4;i++){
      const x=409+i*168
      rect(c,x,100,68,1280,dark)
      for(let j=376;j<1400;j+=93)art(c,'M'+x+' '+j+' l68 85 m0 -85 l-68 85',null,'#ffffff30',9)
    }
    art(c,'M395 391 L714 521 1038 391 1038 484 714 615 395 484Z',trim)
  }else if(id===3){
    for(let y=223;y<1412;y+=97)for(let x=369;x<1100;x+=97){
      const dx=x+(y%2)*48
      art(c,'M'+dx+' '+y+' l46 -49 -46 -48 -46 48Z',x%2?'#caff6445':'#0235405c')
    }
    art(c,'M386 427 L1037 598 1037 921 386 750Z',dark)
  }else if(id===5){
    rect(c,410,522,603,245,cream)
    rect(c,410,539,603,15,dark)
    rect(c,410,731,603,15,dark)
    for(const x of [458,498,922,962])rect(c,x,769,10,608,lit)
  }else{
    for(let y=192;y<1348;y+=58)art(c,'M399 '+y+' l640 -370',null,'#ffa98a5a',11)
    art(c,'M418 901 L1016 468 V692 L417 1125Z',dark)
    art(c,'M418 915 L1016 482 M418 1110 L1016 678',null,trim,17)
  }
  const shadow=wash(c,410,0,1015,0,'#040d345e','#ffffff12','#ffffff04','#01041c5e')
  rect(c,400,180,630,1183,shadow)
  if(back){
    letters(c,kit.badge,714,423,111,510,cream,ink,16)
    letters(c,'L O C A L',714,535,57,390,trim,ink,13)
    number(c,kit.local,834,370,trim)
    letters(c,id===6?'SOUTH CENTRAL ONTARIO':kit.city.toUpperCase(),714,1130,50,412,cream,ink,10)
  }else{
    letters(c,kit.badge,714,650,id===2||id===7?90:138,537,id===5?dark:cream,id===5?null:ink,20)
    number(c,kit.number,949,285,trim)
    art(c,'M798 360 H958 L945 472 878 523 811 472Z',dark,cream,8)
    // Small woven label and twin shoulder bars.
    rect(c,460,1212,118,54,ink)
    rect(c,467,1219,104,6,trim)
    letters(c,'UNION CUP',519,1243,18,98,cream)
    for(let y=0;y<2;y++)art(c,'M479 '+(416+30*y)+' l91 18 12 -19 -91 -18Z',y?trim:cream,ink,2)
    letters(c,'LOCAL',878,394,32,129,trim)
    letters(c,kit.local,878,450,75,122,cream)
  }
}

// Cut vinyl with beveled corners, keylines and an offset shadow. Explicit
// paths keep the locker numbers consistent while web fonts are loading.
const digits=[
  'M0 17 L17 0 H63 L80 17 V115 L63 132 H17 L0 115Z M25 29 L30 23 H50 L55 29 V103 L50 109 H30 L25 103Z',
  'M4 23 L34 0 H56 V109 H77 V132 H4 V109 H29 V35 L4 49Z',
  'M0 17 L17 0 H63 L80 17 V57 L25 102 V109 H80 V132 H0 V92 L55 47 V29 L50 23 H30 L25 29 V42 H0Z',
  'M0 17 L17 0 H63 L80 17 V55 L69 66 80 77 V115 L63 132 H17 L0 115 V92 H25 V103 L30 109 H50 L55 103 V83 L49 77 H29 V55 H49 L55 49 V29 L50 23 H30 L25 29 V40 H0Z',
  'M0 65 L22 0 H48 L25 67 V76 H48 V35 H72 V76 H82 V99 H72 V132 H48 V99 H0Z',
  'M0 0 H80 V23 H25 V49 H62 L80 66 V115 L63 132 H17 L0 115 V95 H25 V103 L30 109 H50 L55 103 V78 L50 72 H0Z',
  'M0 17 L17 0 H63 L80 17 V37 H55 V29 L50 23 H30 L25 29 V51 H63 L80 68 V115 L63 132 H17 L0 115Z M25 74 V103 L30 109 H50 L55 103 V79 L50 74Z',
  'M0 0 H80 V26 L40 132 H12 L52 23 H25 V42 H0Z',
  'M0 17 L17 0 H63 L80 17 V55 L69 66 80 77 V115 L63 132 H17 L0 115 V77 L11 66 0 55Z M25 29 L30 23 H50 L55 29 V49 L50 55 H30 L25 49Z M25 83 L30 77 H50 L55 83 V103 L50 109 H30 L25 103Z',
  'M0 17 L17 0 H63 L80 17 V115 L63 132 H17 L0 115 V94 H25 V103 L30 109 H50 L55 103 V80 H17 L0 63Z M25 29 L30 23 H50 L55 29 V57 H30 L25 51Z'
]
function number(c,value,y,height,accent){
  const text=String(value),w=text.length*98-18
  c.save();c.translate(714,y);c.scale(Math.min(510/w,height/132),height/132)
  c.translate(-w/2,-66);c.lineJoin='miter';c.miterLimit=2
  for(const digit of text){
    const p=new Path2D(digits[Number(digit)])
    c.save();c.translate(3,4);c.strokeStyle=ink;c.lineWidth=8;c.stroke(p);c.restore()
    c.strokeStyle=ink;c.lineWidth=10;c.stroke(p)
    c.strokeStyle=accent;c.lineWidth=5;c.stroke(p)
    c.strokeStyle=ink;c.lineWidth=3;c.stroke(p)
    c.fillStyle=cream;c.fill(p,'evenodd')
    c.translate(98,0)
  }
  c.restore()
}
