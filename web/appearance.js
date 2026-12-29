const categories = [
    ['Face', 'Heritage', 'Nose', 'Eyes & cheeks', 'Jaw & chin'],
    ['Hair & skin', 'Hair', 'Brows & beard', 'Cosmetics', 'Skin', 'Body'],
    ['Clothing', 'Upper body', 'Lower body', 'Headwear', 'Accessories', 'Equipment']
]
// GTA exposes eye presets by index. Approximate each tint, including patterned lenses.
const eyeSwatches = [
    '#637950','#252321','#98c9be','#34547c','#865339','#503222','#aa794d','#4891cd',
    '#92c9e6','#eb91b5','#e3c343','#9569bd','#111217','#355341','#c29965',
    'repeating-conic-gradient(#f1ca42 0 15deg,#211e18 15deg 30deg)',
    'repeating-radial-gradient(#fff 0 2px,#777 2px 4px)','#e52d3c',
    'linear-gradient(90deg,#4763ca 50%,#ed373f 50%)','linear-gradient(90deg,#111 50%,#91d6fa 50%)',
    'radial-gradient(white 50%,#c11325 60%)','#66962d','#b72d2d','#233f92','#a88215','#ffe51f',
    '#060608','#ecebe6','#bd1637','#4280cc','#fff','#c2c7cb'
]
let catalogue, groupIndex=1
function appearanceTools(){
    const shuffle='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-1 4-3m4-6c1-2 2-3 4-3h3m-3-3 3 3-3 3"/></svg>'
    return '<div class="appearance-tools">'+
        '<button type="button" data-action="randomise" title="'+tr('RANDOMISE_HINT')+'">'+shuffle+tr('RANDOMISE')+'</button></div>'
}
const styleWarning=document.getElementById('style-warning')
function clearStyleWarning(){
    styleWarning.classList.remove('visible')
    styleWarning.querySelector('span').textContent=''
}
function updateAppearanceTools(){
    const blocked=catalogue?fields.filter(f=>f.texture&&catalogue.blocked[f.key]?.has(look[f.key])):[]
    main.querySelector('[data-action=review]').disabled=!catalogue||blocked.length>0
    main.querySelector('[data-action=randomise]').disabled=!catalogue||catalogue.noOutfit
    for(const row of main.querySelectorAll('.style-block>.adjust')){
        row.classList.toggle('restricted',blocked.some(f=>f.key===row.dataset.key))
    }
    if(!blocked.length)return clearStyleWarning()
    const message=text('BLACKLISTED',{items:blocked.map(f=>f.label).join(', ')})
    const caption=styleWarning.querySelector('span')
    if(caption.textContent!==message)caption.textContent=message
    styleWarning.classList.add('visible')
}

// Optional items should not cover the face or the outfit on every roll.
const wearChance={mask:0.08,hat:0.35,glasses:0.3,ears:0.4,watch:0.4,bracelet:0.25,
    accessory:0.45,bag:0.15,vest:0.1,decal:0.15}

function randomiseAppearance(){
    const roll=(min,max)=>min+Math.floor(Math.random()*(max-min+1))
    for(const f of fields){
        const [min,max]=limits(f)
        if(max<min)continue
        if(f.kind==='parent'){
            const ids=catalogue.parents[f.key]
            if(ids?.length)look[f.key]=ids[roll(0,ids.length-1)]
        }else if(f.kind==='feature'){
            // Bias facial proportions towards neutral while keeping distinct profiles.
            look[f.key]=Math.round((roll(min,max)+roll(min,max))/2)
        }else if(f.kind==='blend'){
            look[f.key]=roll(min,max)
        }else if(f.texture){
            const chance=wearChance[f.key]
            const styles=catalogue.styles[f.key]
            const optional=chance!==undefined&&styles[0]===min
            const pick=optional&&Math.random()>=chance?0:roll(optional&&styles.length>1?1:0,styles.length-1)
            look[f.key]=styles[pick]
            look[f.texture]=look[f.key]<0?0:roll(0,texturesFor(f)-1)
        }else if(f.key==='eyes'){
            look.eyes=roll(min,Math.random()<0.9?Math.min(7,max):max)
        }else if(f.key==='colour'){
            look.colour=roll(min,Math.random()<0.85?Math.min(26,max):max)
            look.highlight=Math.random()<0.8?look.colour:roll(min,max)
        }
    }
    const chances={brows:1,beard:look.model==='male'?0.45:0,complexion:0.35,moles:0.25,blemishes:0.15}
    for(const f of fields){
        if(f.kind!=='overlay'||!(f.key in chances))continue
        const count=catalogue.overlays[f.key]
        look[f.key]=count>0&&Math.random()<chances[f.key]?roll(0,count-1):-1
        look[f.opacity]=f.colour?roll(60,100):roll(15,45)
        if(f.colour)look[f.colour]=look.colour
    }
}
const paletteFor=f=>f.id==='eyes'?eyeSwatches:catalogue[f.id]
const texturesFor=f=>catalogue.textures[f.key]?.[look[f.key]]||1
function limits(f){
    if(f.texture)return [f.min,(catalogue.textures[f.key]?.length||0)-1]
    if(f.kind==='overlay')return [-1,catalogue.overlays[f.key]-1]
    if(f.kind==='palette')return [0,paletteFor(f).length-1]
    return [f.min,f.max]
}
function loadOptions(data){
    if(step!=='edit'||data.model!==look.model)return
    catalogue=data.options
    catalogue.styles={}
    catalogue.noOutfit=false
    const blocked=catalogue.blocked={}
    for(const [category,values] of Object.entries(data.blacklist||{})){
        blocked[category.toLowerCase()]=new Set(Object.values(values))
    }
    for(const f of fields){
        const [min,max]=limits(f)
        if(f.texture){
            // Only Randomise skips blocked styles. Players can preview every drawable.
            const styles=[]
            for(let id=min;id<=max;id++){
                if(id<0||!blocked[f.key]?.has(id))styles.push(id)
            }
            catalogue.styles[f.key]=styles
            if(!styles.length)catalogue.noOutfit=true
            if(look[f.key]<min||look[f.key]>max){
                look[f.key]=styles[0]??min
                look[f.texture]=0
            }
        }else if(f.kind==='parent'){
            const ids=catalogue.parents[f.key]
            if(ids?.length&&!ids.includes(look[f.key]))look[f.key]=ids[0]
        }else if(look[f.key]<min||look[f.key]>max){
            look[f.key]=Math.max(min,Math.min(f.default,max))
        }
        if(f.texture && look[f.texture]>=texturesFor(f))look[f.texture]=0
    }
    renderGroup()
    preview()
}
function appearanceForm(){
    const tabs=categories.map(([name],i)=>button('tab'+i,tr('GROUP_'+localeKey(name)),i===tab?'chosen':'')).join('')
    const groups=categories[tab].slice(1).map((name,i)=>fields.some(f=>f.group===name)
        ?button('group'+(i+1),tr('GROUP_'+localeKey(name)),i+1===groupIndex?'chosen':''):'').join('')
    return '<div class="tabs">'+tabs+'</div><div class="groups">'+groups+'</div>'+
        '<div id="controls" class="sliders"><p>'+tr('APPEARANCE_LOADING')+'</p></div>'
}
function valueBox(title,value,min,max){
    return '<input class="value-box" type="number" step="1" min="'+min+'" max="'+max+'" value="'+value+
        '" aria-label="'+tr('VALUE',{option:title})+'" title="'+tr(min===-1?'RANGE_NONE':'RANGE',{min,max})+'">'
}
function slider(key,title,min,max,value,ids){
    const box=valueBox(title,value,ids?.length?Math.min(...ids):min,ids?.length?Math.max(...ids):max)
    const index=ids?.length?ids.indexOf(value):value
    if(ids?.length){ min=0;max=ids.length-1 }
    const percent=max>min?100*(index-min)/(max-min):0
    const label=key.endsWith('Opacity')?title+' (%)':title
    return '<div class="adjust" data-key="'+key+'"><label for="range-'+key+'">'+esc(label)+'</label>'+
        '<div class="scrub"><button type="button" data-shift="-1" aria-label="'+tr('PREVIOUS_OPTION',{option:title})+'">−</button>'+
        '<input id="range-'+key+'" type="range" style="--filled:'+percent+'%" name="'+key+'" min="'+min+'" max="'+max+'" value="'+index+'">'+
        '<button type="button" data-shift="1" aria-label="'+tr('NEXT_OPTION',{option:title})+'">+</button>'+box+'</div></div>'
}
function palette(f){
    const colours=paletteFor(f)
    const cells=colours.map((colour,i)=>'<button type="button" data-swatch="'+i+'" aria-pressed="'+(look[f.key]===i)+
        '" aria-label="'+esc(f.label)+' '+i+'" title="'+esc(f.label)+' '+i+'" style="--swatch:'+colour+'"></button>').join('')
    return '<div class="palette" data-key="'+f.key+'"><span>'+esc(f.label)+valueBox(f.label,look[f.key],0,colours.length-1)+'</span>'+
        '<div class="swatches">'+cells+'</div></div>'
}
function variations(f){
    const max=f.texture?texturesFor(f)-1:100
    const disabled=look[f.key]<0||max===0
    const control=f.texture?slider(f.texture,text('TEXTURE'),0,max,look[f.texture]):slider(f.opacity,text('OPACITY'),0,max,look[f.opacity])
    const tint=f.colour?'<div class="tint">'+palette(fields.find(c=>c.key===f.colour))+'</div>':''
    return '<fieldset class="variation"'+(disabled?' disabled':'')+'>'+control+tint+'</fieldset>'
}
function renderGroup(){
    if(!catalogue)return updateAppearanceTools()
    const controls=main.querySelector('#controls')
    const group=categories[tab][groupIndex]
    controls.innerHTML=fields.filter(f=>f.group===group).map(f=>{
        const [min,max]=limits(f)
        if(max<min||f.kind==='prop'&&max<0)return ''
        if(f.kind==='palette')return f.parent?'':palette(f)
        const primary=slider(f.key,f.label,min,max,look[f.key],catalogue.parents[f.key])
        if(!f.texture&&!f.opacity)return primary
        return '<div class="style-block">'+primary+variations(f)+'</div>'
    }).join('')||'<p>'+tr('NO_OPTIONS')+'</p>'
    controls.scrollTop=0
    updateAppearanceTools()
}
function adjust(input){
    const key=input.name
    const f=fields.find(field=>field.key===key)
    const ids=catalogue.parents[key]
    const value=ids?.length?ids[input.valueAsNumber]:input.valueAsNumber
    if(look[key]===value)return
    look[key]=value
    const percent=100*(input.value-input.min)/Math.max(1,input.max-input.min)
    input.style.setProperty('--filled',percent+'%')
    input.closest('.adjust').querySelector('.value-box').value=value
    if(f?.texture||f?.opacity){
        const row=input.closest('.style-block').querySelector('.variation')
        if(f.texture){
            const max=texturesFor(f)-1
            look[f.texture]=0
            const range=row.querySelector('input[type=range]')
            const box=row.querySelector('.value-box')
            range.max=box.max=max
            range.value=box.value=0
            range.style.setProperty('--filled','0%')
            box.title=text('RANGE',{min:0,max})
            row.disabled=max===0
        }else{
            row.disabled=value<0
        }
    }
    if(f?.texture)updateAppearanceTools()
    preview()
}
function enterValue(box){
    const block=box.closest('[data-key]')
    const value=box.valueAsNumber
    const ids=catalogue.parents[block.dataset.key]
    const index=ids?.length?ids.indexOf(value):value
    const valid=Number.isInteger(value)&&value>=Number(box.min)&&value<=Number(box.max)&&(!ids?.length||index>=0)
    box.setAttribute('aria-invalid',String(!valid))
    if(!valid)return
    const range=block.querySelector('input[type=range]')
    if(range){
        range.value=index
        adjust(range)
    }else{
        appearanceClick(block.querySelector('[data-swatch="'+value+'"]'))
    }
}

document.addEventListener('focusin',({target})=>{
    if(target.classList.contains('value-box'))target.select()
})
document.addEventListener('focusout',({target})=>{
    if(!target.classList.contains('value-box'))return
    target.value=look[target.closest('[data-key]').dataset.key]
    target.removeAttribute('aria-invalid')
})
document.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&event.target.classList.contains('value-box')){
        event.preventDefault()
        event.target.blur()
    }
})

function appearanceClick(target){
    if(!catalogue)return
    if(target.dataset.action==='randomise'){
        const controls=main.querySelector('#controls')
        const scroll=controls.scrollTop
        randomiseAppearance()
        renderGroup()
        controls.scrollTop=scroll
        preview()
    }else if(target.dataset.shift){
        const input=target.parentElement.querySelector('input[type=range]')
        if(target.dataset.shift==='1')input.stepUp()
        else input.stepDown()
        adjust(input)
    }else if(target.dataset.swatch!==undefined){
        const block=target.closest('.palette')
        look[block.dataset.key]=Number(target.dataset.swatch)
        block.querySelector('.value-box').value=target.dataset.swatch
        block.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
        target.setAttribute('aria-pressed','true')
        preview()
    }
}
