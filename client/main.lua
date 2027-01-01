local active, browser, ped, cam, payload, models
local serial, angle, focus = 0, 0.0, 'body'
local studio = Config.CustomizationLocation
local restoreRadar

-- Resolve once before the NUI opens, including partial translation files.
local LocaleLanguage = Config.Language
if not Locales[LocaleLanguage] then
    print(('Unknown character language %s, using en-NZ'):format(tostring(LocaleLanguage)))
    LocaleLanguage = 'en-NZ'
end

local Locale = {}
for key,text in pairs(Locales['en-NZ']) do Locale[key]=text end
for key,text in pairs(Locales[LocaleLanguage]) do Locale[key]=text end

local function hideRadar()
    if restoreRadar ~= nil then return end
    restoreRadar = not IsRadarHidden()
    DisplayRadar(false)
    CreateThread(function()
        while active do
            HideHudAndRadarThisFrame()
            Wait(0)
        end
    end)
end

local lastLook, cameraTarget
local zoom, motion = 0.0, 0

local function positionCamera()
    local heading = math.rad(studio.w)
    local dist = 3.65 - 2.55*zoom
    local offset = dist*0.125
    local x,y,z = studio.x,studio.y,studio.z-0.10+0.76*zoom
    SetCamCoord(cam,x-math.sin(heading)*dist,y+math.cos(heading)*dist,z+0.06)
    PointCamAtCoord(cam,x+math.cos(heading)*offset,y+math.sin(heading)*offset,z)
end

local function camera()
    local target = focus=='face' and 1.0 or 0.0
    if ped then SetEntityHeading(ped,studio.w+angle) end
    if not cam then
        cam = CreateCam('DEFAULT_SCRIPTED_CAMERA',true)
        SetCamFov(cam,40.0)
        positionCamera()
        RenderScriptCams(true,false,0,true,true)
    end
    if cameraTarget==target then return end
    cameraTarget,motion=target,motion+1
    if zoom==target then return end
    local token,start,from=motion,GetGameTimer(),zoom
    CreateThread(function()
        while cam and motion==token do
            local t=math.min(1,(GetGameTimer()-start)/420)
            zoom=from+(target-from)*t*t*(3-2*t)
            positionCamera()
            if t>=1 then break end
            Wait(0)
        end
    end)
end

local function preview(a,requestOptions)
    -- Invalidate pending model loads even when clearing the last character.
    serial=serial+1
    if not a then
        if ped then DeleteEntity(ped) ped=nil end
        lastLook=nil
        angle,focus=0.0,'body'
        camera()
        Welcome.Reveal()
        return
    end
    if not models[a.model] then return end
    local token,hash = serial,GetHashKey(models[a.model])
    if not ped or GetEntityModel(ped)~=hash then
        RequestModel(hash)
        local deadline = GetGameTimer()+8000
        while not HasModelLoaded(hash) and GetGameTimer()<deadline and serial==token do Wait(25) end
        if token~=serial then return end
        if not HasModelLoaded(hash) then
            SendNUIMessage({type='error',message=Locale.MODEL_UNAVAILABLE})
            return
        end
        lastLook=nil
        if ped then DeleteEntity(ped) end
        ped=CreatePed(4,hash,studio.x,studio.y,studio.z,studio.w,false,false)
        SetEntityCoordsNoOffset(ped,studio.x,studio.y,studio.z,false,false,false)
        FreezeEntityPosition(ped,true)
        SetEntityInvincible(ped,true)
        SetBlockingOfNonTemporaryEvents(ped,true)
        SetModelAsNoLongerNeeded(hash)
    end
    if requestOptions then
        local ok,options=pcall(function() return exports['ewe-core']:GetAppearanceOptions(ped) end)
        if ok and options then
            SendNUIMessage({type='options',model=a.model,options=options,blacklist=Config.BlacklistedClothing})
        else
            print('EWE appearance options unavailable: '..tostring(options))
            SendNUIMessage({type='error',message=Locale.OPTIONS_FAILED})
        end
    else
        -- The editor sends the first preview after loading model options.
        exports['ewe-core']:ApplyAppearance(ped,a,lastLook)
        lastLook=a
    end
    camera()
    Welcome.Reveal()
end

local function close()
    if not active then return end
    Welcome.Close()
    lastLook,cameraTarget,zoom,motion=nil,nil,0.0,motion+1
    if restoreRadar then DisplayRadar(true) end
    restoreRadar=nil
    active,payload,serial=false,nil,serial+1
    SetNuiFocus(false,false)
    SendNUIMessage({type='close'})
    if cam then RenderScriptCams(false,false,0,true,true) DestroyCam(cam,false) cam=nil end
    if ped then DeleteEntity(ped) ped=nil end
    ClearFocus()
end
local function showSelector()
    SetFocusPosAndVel(studio.x,studio.y,studio.z,0.0,0.0,0.0)
    RequestCollisionAtCoord(studio.x,studio.y,studio.z)
    SetNuiFocus(true,true)
    SendNUIMessage(payload)
end
local function areaName(p)
    local zone = GetNameOfZone(p.x,p.y,p.z)
    local label = zone and GetLabelText(zone)
    if label and label ~= '' and label ~= 'NULL' and label:lower() ~= p.title:lower() then
        return label
    end
    local region = GetHashOfMapAreaAtCoords(p.x,p.y,p.z)
    if region == GetHashKey('countryside') then return Locale.BLAINE_COUNTY end
    if region == GetHashKey('city') then return Locale.LOS_SANTOS end
    return ''
end

local function open(rows,slots,fields,options)
    if not rows then return end
    for _,character in ipairs(rows) do
        for _,location in ipairs(character.locations) do
            if location.id=='last' then location.title=Locale.LAST_LOCATION end
            location.area = areaName(location)
        end
    end
    active,models,angle=true,options,0.0
    payload={type='open',rows=rows,slots=slots,fields=fields,accent=Config.PrimaryColour,
        outfits=not Config.CustomizeOnCreation and Config.CreationOutfits or nil}
    if browser then
        exports['ewe-core']:ClaimSelector()
        hideRadar()
        Welcome.Show(showSelector)
    end
end
AddEventHandler('ewe:selector:open',open)
AddEventHandler('ewe:selector:close',close)
AddEventHandler('ewe:selector:error',function(message,key)
    if active then SendNUIMessage({type='error',message=Locale[key] or message}) end
end)
RegisterNUICallback('ready',function(_,cb)
    SendNUIMessage({type='locale',language=LocaleLanguage,strings=Locale})
    browser=true
    cb(true)
    if GetResourceState('ewe-core')=='started' then open(exports['ewe-core']:GetRoster()) end
end)
RegisterNUICallback('action',function(d,cb)
    cb(true)
    if not active then return end
    if d.action=='preview' then
        focus=d.focus
        preview(d.appearance,d.requestOptions)
    elseif d.action=='rotate' and ped then
        angle=(angle+d.delta)%360
        SetEntityHeading(ped,studio.w+angle)
    elseif d.action=='create' or d.action=='delete' or d.action=='spawn' then
        exports['ewe-core']:CharacterAction(d.action,d)
    end
end)
AddEventHandler('onClientResourceStop',function(name)
    if name==GetCurrentResourceName() or name=='ewe-core' then close() end
end)
