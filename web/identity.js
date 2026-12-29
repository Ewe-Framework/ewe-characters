let countries
function setCountries(language){
    const names=new Intl.DisplayNames(language,{type:'region',fallback:'none'})
    countries=Object.entries(countryNames).map(([code,name])=>[
        code,strings['COUNTRY_'+code.toUpperCase()]??names.of(code.toUpperCase())??name
    ]).sort((a,b)=>a[1].localeCompare(b[1],language))
}
const countryLabel=name=>countries.find(([code])=>countryNames[code]===name)?.[1]??name
const flag = code => '<img src="flags/'+code+'.svg" alt="">'

function identityForm(data){
    const field=(key,label,placeholder)=>'<label class="detail">'+label+
        '<input name="'+key+'" placeholder="'+placeholder+'" value="'+esc(data[key])+'" minlength="2" maxlength="40" '+(key==='middle'?'':'required')+'></label>'
    return '<form autocomplete="off"><div class="group">'+
        field('first',tr('FIRST_NAME'),tr('ENTER_FIRST'))+
        field('middle',tr('MIDDLE_NAME'),tr('OPTIONAL'))+
        field('last',tr('LAST_NAME'),tr('ENTER_LAST'))+
        '</div><div class="group">'+
        '<div class="detail birth"><label for="dob">'+tr('DOB')+'</label>'+
        '<input id="dob" type="date" name="dob" required min="1900-01-01" max="'+new Date().toLocaleDateString('sv-SE')+'" value="'+esc(data.dob)+'">'+
        '<button id="calendar-toggle" type="button" aria-label="'+tr('CHOOSE_DOB')+'" aria-expanded="false" aria-controls="calendar">'+
        '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/></svg></button>'+
        '<div id="calendar" role="group" aria-label="'+tr('CALENDAR')+'" hidden></div></div>'+
        '<div class="detail gender"><label id="gender-label" for="gender-button">'+tr('GENDER')+'</label>'+
        '<input type="hidden" name="gender"><button id="gender-button" type="button" role="combobox" aria-labelledby="gender-label" aria-controls="genders" aria-expanded="false"></button>'+
        '<div id="genders" role="listbox" aria-label="'+tr('GENDER')+'" hidden></div></div>'+
        '<div class="detail country"><label for="country">'+tr('NATIONALITY')+'</label>'+
        '<div class="country-field"><span></span><input id="country" name="nationality" required placeholder="'+tr('COUNTRY_PLACEHOLDER')+'" '+
        'role="combobox" aria-expanded="false" aria-controls="countries" aria-autocomplete="list" spellcheck="false"></div>'+
        '<div id="countries" role="listbox" aria-label="'+tr('COUNTRIES')+'" hidden></div></div></div></form>'
}

function bindIdentity(form,data){
    form.onsubmit=e=>e.preventDefault()
    for(const input of form.querySelectorAll('input:not([type=hidden]):not(#country)')){
        input.addEventListener('input',()=>input.setCustomValidity(''))
        input.oninvalid=()=>{
            const state=input.validity
            input.setCustomValidity(text(input.name==='dob'?'INVALID_DATE':state.tooShort?'SHORT_NAME':'REQUIRED'))
        }
    }
    bindCalendar(form)
    bindGender(form,data.gender)
    const input=form.elements.nationality
    const list=form.querySelector('#countries')
    const badge=form.querySelector('.country-field span')
    let matches=[],active=-1
    const normalise=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    function validate(){
        const entry=countries.find(([,name])=>name===input.value)
        badge.innerHTML=entry?flag(entry[0]):''
        input.setCustomValidity(entry?'':text('INVALID_COUNTRY'))
    }
    function close(){
        list.hidden=true
        input.setAttribute('aria-expanded','false')
        input.removeAttribute('aria-activedescendant')
    }
    function highlight(i){
        list.children[active]?.setAttribute('aria-selected','false')
        active=i
        const row=list.children[i]
        if(!matches[i])return
        row.setAttribute('aria-selected','true')
        input.setAttribute('aria-activedescendant',row.id)
        row.scrollIntoView({block:'nearest'})
    }
    function open(filter=''){
        const term=normalise(filter.trim())
        matches=countries.filter(([code,name])=>code===term||normalise(name).includes(term))
        if(term.length===2)matches.sort(([a],[b])=>Number(b===term)-Number(a===term))
        list.innerHTML=matches.map(([code,name])=>'<div role="option" id="country-'+code+'">'+flag(code)+esc(name)+'</div>').join('')||
            '<div role="status">'+tr('NO_COUNTRIES')+'</div>'
        list.hidden=false
        input.setAttribute('aria-expanded','true')
        active=-1
        list.scrollTop=0
        highlight(Math.max(0,matches.findIndex(([,name])=>name===input.value)))
    }
    function choose(i){
        if(!matches[i])return
        input.value=matches[i][1]
        validate()
        close()
    }
    input.value=countryLabel(data.nationality)||''
    form.addEventListener('formdata',event=>{
        const country=countries.find(([,name])=>name===input.value)
        if(country)event.formData.set('nationality',countryNames[country[0]])
    })
    validate()
    input.onfocus=()=>{input.select();open()}
    input.onclick=()=>{if(list.hidden){input.select();open()}}
    input.onblur=close
    input.oninput=()=>{validate();open(input.value)}
    input.onkeydown=e=>{
        if(e.key==='Escape'){close();return}
        if(e.key==='Enter'&&!list.hidden){e.preventDefault();choose(active);return}
        if(!['ArrowDown','ArrowUp'].includes(e.key))return
        e.preventDefault()
        if(list.hidden)return open()
        if(matches.length)highlight((active+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length)
    }
    list.onmousedown=e=>e.preventDefault()
    list.onclick=e=>{
        const row=e.target.closest('[role=option]')
        if(row)choose(Array.from(list.children).indexOf(row))
    }
}

function bindCalendar(form){
    const input=form.elements.dob
    const toggle=form.querySelector('#calendar-toggle')
    const panel=form.querySelector('#calendar')
    const months=length=>Array.from({length:12},(_,i)=>esc(new Date(2000,i,1).toLocaleDateString(language,{month:length})))
    const fullMonths=months('long'),shortMonths=months('short')
    const weekdays=Array.from({length:7},(_,i)=>esc(new Date(2024,0,i+1).toLocaleDateString(language,{weekday:'short'})))
    const first=Number(input.min.slice(0,4))
    const [last,lastMonth]=input.max.split('-').map(Number)
    let year,month,mode,page
    const pad=n=>String(n).padStart(2,'0')
    const date=day=>year+'-'+pad(month)+'-'+pad(day)
    const option=(text,value,selected,disabled)=>'<button type="button" data-value="'+value+'" aria-pressed="'+selected+'"'+
        (disabled?' disabled':'')+'>'+text+'</button>'
    function draw(){
        const years=mode==='years'
        const days=mode==='days'
        const start=years?page:year
        const end=years?page+11:year
        const prev=start<=first&&(!days||month===1)
        const next=end>=last&&(!days||month===lastMonth)
        const unit=years?'YEARS':days?'MONTH':'YEAR'
        const arrow=(dir,label)=>'<button type="button" data-dir="'+dir+'" aria-label="'+
            tr((dir<0?'PREV_':'NEXT_')+unit)+'"'+((dir<0?prev:next)?' disabled':'')+'>'+label+'</button>'
        const heading=years?'<strong>'+page+' – '+Math.min(last,end)+'</strong>':
            (days?'<button type="button" data-mode="months">'+fullMonths[month-1]+'</button>':'')+
            '<button type="button" data-mode="years">'+year+'</button>'
        let cells=''
        if(days){
            cells=weekdays.map(d=>'<span>'+d+'</span>').join('')
            const offset=(new Date(year,month-1,1).getDay()+6)%7
            cells+='<span></span>'.repeat(offset)
            const count=new Date(year,month,0).getDate()
            for(let d=1;d<=count;d++)cells+=option(d,d,date(d)===input.value,date(d)>input.max)
        }else{
            for(let i=0;i<12;i++)cells+=years?
                option(page+i,page+i,page+i===year,page+i>last):
                option(shortMonths[i],i+1,i+1===month,year===last&&i+1>lastMonth)
        }
        panel.innerHTML='<div class="calendar-nav">'+arrow(-1,'‹')+'<div aria-live="polite">'+heading+'</div>'+arrow(1,'›')+
            '</div><div class="calendar-grid '+mode+'">'+cells+'</div>'
    }
    function close(){
        panel.hidden=true
        toggle.setAttribute('aria-expanded','false')
    }
    toggle.onclick=()=>{
        if(!panel.hidden)return close()
        const initial=input.validity.valid?input.value:input.max
        year=Number(initial.slice(0,4))
        month=Number(initial.slice(5,7))
        mode='days'
        panel.hidden=false
        toggle.setAttribute('aria-expanded','true')
        draw()
    }
    panel.onclick=e=>{
        const button=e.target.closest('button')
        if(!button)return
        const {dir,mode:target,value}=button.dataset
        if(target){
            mode=target
            page=first+12*Math.floor((year-first)/12)
        }else if(dir){
            if(mode==='years')page+=12*Number(dir)
            else if(mode==='months')year+=Number(dir)
            else{
                const next=new Date(year,month-1+Number(dir),1)
                year=next.getFullYear()
                month=next.getMonth()+1
            }
        }else if(mode==='years'){
            year=Number(value)
            mode='months'
        }else if(mode==='months'){
            month=Number(value)
            mode='days'
        }else{
            input.value=date(value)
            input.setCustomValidity('')
            close()
            toggle.focus()
            return
        }
        draw()
        const same=dir&&panel.querySelector('[data-dir="'+dir+'"]:enabled')
        const focus=same||panel.querySelector('[aria-pressed=true]:enabled')||panel.querySelector('[data-value]:enabled')
        focus.focus()
    }
    input.closest('.birth').onkeydown=e=>{
        if(e.key==='Escape'&&!panel.hidden){e.preventDefault();close();toggle.focus()}
        if(e.altKey&&e.key==='ArrowDown'){e.preventDefault();toggle.click();toggle.focus()}
    }
    form.addEventListener('focusout',()=>setTimeout(()=>{
        if(!panel.contains(document.activeElement)&&document.activeElement!==toggle)close()
    },0))
}

function bindGender(form,initial){
    const button=form.querySelector('#gender-button')
    const menu=form.querySelector('#genders')
    const icons={
        Male:'<circle cx="9" cy="15" r="6"/><path d="M13.25 10.75 21 3m-7 0h7v7"/>',
        Female:'<circle cx="12" cy="9" r="6"/><path d="M12 15v7m-4-3h8"/>'
    }
    const values=Object.keys(icons)
    const markup=value=>'<svg class="'+value+'" aria-hidden="true" viewBox="0 0 24 24">'+icons[value]+'</svg>'+tr(value.toUpperCase())
    menu.innerHTML=values.map(value=>'<div role="option" id="gender-'+value+'">'+markup(value)+'</div>').join('')
    let active
    function highlight(index){
        active=index
        button.setAttribute('aria-activedescendant',menu.children[index].id)
        Array.from(menu.children).forEach((row,i)=>row.classList.toggle('active',i===index))
    }
    function close(){
        button.setAttribute('aria-expanded','false')
        button.removeAttribute('aria-activedescendant')
        menu.hidden=true
    }
    function open(){
        menu.hidden=false
        button.setAttribute('aria-expanded','true')
        highlight(values.indexOf(form.elements.gender.value))
    }
    function choose(value){
        form.elements.gender.value=value
        button.innerHTML=markup(value)
        Array.from(menu.children).forEach((row,i)=>row.setAttribute('aria-selected',values[i]===value))
        close()
    }
    choose(initial)
    button.onclick=()=>menu.hidden?open():close()
    button.onblur=close
    button.onkeydown=e=>{
        if(e.key==='Escape')return close()
        if(['Enter',' '].includes(e.key)){
            e.preventDefault()
            return menu.hidden?open():choose(values[active])
        }
        if(['ArrowDown','ArrowUp'].includes(e.key)){
            e.preventDefault()
            if(menu.hidden)open()
            highlight((active+(e.key==='ArrowDown'?1:-1)+values.length)%values.length)
        }
    }
    menu.onmousedown=e=>e.preventDefault()
    menu.onclick=e=>{
        const row=e.target.closest('[role=option]')
        if(row)choose(values[Array.from(menu.children).indexOf(row)])
    }
}
