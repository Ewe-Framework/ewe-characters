const main=document.querySelector('main')
const post=(path,data={})=>fetch('https://'+GetParentResourceName()+'/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
const send=data=>post('action',data)
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let strings,language
function text(key,values={}){
    return (strings[key]??key).replace(/\{(\w+)\}/g,(_,name)=>values[name]??'')
}
const tr=(key,values)=>esc(text(key,values))
const localeKey=name=>name.replace(/([a-z])([A-Z])/g,'$1_$2').toUpperCase().replace(/[^A-Z0-9]+/g,'_')
function setLocale(data){
    strings=data.strings
    language=data.language
    document.documentElement.lang=language
    welcome.setAttribute('aria-label',text('WELCOME'))
    playButton.textContent=text('PLAY')
    loadingText.textContent=text('LOADING')
    rotationHint.textContent='\u2194  '+text('ROTATE')
    setCountries(language)
}
let rows,slots,fields,selected,identity,look,step,tab,drag,busy,previous,outfits
const button=(id,text,style='')=>'<button type="button" data-action="'+id+'" class="'+style+'">'+text+'</button>'
const item=(id,mark,title,detail,active)=>button(id,'<i>'+mark+'</i><div>'+esc(title)+'<small>'+esc(detail)+'</small></div>','item '+(active?'chosen':''))
const name=c=>c.identity.first+' '+c.identity.last
const rotationHint=document.querySelector('aside')
function preview(){
    if(step!=='edit')clearStyleWarning()
    rotationHint.hidden=!look || step==='identity'
    if(rotationHint.hidden){
        drag=null
        send({action:'preview'})
        return
    }
    const closeUp=step==='edit' && (tab===0 || tab===1 && categories[tab][groupIndex]!=='Body' || categories[tab][groupIndex]==='Headwear')
    send({action:'preview',appearance:look,focus:closeUp?'face':'body',requestOptions:step==='edit'&&!catalogue})
}
function frame(title,content,actions='',subtitle=tr('SELECTION')){
    const steps=outfits?['identity','review']:['identity','edit','review']
    const progress=steps.indexOf(step)
    const status=progress<0?subtitle:'<div class="steps" aria-label="'+tr('STEP',{step:progress+1,total:steps.length})+'">'+
        steps.map((_,i)=>'<span class="'+(i<=progress?'filled':'')+'"></span>').join('')+
        '<b>0'+(progress+1)+'</b> / 0'+steps.length+'</div>'
    main.innerHTML='<header><strong>ewe<em>.</em></strong>'+status+'</header><section><h1>'+title+'</h1>'+content+
      '<div id="error" role="alert"></div>'+(actions?'<footer>'+actions+'</footer>':'')+'</section>'
    main.scrollTop=0
    preview()
}
function defaultLook(){
    const look={}
    for(const f of fields){
        look[f.key]=f.default
        if(f.texture)look[f.texture]=0
        if(f.opacity)look[f.opacity]=100
    }
    return look
}
function draft(){
    look=defaultLook()
    catalogue=null
    groupIndex=1
    identity={gender:'Male'}
    tab=0
}
function show(page){
    const centered=page==='identity'||page==='delete'
    const transition=step && centered!==document.body.classList.contains('centered')
    const start=transition?main.getBoundingClientRect():null
    main.getAnimations().forEach(a=>a.cancel())
    step=page
    main.dataset.page=page
    document.body.classList.toggle('centered',centered)
    const back=button('back',tr('BACK'))
    if(page==='select'){
        look=selected?.appearance
        let list=rows.map(c=>item('pick'+c.id,String(c.slot).padStart(2,'0'),name(c),text('CHARACTER_DETAIL',{hours:Math.floor(c.playtime/3600)}),c===selected)).join('')
        if(rows.length<slots) list+=item('new','＋',text('CREATE'),text(slots-rows.length===1?'SLOT_AVAILABLE':'SLOTS_AVAILABLE',{count:slots-rows.length}))
        frame(tr('SELECT_CHARACTER'),list,selected?button('delete',tr('DELETE'),'danger')+button('continue',tr('CONTINUE'),'primary'):'',tr('CHARACTER_COUNT',{count:rows.length,total:slots}))
    }else if(page==='delete'){
        frame(tr('DELETE_TITLE'),'<p>'+tr('DELETE_MESSAGE',{name:name(selected)})+'</p>',back+button('remove',tr('DELETE_CONFIRM'),'danger'))
    }else if(page==='identity'){
        frame(tr('IDENTITY'),identityForm(identity),back+button('next',tr(outfits?'REVIEW':'CUSTOMISE'),'primary'))
        bindIdentity(main.querySelector('form'),identity)
    }else if(page==='edit'){
        frame(tr('APPEARANCE'),appearanceForm(),back+button('review',tr('REVIEW'),'primary'))
        const heading=main.querySelector('h1')
        heading.insertAdjacentHTML('afterend',appearanceTools())
        main.querySelector('.appearance-tools').prepend(heading)
        renderGroup()
    }else if(page==='review'){
        frame(tr('REVIEW_TITLE'),'<div class="group summary">'+
            [[tr('NAME'),[identity.first,identity.middle,identity.last].filter(Boolean).join(' ')],[tr('DOB'),new Date(identity.dob+'T00:00:00').toLocaleDateString(language)],[tr('GENDER'),text(identity.gender.toUpperCase())],[tr('NATIONALITY'),countryLabel(identity.nationality)]]
            .map(([key,value])=>'<div class="detail">'+key+'<span>'+esc(value)+'</span></div>').join('')+'</div>',back+button('save',tr('CREATE'),'primary'))
    }else if(page==='spawn'){
        frame(tr('ENTER_WORLD'),selected.locations.map((p,i)=>item('go'+i,'↗',p.title,p.area)).join(''),back,esc(name(selected)))
    }
    if(transition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const end=main.getBoundingClientRect()
        const dx=start.left-end.left
        main.animate([{transform:'translateX('+dx+'px)',opacity:0.15},{transform:'translateX(0)',opacity:1}],
            {duration:420,easing:'cubic-bezier(.22,.74,.22,1)'})
    }
}
function unlock(message){
    clearTimeout(busy)
    busy=null
    main.querySelectorAll('button').forEach(b=>b.disabled=false)
    if(step==='edit')updateAppearanceTools()
    if(main.querySelector('#error'))main.querySelector('#error').textContent=message
}
function commit(data){
    main.querySelectorAll('button').forEach(b=>b.disabled=true)
    busy=setTimeout(()=>unlock(text('TIMEOUT')),12000)
    send(data)
}
function confirmLocation(location){
    const dialog=document.createElement('dialog')
    dialog.className='spawn-confirm'
    dialog.setAttribute('aria-labelledby','spawn-title')
    dialog.setAttribute('aria-describedby','spawn-destination')
    dialog.innerHTML='<h2 id="spawn-title">'+tr('CONFIRM_LOCATION')+'</h2>'+
        '<div id="spawn-destination">'+esc(location.title)+'<small>'+esc(location.area)+'</small></div>'+
        '<footer>'+button('cancelSpawn',tr('CANCEL'))+button('confirmSpawn',tr('CONFIRM'),'primary')+'</footer>'
    dialog.querySelector('[data-action=cancelSpawn]').onclick=()=>dialog.close()
    dialog.querySelector('[data-action=confirmSpawn]').onclick=()=>{
        if(!dialog.open||busy)return
        dialog.close()
        commit({action:'spawn',id:selected.id,location:location.id})
    }
    dialog.onclose=()=>dialog.remove()
    main.append(dialog)
    dialog.showModal()
}
main.onclick=e=>{
    const target=e.target.closest('button')
    if(step==='edit'&&target&&!busy)appearanceClick(target)
    const id=target?.dataset.action
    if(!id||busy)return
    if(id.startsWith('pick')){selected=rows.find(c=>'pick'+c.id===id);show('select')}
    if(id==='new'){draft();show('identity')}
    if(id==='next'){
        const form=main.querySelector('form')
        if(!form.reportValidity())return
        identity=Object.fromEntries(new FormData(form))
        const model=identity.gender.toLowerCase()
        if(outfits){
            look={...defaultLook(),...outfits[model],model}
            return show('review')
        }
        if(model!==look.model){
            catalogue=null
            tab=0
            groupIndex=1
            for(const f of fields)if(f.texture){look[f.key]=f.default;look[f.texture]=0}
        }
        look.model=model
        show('edit')
    }
    if(id.startsWith('tab')){tab=Number(id.slice(3));groupIndex=1;show('edit')}
    if(id.startsWith('group')){groupIndex=Number(id.slice(5));show('edit')}
    if(id==='review'||id==='delete')show(id)
    if(id==='back')show(({review:outfits?'identity':'edit',edit:'identity'})[step]||'select')
    if(id==='remove')commit({action:'delete',id:selected.id})
    if(id==='save'){previous=rows.map(c=>c.id);commit({action:'create',identity,appearance:look})}
    if(id==='continue')show('spawn')
    if(id.startsWith('go'))confirmLocation(selected.locations[Number(id.slice(2))])
}
main.oninput=({target:t})=>{
    if(t.type==='range')adjust(t)
    if(t.classList.contains('value-box'))enterValue(t)
}
window.onpointerdown=e=>{if(welcome.hidden&&!rotationHint.hidden&&!main.contains(e.target))drag=e.clientX}
window.onpointerup=()=>drag=null
window.onpointermove=e=>{if(drag!=null&&e.buttons){send({action:'rotate',delta:(e.clientX-drag)*.5});drag=e.clientX}}
window.onmessage=({data:d})=>{
    if(d.type==='locale')return setLocale(d)
    if(d.type==='close'||d.type==='welcome')clearStyleWarning()
    if(d.type==='options')return loadOptions(d)
    if(d.type==='welcome')return showWelcome(d)
    if(d.type==='open'||d.type==='close')hideWelcome()
    if(d.type==='error')return unlock(d.message)
    unlock('')
    if(d.type==='close'){drag=null;rotationHint.hidden=true;document.body.hidden=true;main.replaceChildren();return}
    if(d.type!=='open')return
    document.body.hidden=false
    document.documentElement.style.setProperty('--accent',d.accent)
    rows=Array.isArray(d.rows)?d.rows:[]
    slots=d.slots
    outfits=d.outfits
    fields=d.fields.map(f=>({...f,label:strings['FIELD_'+localeKey(f.key)]??f.label}))
    const created=previous&&rows.find(c=>!previous.includes(c.id))
    previous=null
    selected=created||rows[0]
    if(created){
        look=created.appearance
        show('spawn')
    }else show('select')
}
post('ready')
