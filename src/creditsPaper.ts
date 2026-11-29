type Point = readonly [number, number]
type Point3 = readonly [number, number, number]

const cast = [
  {
    name: 'Mounika', paper: '#c7677d', shade: '#683449', gleam: '#f0a7ad', skin: '#da9b80', hair: '#32263e',
    face: 'M-30-71Q-33-95-9-109L11-105Q28-86 28-69L39-57 27-53 24-37 7-29 4-12-23-8-20-35Q-35-48-30-71Z',
    hairCut: 'M-34-48L-42-72Q-45-84-40-97Q-61-125-36-139Q-18-148-8-123Q13-124 29-102L27-79Q11-82 5-101Q-4-82-27-64L-25-51Q-33-33-33-12L-50 34-65 26Q-51-9-51-27Z',
    eye: 'M12-65Q19-70 25-66M12-47Q20-44 25-47M-22-108Q-4-111 12-103M-43-26L-52 7',
    jacket: 'M-22-14Q-59-3-62 24L-58 79-46 127Q-20 147 47 122L35 64 42 19Q36-2 8-18Q-1-4-22-14Z',
    facing: 'M-31-10Q-11 40 46 77L47 104Q-16 57-50-2ZM-56 78Q-40 112 42 110L48 129Q-14 142-46 127Z',
    stitch: 'M-41 0Q-2 53 35 68M-54 83Q-32 116 40 117',
    legs: 'M-46 111L-58 164-80 207-58 215-25 170-8 128ZM12 121L23 175 44 213 71 211 55 170 48 113Z',
    shoes: 'M-78 201L-97 217-98 224H-56L-52 210ZM44 207L43 222 91 222Q88 213 70 211Z',
    rearArm: 'M-53 19Q-73 34-90 68L-102 110-87 114-64 76-38 45Z',
    rearHand: 'M-101 106Q-109 113-112 122Q-115 130-111 133Q-108 134-105 129L-102 123-104 134Q-102 138-99 134L-92 123Q-89 120-87 111Z',
    gesture: 'M26 7Q61 8 82 24L110-9 124 6 91 53Q61 57 23 37Z',
    hand: 'M107-7Q109-20 119-30L123-28 121-14 132-21Q137-21 133-15L125 0 116 7Z',
    pivot: [28,18], gestureAngles: [-39, 14, -9],
    nameOffset: -12,
  },
  {
    name: 'Kamsi', paper: '#788284', shade: '#424250', gleam: '#b7c7bb', skin: '#ba846c', hair: '#2b2735',
    face: 'M-36-76Q-33-101-10-103Q17-106 26-80L28-66 39-58 28-53 24-43Q16-31-1-29L-1-11-26-8-25-41Q-40-50-36-76Z',
    hairCut: 'M-35-49Q-48-51-45-69Q-55-78-45-88Q-49-106-33-110Q-30-126-14-120Q-4-132 11-122Q24-124 30-111Q40-103 29-91L19-89 10-96Q-2-86-13-94Q-14-81-28-76L-25-57Z',
    eye: 'M8-71q8-4 16 0m-11 3q3-2 6 0m-9 22q8 4 13 0m-62-56q10-7 21-4m12-9q10-4 17 2',
    jacket: 'M-39-4L-23-16-2-18 23-9 49 11 56 54 47 116-48 125-59 71-59 23Z',
    facing: 'M-21-13L-40 3-13 29-25 39 3 110 4-13ZM9-14L27 1 16 30 28 36 5 104 8-13Z',
    stitch: 'M-41 82l20-7m44-1 20-7m-58 9l11 9',
    legs: 'M-43 111L-70 157-83 206-62 217-38 173-7 140 3 180 29 218 54 213 42 173 44 108Z',
    shoes: 'M-83 204L-94 216Q-105 220-103 226H-62L-58 215ZM29 213L31 226H72Q68 220 53 215Z',
    rearArm: 'M-49 15Q-70 22-77 63Q-79 79-74 94L-72 110-54 108Q-54 82-53 68L-28 34Z',
    rearHand: 'M-72 105L-75 119Q-75 127-65 132Q-62 134-60 131L-64 123-57 127Q-53 127-54 123L-58 116-54 109Z',
    gesture: 'M40 10Q64 16 63 48L58 78 94 88 88 107 43 99Q30 94 36 59L22 37Z',
    hand: 'M89 88l14-10 11 3 10 4q5 4 0 7l-17-2 2 8-20 7Z',
    pivot: [39,23], gestureAngles: [25, -32, 0],
    nameOffset: -4,
  },
  {
    name: 'Pranave', paper: '#897498', shade: '#4c3c67', gleam: '#c0b2c6', skin: '#c38d74', hair: '#29263a',
    face: 'M-34-76Q-31-100-9-107Q16-112 24-88L29-69 40-61 29-57 32-47Q22-36 7-29L6-11-23-7-20-35Q-40-48-34-76Z',
    hairCut: 'M-37-52Q-52-69-42-87Q-48-106-24-116Q-4-133 15-116Q36-122 40-108Q42-95 24-89Q16-88 10-97Q-6-86-24-81L-27-55Z',
    eye: 'M12-71q8-5 15 0M11-48q9 5 16-1M-23-43Q-9-37 4-31Q18-32 28-42M-26-108q12-9 28-6',
    jacket: 'M-39-5L-22-14 4-20 36-12Q61 7 60 34L49 77 60 119Q7 139-50 117L-44 75-59 35Z',
    facing: 'M-26-12L3 20 26-14 40-7 7 38-40-1ZM-47 106Q1 124 55 106L60 119Q9 140-50 117Z',
    stitch: 'M-34 78l14 8m45-5 20-9m-77 29 17 5m24 4 20-4',
    legs: 'M-44 111L-41 167-21 215 6 212-5 166 5 144 33 175 45 213 68 208 62 171 48 113Z',
    shoes: 'M-20 210Q-38 216-45 223H5L7 210ZM44 207l-4 16h47q-5-8-19-14Z',
    rearArm: 'M-46 8Q-66 24-70 60Q-72 76-64 89L-57 102-42 96-48 82Q-55 74-50 57L-24 22Z',
    rearHand: 'M-57 98L-60 113Q-60 121-53 124Q-49 124-49 120L-52 114-44 117Q-39 116-42 112L-48 107-42 100Z',
    gesture: 'M40-5Q64 2 74 23L71 59 46 91 29 78 50 46 48 34 24 24Z',
    hand: 'M29 76Q20 70 11 74L2 84 9 87 19 82 18 92 27 96 44 91 47 82Z',
    pivot: [36,16], gestureAngles: [-50, 13, -7],
    nameOffset: -15,
  },
  {
    name: 'Krishna', paper: '#bd8b67', shade: '#765049', gleam: '#ecd0a4', skin: '#e1ac85', hair: '#392d3c',
    face: 'M-31-74Q-26-104-4-108Q20-107 27-84L26-70 35-62 25-56 26-48Q18-36 7-35L8-17-20-9-20-40Q-36-47-31-74Z',
    hairCut: 'M-33-48Q-45-65-42-86Q-42-102-28-110Q-10-127 9-120Q24-120 35-137Q42-116 29-104L35-95Q20-88 7-97Q1-84-21-80L-25-55Z',
    eye: 'M9-72l14-2m-13 24 11 2M-30-103Q-16-117 5-112M13-112l15-8',
    jacket: 'M-46-4L-24-18 7-19 37-13 54 4 54 78 43 126-46 119-54 61Z',
    facing: 'M-26-15l18 18 14-16 26-1-18 32-17-9-17 11-16-18ZM9 20h5v99H9Z',
    stitch: 'M19 30h23v32H19M-37 97l31 3m19 1 26-7',
    legs: 'M-42 111L-71 163-97 199-78 212-46 181-9 139 21 171 44 186 60 171 35 137 44 112Z',
    shoes: 'M-95 197q-14 9-27 9v7q24 12 41 8l9-15ZM46 174l-11 13 31 25 14-6-18-34Z',
    rearArm: 'M-45 5Q-62 10-77 43L-114 43-114 62-63 67-25 36Z',
    rearHand: 'M-112 44L-122 39-134 40Q-139 41-139 44L-128 46-143 49Q-146 52-141 53L-127 52-135 57Q-136 61-131 61L-118 57-112 59Z',
    gesture: 'M40-3Q57 4 69 23L91 12 104-19 122-13 112 33 69 54Q50 43 28 29Z',
    hand: 'M103-17l-1-18 11-16 4 2-5 17 8-6 13-1 2 5-12 7-3 14Z',
    pivot: [38,10], gestureAngles: [40, -21, 2],
    nameOffset: -18,
  },
] as const

export const team = cast.map(({ name }) => ({ name }))
type Person = typeof cast[number]
const paths = new Map<string, Path2D>()
function path(svg: string) {
  let shape = paths.get(svg)
  if (!shape) { shape = new Path2D(svg); paths.set(svg, shape) }
  return shape
}

const ease = (t:number,a:number,b:number) => {
  const f=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return f*f*(3-2*f)
}
const mix = (a:number,b:number,t:number) => a+(b-a)*t
const radians = Math.PI/180

function noisePaper(ctx: CanvasRenderingContext2D) {
  const tile=document.createElement('canvas')
  tile.width=128
  tile.height=128
  const grain=tile.getContext('2d')!
  const data=grain.createImageData(tile.width,tile.height)
  let seed=121
  for(let i=0;i<data.data.length;i+=4) {
    seed=(1664525*seed+1013904223)>>>0
    const n=seed>>>24
    data.data[i]=n<124?19:255
    data.data[i+1]=n<124?9:228
    data.data[i+2]=n<124?24:204
    data.data[i+3]=n%30
  }
  grain.putImageData(data,0,0)
  grain.strokeStyle='#25102b16'
  grain.lineWidth=.32
  for(let i=0;i<39;i++) {
    const x=(i*31)%128
    const y=(i*43)%128
    grain.beginPath(); grain.moveTo(x,y); grain.lineTo(x+2+i%7,y+.7); grain.stroke()
  }
  return ctx.createPattern(tile,'repeat')!
}

type Repro = (shape: string|Path2D, fill: string|CanvasGradient, edge?: number, texture?: boolean) => void
function makePaper(ctx:CanvasRenderingContext2D, stock:CanvasPattern):Repro {
  return (shape,fill,edge=0,texture=true)=>{
    const plate=typeof shape==='string'?path(shape):shape
    if (edge) {
      ctx.save()
      ctx.translate(1.2*edge,1.65*edge)
      ctx.fillStyle='#180d20be'
      ctx.fill(plate)
      ctx.restore()
    }
    ctx.fillStyle=fill
    ctx.fill(plate)
    if(texture) { ctx.fillStyle=stock; ctx.fill(plate) }
  }
}

function blend(from:string,to:string,t:number) {
  const a=Number.parseInt(from.slice(1),16), b=Number.parseInt(to.slice(1),16)
  return 'rgb('+[16,8,0].map(s=>Math.round(mix(a>>s&255,b>>s&255,t))).join(',')+')'
}

function wire(ctx:CanvasRenderingContext2D, ink:string, svg:string, width:number) {
  ctx.lineCap='round'; ctx.lineJoin='round'
  ctx.strokeStyle=ink; ctx.lineWidth=width; ctx.stroke(path(svg))
}

function silhouette(ctx:CanvasRenderingContext2D,paper:Repro,person:Person,index:number,move:number,closure:number) {
  const { shade, gleam, skin, hair } = person
  const stroke=ctx.createLinearGradient(-59,0,48,147)
  stroke.addColorStop(0,gleam)
  stroke.addColorStop(.42,person.paper)
  stroke.addColorStop(1,shade)
  paper(person.legs,shade,1.05)
  paper(person.shoes,'#2f2339',1.16)
  ctx.save()
  ctx.translate(-39,19)
  ctx.rotate((Math.sin(move*Math.PI)*[6,-5,-7,5][index]-closure*6)*radians)
  ctx.translate(39,-19)
  paper(person.rearArm,blend(shade,person.paper,.24),.84)
  paper(person.rearHand,skin,.55)
  ctx.restore()
  paper(person.jacket,stroke,1.06)
  paper(person.facing,person.paper,.53)
  wire(ctx,gleam+'b8',person.stitch,1.40)

  ctx.save()
  const [px,py]=person.pivot
  ctx.translate(px,py)
  const [start,lift,hold]=person.gestureAngles
  const gesture=mix(start,hold,ease(move,.16,.91))+lift*Math.sin(ease(move,.18,1)*Math.PI)
  ctx.rotate((gesture+closure*15)*(index===3?-.8:1)*radians)
  ctx.translate(-px,-py)
  paper(person.gesture,stroke,1.07)
  paper(person.hand,skin,.62)
  ctx.restore()
  ctx.save()
  ctx.translate(-10,-23)
  ctx.rotate((mix(index%2?-12:16,0,ease(move,.23,1))+closure*12)*radians)
  ctx.translate(10,23)
  const complexion=ctx.createLinearGradient(-37,-83,39,-49)
  complexion.addColorStop(0,blend(skin,'#453252',.42))
  complexion.addColorStop(.60,skin)
  complexion.addColorStop(1,blend(skin,'#ffe2b9',.42))
  paper(person.face,complexion,1.05)
  paper(person.hairCut,hair,1.10)
  wire(ctx,'#563344',person.eye,1.76)
  if (index===0) {
    ctx.strokeStyle='#ffc897'; ctx.lineWidth=1.8
    ctx.beginPath(); ctx.ellipse(-13,-43,5.2,7.8,-.37,0,Math.PI*2); ctx.stroke()
  }
  ctx.restore()
}

const widePlaces:readonly Point[]=[[160,390],[383,359],[624,393],[852,361]]
const narrowPlaces:readonly Point[]=[[116,513],[218,291],[342,480],[438,303]]
const inkBanks=['#b66d82','#c6a6a4','#d7b49a','#927d9a']
const duskBanks=['#e7beaa','#cf9a9c','#ecd6bc','#ae8eac']

function polygon(points:readonly Point[]) {
  const result=new Path2D()
  points.forEach(([x,y],i)=>{ if(i===0) result.moveTo(x,y); else result.lineTo(x,y) })
  result.closePath()
  return result
}

function viewpoint([x,y,z]:Point3, cx:number, cy:number, yaw:number, pitch:number):Point {
  const xx=x*Math.cos(yaw)+z*Math.sin(yaw)
  const zz=z*Math.cos(yaw)-x*Math.sin(yaw)
  const yy=y*Math.cos(pitch)-zz*Math.sin(pitch)
  const depth=zz*Math.cos(pitch)+y*Math.sin(pitch)
  const d=1/(1-depth*.0012)
  return [cx+xx*d,cy+yy*d]
}

function auditorium(ctx:CanvasRenderingContext2D,paper:Repro,wide:number,high:number,elapsed:number,portrait:boolean) {
  const lift=ease(elapsed,.05,3.0)
  const close=ease(elapsed,8,10.4)
  const xx=wide*.5, yy=high*.63
  ctx.save()
  ctx.translate(xx,yy)
  ctx.rotate((-4+lift*4-close*18)*radians)
  const spread=wide*(.19+.28*lift)
  const tall=portrait?high*.39:high*.34
  // The surrounding sheets hinge away from the light. Their broad edges establish the depth of the stage.
  paper(polygon([[-spread-170,tall*.51],[-spread*.73,-tall],[-spread*.41,-tall*.90],[-spread*.51,tall*.47],[-spread*.29,tall*.83]]),'#66344b',1.9)
  paper(polygon([[-spread*.78,tall*.66],[-spread*.6,-tall*.63],[-spread*.32,-tall*.74],[-spread*.25,tall*.73]]),'#472a44',1.7)
  paper(polygon([[spread+147,-tall*.25],[spread*.63,-tall*.97],[spread*.44,-tall*.72],[spread*.52,tall*.61],[spread*.97,tall*.85]]),'#573047',1.7)
  paper(polygon([[spread*.82,-tall*.42],[spread*.58,-tall*.30],[spread*.30,tall*.82],[spread*.67,tall*.86]]),'#6e3a53',1.8)
  const glow=ctx.createLinearGradient(0,-tall,0,tall)
  glow.addColorStop(0,'#a26078'); glow.addColorStop(.52,'#613550'); glow.addColorStop(1,'#351f39')
  paper(polygon([[-spread*.55,-tall*.76],[spread*.57,-tall*.65],[spread*.37,tall*.62],[-spread*.40,tall*.75]]),glow,2.1)
  ctx.restore()
  const rail=high*(portrait?.83:.93)
  const crease=ctx.createLinearGradient(0,rail-39,0,rail+70)
  crease.addColorStop(0,'#784355'); crease.addColorStop(.31,'#4d2a42'); crease.addColorStop(1,'#2b1c32')
  paper(polygon([[wide*.04,rail+44],[wide*.20,rail+8],[wide*.41,rail+30],[wide*.60,rail-16],[wide*.75,rail+14],[wide*.97,rail-23],[wide,rail+96],[0,rail+97]]),crease,2)
}

const ribs = [
  { anchor:[-1,-.65], turn:-.71, fold:-1.12, width:98, reach:376, hue:0 },
  { anchor:[.88,-.79], turn:.75, fold:1.42, width:119, reach:387, hue:1 },
  { anchor:[1,.69], turn:2.18, fold:.88, width:107, reach:406, hue:2 },
  { anchor:[-.99,.76], turn:3.91, fold:1.54, width:135, reach:410, hue:3 },
] as const

function closingLeaves(ctx:CanvasRenderingContext2D,paper:Repro,wide:number,high:number,t:number,portrait:boolean,places:readonly Point[]) {
  if (t<=8) return
  const cx=wide*.50, cy=high*.56
  const sweep = ease(t,9.05,13.65)
  const hinge = ease(t,8.3,10.1)
  const recoil = Math.sin(ease(t,10,14)*Math.PI)
  const yaw=(-.46+1.01*recoil+.28*sweep)*(portrait?.64:1)
  const pitch=.16+.23*recoil
  const hover=portrait?1.16:1
  const spacing=portrait?.85:1
  const openAperture=ease(t,10.55,13.3)
  const leaves: Array<{points:Point[], depth:number, hue:number, lit:number}> = []
  ribs.forEach(({ anchor, turn, fold, width, reach, hue }, index)=>{
    const swing=ease(t,8.25+index*.13,12.62+index*.31)
    if (swing<=0) return
    const launch=places[index]
    const px = mix((launch[0]-cx)*.76, anchor[0]*wide*.14, hinge)
    const py = mix(launch[1]-cy+2, anchor[1]*high*.21, hinge)
    const angle=turn+1.36*(1-swing)+.17*recoil*(index%2?-.6:1)
    const point=(u:number, side:number):Point3=>{
      const run=(.2+.80*swing)*reach
      const turnBack=fold*u*.62
      const ax=angle+turnBack
      const length=run*u
      const breadth=width*(.12+.88*swing)*Math.sin(Math.PI*(.18+u*.77))*(1-u*.35)
      const scallop=(u*6)%2>.99?1:-1
      const f=(Math.floor(u*6)%2?-.75:1)*Math.sin(Math.PI*swing)*.38
      const x=px+Math.cos(ax)*length+Math.cos(ax+Math.PI/2)*breadth*side
      const y=py+Math.sin(ax)*length*.79*hover+Math.sin(ax+Math.PI/2)*breadth*side*hover
      const z=38*Math.sin(u*Math.PI)+u*recoil*91+f*43+scallop*u*19+breadth*side*(.15+Math.cos(u*5+index)*.34)
      const radius=Math.max(.15,Math.hypot(x/(portrait?171:232),y/(portrait?138:118)))
      const aperture=1+Math.max(0,1/radius-1)*openAperture*.88
      return [x*aperture*spacing,y*aperture*spacing,z]
    }
    const midpoint=(u:number):Point3=>{
      const p=point(u,0)
      return [p[0],p[1],p[2]+16+33*Math.sin(Math.PI*u)]
    }
    const sections=8
    for(let segment=0;segment<sections;segment++) {
      const a=segment/sections, b=(segment+1)/sections
      const centerA=midpoint(a), centerB=midpoint(b)
      for(const side of [-1,1]) {
        const edgeA=point(a,side),edgeB=point(b,side)
        const points=[centerA,edgeA,edgeB,centerB]
        const ab=edgeA.map((axis,i)=>axis-centerA[i])
        const ac=centerB.map((axis,i)=>axis-centerA[i])
        const normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]]
        const facing=Math.sign(normal[2])
        const lambert=facing*(-normal[0]*.38-normal[1]*.57+normal[2]*.72)/(Math.hypot(...normal)||1)
        const lit=Math.min(.97,Math.max(.04,.24+lambert*.73+.08*recoil))
        leaves.push({points:points.map(p=>viewpoint(p,cx,cy,yaw,pitch)),depth:points.reduce((sum,p)=>sum+p[2],0)/4,hue,lit})
      }
    }
  })
  leaves.sort((a,b)=>a.depth-b.depth)
  for(const leaf of leaves) {
    const [a,b]=leaf.points
    const fill=ctx.createLinearGradient(a[0],a[1],b[0],b[1])
    const tint=blend(inkBanks[leaf.hue],duskBanks[leaf.hue],leaf.lit)
    fill.addColorStop(0,tint)
    fill.addColorStop(1,blend(inkBanks[leaf.hue],duskBanks[leaf.hue],Math.max(0,leaf.lit-.19)))
    const face=polygon(leaf.points)
    paper(face,fill,.23)
    ctx.lineWidth=.55
    ctx.strokeStyle=tint
    ctx.stroke(face)
  }
}

export function mountPaper(canvas:HTMLCanvasElement,labels:HTMLElement) {
  const context=canvas.getContext('2d')
  if(!context) return
  const ctx=context
  const sheet=makePaper(ctx,noisePaper(ctx))
  const nameNodes=Array.from(labels.children) as HTMLElement[]
  const backdrop=ctx.canvas.ownerDocument.createElement('canvas')
  const baked=backdrop.getContext('2d')!
  let stock:CanvasPattern
  let cssWidth=1,cssHeight=1, density=1, fit=1, x0=0,y0=0, portrait=false
  let wide=1040,high=640
  let places=widePlaces
  const resize=()=>{
    const bounds=canvas.getBoundingClientRect()
    cssWidth=Math.max(1,bounds.width); cssHeight=Math.max(1,bounds.height)
    portrait=cssWidth/cssHeight<.82
    wide=portrait?575:1040; high=portrait?795:640
    places=portrait?narrowPlaces:widePlaces
    fit=Math.min(cssWidth/wide,cssHeight/high)
    x0=(cssWidth-wide*fit)*.5; y0=(cssHeight-high*fit)*.5
    density=Math.min(devicePixelRatio||1,2,Math.sqrt(2_350_000/(cssWidth*cssHeight)))
    canvas.width=Math.round(cssWidth*density); canvas.height=Math.round(cssHeight*density)
    backdrop.width=Math.ceil(cssWidth*density); backdrop.height=Math.ceil(cssHeight*density)
    baked.setTransform(density,0,0,density,0,0)
    stock=noisePaper(baked)
    baked.fillStyle=stock
    baked.fillRect(0,0,cssWidth,cssHeight)
    ctx.setTransform(density,0,0,density,0,0)
  }

  function paint(t:number) {
    const teamTime=Math.min(t,5)
    ctx.clearRect(0,0,cssWidth,cssHeight)
    ctx.save()
    ctx.translate(x0,y0)
    ctx.scale(fit,fit)
    ctx.save()
    const shutter=ease(t,8,10.55)
    ctx.globalAlpha=1-shutter
    if(shutter<1) {
      auditorium(ctx,sheet,wide,high,t,portrait)
      for(let i=0;i<cast.length;i++) {
        const person=cast[i]
        const [x,base]=places[i]
        const y=base-(portrait?36:63)
        const cue=.31+i*.34
        const entry=ease(teamTime,cue,cue+2.38)
        const swing=ease(teamTime,cue+.12,4.45+i*.08)
        const fold=ease(t,8.08+(3-i)*.15,9.96+(3-i)*.12)
        const zoom=portrait?.82:.94
        const direction=i<2?1:-1
        const shadow=Math.max(0,1-fold*1.2)
        const label=nameNodes[i]
        label.style.transform='translate3d('+(x0+(x+person.nameOffset*.42)*fit)+'px,'+(y0+(y+240*zoom)*fit)+'px,0) translate(-50%,0)'
        label.style.opacity=String(ease(teamTime,2.7+i*.22,4.34+i*.17)*shadow)
        if (entry<=0 || fold>=1) continue
        ctx.save()
        ctx.globalAlpha=entry*(1-fold*.67)
        ctx.translate(x+direction*(1-entry)*-38,y+(1-entry)*28)
        ctx.rotate((1-entry)*-direction*.13+Math.sin(swing*Math.PI)*direction*.065+fold*.13)
        ctx.transform(zoom*Math.cos(fold*Math.PI*.5)*direction,fold*.22,0,zoom,0,0)
        // The same offset sits under each layered cut edge for the whole pose.
        silhouette(ctx,sheet,person,i,swing,fold)
        ctx.restore()
      }
    } else {
      nameNodes.forEach(node=>{ node.style.opacity='0' })
    }
    ctx.restore()
    closingLeaves(ctx,sheet,wide,high,t,portrait,places)
    ctx.restore()
    ctx.globalAlpha=.26
    ctx.drawImage(backdrop,0,0,cssWidth,cssHeight)
    ctx.globalAlpha=1
  }
  return { resize,paint }
}
