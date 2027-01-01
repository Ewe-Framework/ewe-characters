exports['ewe-core']:SetMaxCharacterSlots(Config.MaxCharacterSlots)
exports['ewe-core']:SetSpawnLocations(Config.SpawnLocations)
exports['ewe-core']:SetCreationClothingBlacklist(Config.BlacklistedClothing)
exports['ewe-core']:SetCreationOutfits(Config.CustomizeOnCreation,Config.CreationOutfits)

-- Bucket overrides freeze by default. Omitted fields follow the shared world.
local preset={}
if Config.Weather then preset.weather=Config.Weather end
if Config.Time then
    preset.time={hour=Config.Time.Hour,minute=Config.Time.Minute}
end
if Config.Date then
    preset.date={day=Config.Date.Day,month=Config.Date.Month,year=Config.Date.Year}
end
if not next(preset) then return end

local sync='ewe-weathersync'
local active={}
local function enter(src,bucket)
    if GetResourceState(sync)~='started' then return end
    if exports[sync]:SetBucketWorld(bucket,preset) then
        active[src]=bucket
    else
        print(('Could not apply selection conditions for bucket %d'):format(bucket))
    end
end

local function leave(src)
    local bucket=active[src]
    active[src]=nil
    if bucket and GetResourceState(sync)=='started' then exports[sync]:ClearBucketWorld(bucket) end
end

AddEventHandler('ewe:characters:selecting',enter)
AddEventHandler('ewe:player:ready',leave)
AddEventHandler('playerDropped',function() leave(source) end)
AddEventHandler('onResourceStart',function(name)
    if name~=sync and name~=GetCurrentResourceName() then return end
    for src,bucket in pairs(exports['ewe-core']:GetSelectionBuckets()) do
        enter(tonumber(src),bucket)
    end
end)
