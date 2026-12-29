Welcome = {}
local camera, transitioning, continueToSelector

local function destroyCamera()
    if not camera then return end
    RenderScriptCams(false, false, 0, true, true)
    DestroyCam(camera, false)
    camera = nil
    ClearFocus()
end

function Welcome.Close()
    continueToSelector = nil
    destroyCamera()
    if transitioning then DoScreenFadeIn(250) end
    transitioning = false
end

function Welcome.Show(onContinue)
    if LocalPlayer.state.eweWelcomeAccepted then return onContinue() end
    continueToSelector = onContinue
    if transitioning then return end
    if not camera then
        local p = Config.WelcomeCamera
        local heading = math.rad(p.w)
        RequestCollisionAtCoord(p.x, p.y, p.z)
        SetFocusPosAndVel(p.x, p.y, p.z, 0.0, 0.0, 0.0)
        camera = CreateCam('DEFAULT_SCRIPTED_CAMERA', true)
        SetCamCoord(camera, p.x, p.y, p.z)
        PointCamAtCoord(camera, p.x - math.sin(heading)*24.0, p.y + math.cos(heading)*24.0, p.z - 2.5)
        SetCamFov(camera, 48.0)
        RenderScriptCams(true, false, 0, true, true)
        DoScreenFadeIn(700)
    end
    SetNuiFocus(true, true)
    SendNUIMessage({
        type='welcome', title=Config.WelcomeTitle,
        icon=Config.WelcomeIcon, accent=Config.PrimaryColour
    })
end

RegisterNUICallback('welcome:play', function(_, cb)
    cb({ok=true})
    if not camera or transitioning then return end
    transitioning = true
    local nextScreen = continueToSelector
    DoScreenFadeOut(250)
    local deadline = GetGameTimer() + 1000
    while transitioning and not IsScreenFadedOut() and GetGameTimer() < deadline do Wait(0) end
    if not transitioning or not continueToSelector then return end
    LocalPlayer.state:set('eweWelcomeAccepted', true, false)
    destroyCamera()
    continueToSelector = nil
    nextScreen()
    -- Keep the screen dark until the first preview camera is ready.
    SetTimeout(2500, Welcome.Reveal)
end)

function Welcome.Reveal()
    if transitioning then
        transitioning = false
        DoScreenFadeIn(400)
    end
end
